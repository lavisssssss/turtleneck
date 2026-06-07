/**
 * 3단계: 랜드마크 없이 고정 좌표로 데모 선만 그림.
 */
export function drawMockOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height);

  const color = "#14b8a6";
  const shoulderY = height * 0.58;
  const leftX = width * 0.32;
  const rightX = width * 0.68;
  const midX = width * 0.5;
  const earY = height * 0.38;
  const noseY = height * 0.32;

  const drawDot = (x: number, y: number, r = 5) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(leftX, shoulderY);
  ctx.lineTo(rightX, shoulderY);
  ctx.stroke();

  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(20, 184, 166, 0.85)";
  ctx.beginPath();
  ctx.moveTo(midX, shoulderY);
  ctx.lineTo(midX, shoulderY - height * 0.12);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(midX, shoulderY);
  ctx.lineTo(midX, earY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(midX, earY);
  ctx.lineTo(midX, noseY);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawDot(leftX, shoulderY);
  drawDot(rightX, shoulderY);
  drawDot(midX * 0.92, earY);
  drawDot(midX * 1.08, earY);
  drawDot(midX, earY, 4);
  drawDot(midX, shoulderY, 4);
  drawDot(midX, noseY, 4);
}
