import { POSE, type NormalizedLandmark, type Point2D } from "./landmarks";

export type PostureMetrics = {
  turtleNeckIndex: number;
  neckAngleDeg: number;
  forwardOffset: number;
  message: string;
  status: "good" | "caution" | "bad";
  isBadPosture: boolean;
  /** 기준 대비 변화 (모니터링 시) */
  deltaFromBaseline?: number;
};

export type PostureFeatures = {
  neckAngleDeg: number;
  forwardOffset: number;
  verticalDrop: number;
};

export type PostureBaseline = PostureFeatures;

const MIN_VISIBILITY = 0.5;
const INDEX_BAD = 55;
const INDEX_CAUTION = 35;

/** 기준 대비 변화 임계값 */
const DELTA_FORWARD_CAUTION = 0.05;
const DELTA_FORWARD_BAD = 0.09;
const DELTA_ANGLE_CAUTION = 4;
const DELTA_ANGLE_BAD = 8;
const DELTA_DROP_CAUTION = 0.04;
const DELTA_DROP_BAD = 0.08;

function visible(lm: NormalizedLandmark | undefined): lm is NormalizedLandmark {
  return (
    lm != null &&
    (lm.visibility == null || lm.visibility >= MIN_VISIBILITY)
  );
}

function mid(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function toPoint(lm: NormalizedLandmark): Point2D {
  return { x: lm.x, y: lm.y };
}

function distance(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** 랜드마크에서 자세 특징량 추출 */
export function extractPostureFeatures(
  landmarks: NormalizedLandmark[],
): PostureFeatures | null {
  const nose = landmarks[POSE.NOSE];
  const leftEar = landmarks[POSE.LEFT_EAR];
  const rightEar = landmarks[POSE.RIGHT_EAR];
  const leftShoulder = landmarks[POSE.LEFT_SHOULDER];
  const rightShoulder = landmarks[POSE.RIGHT_SHOULDER];

  if (
    !visible(nose) ||
    !visible(leftEar) ||
    !visible(rightEar) ||
    !visible(leftShoulder) ||
    !visible(rightShoulder)
  ) {
    return null;
  }

  const shoulderMid = mid(
    toPoint(leftShoulder),
    toPoint(rightShoulder),
  );
  const earMid = mid(toPoint(leftEar), toPoint(rightEar));
  const nosePt = toPoint(nose);
  const shoulderWidth = Math.max(
    distance(toPoint(leftShoulder), toPoint(rightShoulder)),
    0.08,
  );

  const dx = earMid.x - shoulderMid.x;
  const dy = shoulderMid.y - earMid.y;
  const neckAngleDeg =
    dy > 0.02
      ? (Math.atan2(Math.abs(dx), dy) * 180) / Math.PI
      : 45;

  const earForward = (earMid.x - shoulderMid.x) / shoulderWidth;
  const noseForward = (nosePt.x - shoulderMid.x) / shoulderWidth;
  const forwardOffset = (earForward + noseForward) / 2;
  const verticalDrop = (earMid.y - shoulderMid.y) / shoulderWidth;

  return {
    neckAngleDeg: Math.round(neckAngleDeg * 10) / 10,
    forwardOffset: Math.round(forwardOffset * 1000) / 1000,
    verticalDrop: Math.round(verticalDrop * 1000) / 1000,
  };
}

export function averageBaseline(
  samples: PostureFeatures[],
): PostureBaseline | null {
  if (samples.length === 0) return null;
  const n = samples.length;
  return {
    neckAngleDeg:
      Math.round(
        (samples.reduce((s, f) => s + f.neckAngleDeg, 0) / n) * 10,
      ) / 10,
    forwardOffset:
      Math.round(
        (samples.reduce((s, f) => s + f.forwardOffset, 0) / n) * 1000,
      ) / 1000,
    verticalDrop:
      Math.round(
        (samples.reduce((s, f) => s + f.verticalDrop, 0) / n) * 1000,
      ) / 1000,
  };
}

/** 기준 자세 대비 편차로 거북목 분석 (정면 모니터링) */
export function analyzePostureWithBaseline(
  landmarks: NormalizedLandmark[],
  baseline: PostureBaseline,
): PostureMetrics | null {
  const current = extractPostureFeatures(landmarks);
  if (!current) return null;

  const deltaAngle = current.neckAngleDeg - baseline.neckAngleDeg;
  const deltaForward = current.forwardOffset - baseline.forwardOffset;
  const deltaDrop = current.verticalDrop - baseline.verticalDrop;

  const forwardScore = Math.min(
    100,
    (Math.max(0, deltaForward) / DELTA_FORWARD_BAD) * 100,
  );
  const angleScore = Math.min(
    100,
    (Math.max(0, deltaAngle) / DELTA_ANGLE_BAD) * 100,
  );
  const dropScore = Math.min(
    100,
    (Math.max(0, deltaDrop) / DELTA_DROP_BAD) * 100,
  );

  const turtleNeckIndex = Math.round(
    Math.min(100, forwardScore * 0.45 + angleScore * 0.4 + dropScore * 0.15),
  );

  const deltaFromBaseline = Math.round(
    (Math.abs(deltaForward) * 100 +
      Math.abs(deltaAngle) * 2 +
      Math.abs(deltaDrop) * 50) *
      10,
  ) / 10;

  const isBadPosture =
    deltaForward >= DELTA_FORWARD_BAD ||
    deltaAngle >= DELTA_ANGLE_BAD ||
    deltaDrop >= DELTA_DROP_BAD ||
    turtleNeckIndex >= INDEX_BAD;

  const isCaution =
    deltaForward >= DELTA_FORWARD_CAUTION ||
    deltaAngle >= DELTA_ANGLE_CAUTION ||
    deltaDrop >= DELTA_DROP_CAUTION ||
    turtleNeckIndex >= INDEX_CAUTION;

  let status: PostureMetrics["status"] = "good";
  let message =
    "기준 자세를 잘 유지하고 있습니다. 목이 앞으로 나오면 수치가 올라갑니다.";

  if (isBadPosture) {
    status = "bad";
    message =
      "기준보다 목이 앞으로 나왔습니다. 턱을 당기고 어깨를 뒤로 모아 보세요.";
  } else if (isCaution) {
    status = "caution";
    message =
      "기준 대비 목이 살짝 앞으로 기울었습니다. 가슴을 내밀고 목을 일자로 펼쳐 보세요.";
  }

  return {
    turtleNeckIndex,
    neckAngleDeg: current.neckAngleDeg,
    forwardOffset: current.forwardOffset,
    message,
    status,
    isBadPosture,
    deltaFromBaseline,
  };
}

/** @deprecated 기준 없이 절대값 분석 — 캘리브레이션 전용 */
export function analyzePosture(
  landmarks: NormalizedLandmark[],
): PostureMetrics | null {
  const f = extractPostureFeatures(landmarks);
  if (!f) return null;
  const fakeBaseline: PostureBaseline = {
    neckAngleDeg: f.neckAngleDeg - 5,
    forwardOffset: f.forwardOffset - 0.05,
    verticalDrop: f.verticalDrop - 0.03,
  };
  return analyzePostureWithBaseline(landmarks, fakeBaseline);
}

export const POSTURE_THRESHOLDS = {
  WARNING_HOLD_MS: 5000,
  CALIBRATION_MIN_SAMPLES: 3,
} as const;
