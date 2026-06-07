"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { drawMockOverlay } from "@/lib/pose/mock-overlay";

const REDRAW_INTERVAL_MS = 500;

/**
 * 3단계: canvas에 고정 데모 선만 그림 (랜드마크·MediaPipe 없음).
 */
export function useMockOverlay(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
) {
  const intervalRef = useRef(0);
  const drawnRef = useRef(false);

  const syncAndDraw = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const rect = video.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMockOverlay(ctx, rect.width, rect.height);
    drawnRef.current = true;
  }, [canvasRef, videoRef]);

  useEffect(() => {
    if (!active) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = 0;
      }
      drawnRef.current = false;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    syncAndDraw();

    const onResize = () => syncAndDraw();
    window.addEventListener("resize", onResize);
    intervalRef.current = window.setInterval(syncAndDraw, REDRAW_INTERVAL_MS);

    return () => {
      window.removeEventListener("resize", onResize);
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = 0;
      }
      drawnRef.current = false;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
  }, [active, syncAndDraw, canvasRef, videoRef]);
}
