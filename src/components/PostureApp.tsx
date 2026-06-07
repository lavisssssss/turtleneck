"use client";

import { useRef } from "react";
import { CalibrationGuideLabels } from "@/components/CalibrationGuideLabels";
import { CalibrationPanel } from "@/components/CalibrationPanel";
import { CalibrationVideoHint } from "@/components/CalibrationVideoHint";
import { MetricsPanel } from "@/components/MetricsPanel";
import { FEATURES } from "@/config/features";
import { POSTURE_THRESHOLDS } from "@/lib/pose/posture";
import { useAnalysisLoop } from "@/hooks/useAnalysisLoop";
import { useMediapipeLoader } from "@/hooks/useMediapipeLoader";
import { useMockMetrics } from "@/hooks/useMockMetrics";
import { useMockOverlay } from "@/hooks/useMockOverlay";
import { usePostureAnalysis } from "@/hooks/usePostureAnalysis";
import { useWebcam } from "@/hooks/useWebcam";

function phaseDescription(): string {
  if (FEATURES.postureDetect) {
    return "먼저 바른 정면 자세로 기준을 맞춘 뒤, 그 상태에서 벗어나면 거북목으로 알려 드립니다.";
  }
  return "기능이 단계별로 제한되어 있습니다.";
}

export function PostureApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const webcam = useWebcam();
  const cameraEnabled = FEATURES.camera;

  const cameraOn = cameraEnabled && webcam.cameraOn;
  const cameraError = cameraEnabled ? webcam.error : null;
  const sessionActive = cameraEnabled && cameraOn;

  const mediapipeLoadActive = FEATURES.mediapipe && sessionActive;
  const mediapipe = useMediapipeLoader(mediapipeLoadActive);

  const postureActive =
    FEATURES.postureDetect && sessionActive && mediapipe.ready;

  const posture = usePostureAnalysis(
    webcam.videoRef,
    canvasRef,
    mediapipe.detect,
    postureActive,
  );

  const emptyLoopActive =
    FEATURES.analysisLoop && sessionActive && !FEATURES.postureDetect;
  const { loopTicks, videoReady } = useAnalysisLoop(
    webcam.videoRef,
    emptyLoopActive,
  );

  const mockActive = FEATURES.mockMetrics && sessionActive;
  const mock = useMockMetrics(mockActive);
  useMockOverlay(canvasRef, webcam.videoRef, mockActive);

  const showOverlay = FEATURES.postureDetect || FEATURES.mockMetrics;
  const isCalibrating =
    FEATURES.postureDetect && posture.calibrationPhase === "calibrating";

  const metrics = FEATURES.postureDetect
    ? posture.metrics
    : mockActive
      ? mock.metrics
      : null;
  const badPostureSeconds = FEATURES.postureDetect
    ? posture.badPostureSeconds
    : mockActive
      ? mock.badPostureSeconds
      : 0;
  const showWarning = FEATURES.postureDetect
    ? posture.showWarning
    : mockActive
      ? mock.showWarning
      : false;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          <span
            className={`h-2 w-2 rounded-full ${
              isCalibrating
                ? "animate-pulse bg-amber-400"
                : postureActive
                  ? "animate-pulse bg-teal-500"
                  : "bg-slate-400"
            }`}
            aria-hidden
          />
          {isCalibrating
            ? "기준 자세 맞추기"
            : postureActive
              ? "실시간 모니터링"
              : "준비 중"}
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Turtleneck Coach
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">{phaseDescription()}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="flex flex-col gap-4">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg">
            {cameraEnabled ? (
              <>
                <video
                  ref={webcam.videoRef}
                  className="video-mirror aspect-video w-full object-cover"
                  playsInline
                  muted
                  aria-label="웹캠 미리보기 (거울 모드)"
                />
                {showOverlay && (
                  <canvas
                    ref={canvasRef}
                    className="video-mirror pointer-events-none absolute inset-0 z-[1] h-full w-full"
                    aria-hidden
                  />
                )}
                {isCalibrating && cameraOn && (
                  <>
                    <CalibrationGuideLabels />
                    <CalibrationVideoHint
                      faceDetected={posture.faceDetected}
                    />
                  </>
                )}
                {!cameraOn && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-900/80 px-6 text-center text-slate-200">
                    <p className="text-sm">
                      Start Camera를 눌러 기준 자세부터 맞춰 주세요
                    </p>
                    <p className="text-xs text-slate-400">
                      가슴을 내밀고 목을 일자로 편 뒤 정면을 봅니다
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-slate-800 px-6 text-center text-slate-300">
                <p className="text-sm font-medium">카메라 미리보기 (비활성)</p>
              </div>
            )}
          </div>

          {isCalibrating && cameraOn && (
            <CalibrationPanel
              sampleCount={posture.calibrationSampleCount}
              minSamples={POSTURE_THRESHOLDS.CALIBRATION_MIN_SAMPLES}
              faceDetected={posture.faceDetected}
              onConfirm={posture.confirmCalibration}
              canConfirm={posture.canConfirm}
            />
          )}

          <div className="flex flex-wrap gap-3">
            {cameraEnabled ? (
              !cameraOn ? (
                <button
                  type="button"
                  onClick={webcam.startCamera}
                  disabled={mediapipe.status === "loading"}
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                >
                  Start Camera
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={webcam.stopCamera}
                    className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-none"
                  >
                    카메라 중지
                  </button>
                  {posture.calibrationPhase === "monitoring" && (
                    <button
                      type="button"
                      onClick={posture.resetCalibration}
                      className="inline-flex flex-1 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 px-6 py-3 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 sm:flex-none"
                    >
                      기준 자세 다시 맞추기
                    </button>
                  )}
                </>
              )
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex flex-1 items-center justify-center rounded-xl bg-slate-300 px-6 py-3 text-sm font-semibold text-white sm:flex-none"
              >
                Start Camera
              </button>
            )}
          </div>

          {cameraError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {cameraError}
            </p>
          )}

          {posture.calibrationPhase === "monitoring" && cameraOn && (
            <p className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs text-teal-900">
              기준 자세 대비 변화를 모니터링 중입니다. 앞으로 숙이거나
              턱을 내밀면 지수가 올라갑니다.
            </p>
          )}

          {emptyLoopActive && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <p>
                루프 tick {loopTicks.toLocaleString()} · video{" "}
                {videoReady ? "ready" : "waiting"}
              </p>
            </div>
          )}

          <p className="text-xs text-slate-500">
            정면 기준 자세 설정 후, 그 자세에서 벗어나면 거북목으로
            알려 드립니다
          </p>
        </section>

        <section>
          <MetricsPanel
            metrics={metrics}
            badPostureSeconds={badPostureSeconds}
            showWarning={showWarning}
            phaseLabel={
              isCalibrating
                ? "가이드에 맞춘 뒤 [정자세 기준 설정]을 눌러 주세요."
                : undefined
            }
            isMock={FEATURES.mockMetrics}
          />
        </section>
      </div>

      <footer className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
        의료 진단을 대체하지 않습니다. 지속적인 통증이 있으면 전문의와
        상담하세요.
      </footer>
    </div>
  );
}
