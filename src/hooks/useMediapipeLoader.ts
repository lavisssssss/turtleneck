"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import {
  acquirePoseLandmarker,
  detectPoseForVideo,
  releasePoseLandmarker,
} from "@/lib/pose/mediapipe-client";

export type MediapipeLoadStatus = "idle" | "loading" | "ready" | "error";

/**
 * 4–5단계: 카메라 시작 후 MediaPipe 로드. 5단계에서 detect 콜백 제공.
 */
export function useMediapipeLoader(shouldLoad: boolean) {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const loadingRef = useRef(false);
  const initGenerationRef = useRef(0);

  const [status, setStatus] = useState<MediapipeLoadStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shouldLoad) {
      initGenerationRef.current += 1;
      loadingRef.current = false;
      releasePoseLandmarker();
      landmarkerRef.current = null;
      setStatus("idle");
      setError(null);
      return;
    }

    if (loadingRef.current || landmarkerRef.current) {
      if (landmarkerRef.current) setStatus("ready");
      return;
    }

    loadingRef.current = true;
    const generation = ++initGenerationRef.current;
    setStatus("loading");
    setError(null);

    acquirePoseLandmarker()
      .then((landmarker) => {
        if (generation !== initGenerationRef.current) {
          releasePoseLandmarker();
          return;
        }
        landmarkerRef.current = landmarker;
        loadingRef.current = false;
        setStatus("ready");
        setError(null);
      })
      .catch((e) => {
        if (generation !== initGenerationRef.current) return;
        loadingRef.current = false;
        releasePoseLandmarker();
        landmarkerRef.current = null;
        setStatus("error");
        setError(
          e instanceof Error
            ? e.message
            : "MediaPipe 모델을 불러오지 못했습니다.",
        );
      });

    return () => {
      initGenerationRef.current += 1;
      loadingRef.current = false;
      releasePoseLandmarker();
      landmarkerRef.current = null;
    };
  }, [shouldLoad]);

  const detect = useCallback(
    (video: HTMLVideoElement, timestampMs: number) => {
      const landmarker = landmarkerRef.current;
      if (!landmarker) return null;
      return detectPoseForVideo(landmarker, video, timestampMs);
    },
    [],
  );

  return {
    status,
    error,
    ready: status === "ready",
    detect,
  };
}
