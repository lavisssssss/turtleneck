/** MediaPipe Pose landmark indices (33 landmarks). */
export const POSE = {
  NOSE: 0,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
} as const;

export type Point2D = { x: number; y: number };

export type NormalizedLandmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};
