"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  drawCalibrationGuide,
  drawPoseOverlay,
  extractDrawPoints,
} from "@/lib/pose/draw";
import {
  analyzePostureWithBaseline,
  averageBaseline,
  extractPostureFeatures,
  POSTURE_THRESHOLDS,
  type PostureBaseline,
  type PostureFeatures,
  type PostureMetrics,
} from "@/lib/pose/posture";

const ANALYZE_INTERVAL_MS = 300;

export type CalibrationPhase = "calibrating" | "monitoring";

function metricsChanged(
  prev: PostureMetrics | null,
  next: PostureMetrics,
): boolean {
  if (!prev) return true;
  return (
    prev.turtleNeckIndex !== next.turtleNeckIndex ||
    Math.abs(prev.neckAngleDeg - next.neckAngleDeg) >= 0.5 ||
    prev.status !== next.status ||
    prev.message !== next.message
  );
}

type DetectFn = (
  video: HTMLVideoElement,
  timestampMs: number,
) => ReturnType<
  import("@mediapipe/tasks-vision").PoseLandmarker["detectForVideo"]
> | null;

export function usePostureAnalysis(
  videoRef: RefObject<HTMLVideoElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  detect: DetectFn,
  active: boolean,
) {
  const detectRef = useRef(detect);
  detectRef.current = detect;

  const rafRef = useRef(0);
  const loopRunningRef = useRef(false);
  const lastAnalyzeRef = useRef(0);
  const badSinceRef = useRef<number | null>(null);
  const badAccumRef = useRef(0);

  const baselineRef = useRef<PostureBaseline | null>(null);
  const calibrationSamplesRef = useRef<PostureFeatures[]>([]);
  const [calibrationPhase, setCalibrationPhase] =
    useState<CalibrationPhase>("calibrating");
  const [calibrationSampleCount, setCalibrationSampleCount] = useState(0);
  const [faceDetected, setFaceDetected] = useState(false);

  const [metrics, setMetrics] = useState<PostureMetrics | null>(null);
  const [badPostureSeconds, setBadPostureSeconds] = useState(0);
  const [showWarning, setShowWarning] = useState(false);

  const resetCalibration = useCallback(() => {
    baselineRef.current = null;
    calibrationSamplesRef.current = [];
    setCalibrationPhase("calibrating");
    setCalibrationSampleCount(0);
    setFaceDetected(false);
    setMetrics(null);
    badSinceRef.current = null;
    badAccumRef.current = 0;
    setBadPostureSeconds(0);
    setShowWarning(false);
  }, []);

  const finishCalibration = useCallback(() => {
    const baseline = averageBaseline(calibrationSamplesRef.current);
    if (!baseline) return false;
    baselineRef.current = baseline;
    setCalibrationPhase("monitoring");
    setMetrics({
      turtleNeckIndex: 0,
      neckAngleDeg: baseline.neckAngleDeg,
      forwardOffset: baseline.forwardOffset,
      message: "기준 자세가 저장되었습니다. 이 자세에서 벗어나면 알려 드립니다.",
      status: "good",
      isBadPosture: false,
      deltaFromBaseline: 0,
    });
    return true;
  }, []);

  const confirmCalibration = useCallback(() => {
    if (
      calibrationSamplesRef.current.length <
      POSTURE_THRESHOLDS.CALIBRATION_MIN_SAMPLES
    ) {
      return;
    }
    finishCalibration();
  }, [finishCalibration]);

  const syncCanvasSize = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return null;

    const rect = video.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    return { ctx, width: rect.width, height: rect.height };
  }, [videoRef, canvasRef]);

  const stopLoop = useCallback(() => {
    loopRunningRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  useEffect(() => {
    if (!active) {
      stopLoop();
      baselineRef.current = null;
      calibrationSamplesRef.current = [];
      setCalibrationPhase("calibrating");
      setMetrics(null);
      setBadPostureSeconds(0);
      setShowWarning(false);
      setCalibrationSampleCount(0);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    resetCalibration();

    if (loopRunningRef.current) return;
    loopRunningRef.current = true;

    let disposed = false;

    const onResize = () => syncCanvasSize();
    window.addEventListener("resize", onResize);
    const video = videoRef.current;
    video?.addEventListener("loadedmetadata", onResize);
    syncCanvasSize();

    const tick = (now: number) => {
      if (disposed) return;

      if (now - lastAnalyzeRef.current >= ANALYZE_INTERVAL_MS) {
        lastAnalyzeRef.current = now;

        const v = videoRef.current;
        if (v && v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          const result = detectRef.current(v, now);
          const canvasSize = syncCanvasSize();

          if (result?.landmarks?.[0]) {
            const lm = result.landmarks[0];
            const features = extractPostureFeatures(lm);
            const points = canvasSize
              ? extractDrawPoints(lm, canvasSize.width, canvasSize.height)
              : null;

            if (!baselineRef.current) {
              setFaceDetected(features != null);

              if (features) {
                calibrationSamplesRef.current.push(features);
                const count = calibrationSamplesRef.current.length;
                setCalibrationSampleCount(count);

                if (canvasSize?.ctx) {
                  drawCalibrationGuide(
                    canvasSize.ctx,
                    canvasSize.width,
                    canvasSize.height,
                    points,
                  );
                }
              } else if (canvasSize?.ctx) {
                drawCalibrationGuide(
                  canvasSize.ctx,
                  canvasSize.width,
                  canvasSize.height,
                  null,
                );
              }
            } else if (baselineRef.current) {
              const analyzed = analyzePostureWithBaseline(
                lm,
                baselineRef.current,
              );

              if (analyzed) {
                setMetrics((prev) =>
                  metricsChanged(prev, analyzed) ? analyzed : prev,
                );

                if (canvasSize?.ctx && points) {
                  drawPoseOverlay(
                    canvasSize.ctx,
                    points,
                    analyzed.status,
                  );
                }

                if (analyzed.isBadPosture) {
                  if (badSinceRef.current == null) {
                    badSinceRef.current = now;
                  }
                  badAccumRef.current += ANALYZE_INTERVAL_MS / 1000;
                  setBadPostureSeconds(badAccumRef.current);
                  setShowWarning(
                    now - badSinceRef.current >=
                      POSTURE_THRESHOLDS.WARNING_HOLD_MS,
                  );
                } else {
                  badSinceRef.current = null;
                  setShowWarning(false);
                }
              }
            }
          } else {
            setFaceDetected(false);
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    lastAnalyzeRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.removeEventListener("resize", onResize);
      video?.removeEventListener("loadedmetadata", onResize);
      stopLoop();
      baselineRef.current = null;
      calibrationSamplesRef.current = [];
    };
  }, [
    active,
    stopLoop,
    syncCanvasSize,
    videoRef,
    canvasRef,
    resetCalibration,
    finishCalibration,
  ]);

  const canConfirm =
    calibrationSampleCount >= POSTURE_THRESHOLDS.CALIBRATION_MIN_SAMPLES;

  return {
    metrics,
    badPostureSeconds,
    showWarning,
    calibrationPhase,
    calibrationSampleCount,
    faceDetected,
    canConfirm,
    confirmCalibration,
    resetCalibration,
  };
}
