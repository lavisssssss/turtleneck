/**
 * MediaPipe Pose Landmarker — client-only dynamic import singleton.
 * 4단계: 로드만. detect는 5단계에서 활성화합니다.
 */

import type { PoseLandmarker } from "@mediapipe/tasks-vision";

const WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let loadPromise: Promise<PoseLandmarker> | null = null;
let instance: PoseLandmarker | null = null;

async function createLandmarker(): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import(
    "@mediapipe/tasks-vision"
  );
  const vision = await FilesetResolver.forVisionTasks(WASM_CDN);
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MODEL_URL,
      delegate: "CPU",
    },
    runningMode: "VIDEO",
    numPoses: 1,
  });
}

export function acquirePoseLandmarker(): Promise<PoseLandmarker> {
  if (instance) {
    return Promise.resolve(instance);
  }
  if (!loadPromise) {
    loadPromise = createLandmarker().then((lm) => {
      instance = lm;
      return lm;
    });
  }
  return loadPromise;
}

export function releasePoseLandmarker(): void {
  if (instance) {
    instance.close();
    instance = null;
  }
  loadPromise = null;
}

/** 5단계에서 사용 예정 — 4단계에서는 호출하지 않음 */
export function detectPoseForVideo(
  landmarker: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
) {
  if (video.readyState < 2) return null;
  return landmarker.detectForVideo(video, timestampMs);
}
