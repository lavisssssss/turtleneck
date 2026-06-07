import { POSE, type NormalizedLandmark } from "./landmarks";

type DrawLandmarks = {
  shoulderMid: { x: number; y: number };
  earMid: { x: number; y: number };
  leftShoulder: { x: number; y: number };
  rightShoulder: { x: number; y: number };
  leftEar: { x: number; y: number };
  rightEar: { x: number; y: number };
  nose: { x: number; y: number };
};

export function extractDrawPoints(
  landmarks: NormalizedLandmark[],
  width: number,
  height: number,
): DrawLandmarks | null {
  const map = (lm: NormalizedLandmark) => ({
    x: lm.x * width,
    y: lm.y * height,
  });

  const nose = landmarks[POSE.NOSE];
  const leftEar = landmarks[POSE.LEFT_EAR];
  const rightEar = landmarks[POSE.RIGHT_EAR];
  const leftShoulder = landmarks[POSE.LEFT_SHOULDER];
  const rightShoulder = landmarks[POSE.RIGHT_SHOULDER];

  if (!nose || !leftEar || !rightEar || !leftShoulder || !rightShoulder) {
    return null;
  }

  const ls = map(leftShoulder);
  const rs = map(rightShoulder);
  const le = map(leftEar);
  const re = map(rightEar);

  return {
    nose: map(nose),
    leftShoulder: ls,
    rightShoulder: rs,
    leftEar: le,
    rightEar: re,
    shoulderMid: {
      x: (ls.x + rs.x) / 2,
      y: (ls.y + rs.y) / 2,
    },
    earMid: { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 },
  };
}

export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  points: DrawLandmarks,
  status: "good" | "caution" | "bad",
): void {
  const color =
    status === "bad"
      ? "#ef4444"
      : status === "caution"
        ? "#f59e0b"
        : "#14b8a6";

  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const drawCircle = (x: number, y: number, r = 6) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  ctx.setLineDash([]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;

  ctx.beginPath();
  ctx.moveTo(points.leftShoulder.x, points.leftShoulder.y);
  ctx.lineTo(points.rightShoulder.x, points.rightShoulder.y);
  ctx.stroke();

  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(20, 184, 166, 0.85)";
  ctx.beginPath();
  ctx.moveTo(points.shoulderMid.x, points.shoulderMid.y);
  ctx.lineTo(points.shoulderMid.x, points.shoulderMid.y - 80);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(points.shoulderMid.x, points.shoulderMid.y);
  ctx.lineTo(points.earMid.x, points.earMid.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(points.earMid.x, points.earMid.y);
  ctx.lineTo(points.nose.x, points.nose.y);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCircle(points.leftShoulder.x, points.leftShoulder.y);
  drawCircle(points.rightShoulder.x, points.rightShoulder.y);
  drawCircle(points.leftEar.x, points.leftEar.y);
  drawCircle(points.rightEar.x, points.rightEar.y);
  drawCircle(points.earMid.x, points.earMid.y, 5);
  drawCircle(points.shoulderMid.x, points.shoulderMid.y, 5);
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.stroke();
}

/**
 * 캘리브레이션: 얼굴 프레임 + 어깨선 가이드 + (감지 시) 실시간 선
 */
export function drawCalibrationGuide(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  points?: DrawLandmarks | null,
): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const cx = width / 2;
  const faceW = width * 0.3;
  const faceH = height * 0.34;
  const faceX = cx - faceW / 2;
  const faceY = height * 0.12;

  const shoulderY = height * 0.56;
  const shoulderHalf = width * 0.24;
  const shoulderLeft = cx - shoulderHalf;
  const shoulderRight = cx + shoulderHalf;

  const neckBottom = faceY + faceH;
  const neckTop = shoulderY - 8;

  ctx.setLineDash([12, 8]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(45, 212, 191, 0.95)";
  strokeRoundRect(ctx, faceX, faceY, faceW, faceH, 14);

  ctx.beginPath();
  ctx.moveTo(shoulderLeft - 16, shoulderY);
  ctx.lineTo(shoulderRight + 16, shoulderY);
  ctx.stroke();

  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(45, 212, 191, 0.55)";
  ctx.beginPath();
  ctx.moveTo(shoulderLeft, shoulderY - 14);
  ctx.lineTo(shoulderLeft, shoulderY + 14);
  ctx.moveTo(shoulderRight, shoulderY - 14);
  ctx.lineTo(shoulderRight, shoulderY + 14);
  ctx.stroke();

  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, neckBottom);
  ctx.lineTo(cx, neckTop);
  ctx.stroke();

  if (points) {
    ctx.setLineDash([]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(251, 191, 36, 0.95)";
    ctx.beginPath();
    ctx.moveTo(points.leftShoulder.x, points.leftShoulder.y);
    ctx.lineTo(points.rightShoulder.x, points.rightShoulder.y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(253, 224, 71, 0.9)";
    ctx.lineWidth = 2;
    const earW = Math.abs(points.rightEar.x - points.leftEar.x);
    const earH = earW * 1.15;
    const fx = points.earMid.x - earW / 2;
    const fy = points.earMid.y - earH * 0.45;
    strokeRoundRect(ctx, fx, fy, earW, earH, earW * 0.35);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(points.earMid.x, points.earMid.y);
    ctx.lineTo(points.nose.x, points.nose.y);
    ctx.stroke();
  }
}
