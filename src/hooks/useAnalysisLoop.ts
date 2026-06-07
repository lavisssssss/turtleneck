"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** UI 갱신 주기 (매 RAF마다 setState 하지 않음) */
const UI_UPDATE_INTERVAL_MS = 500;

/**
 * 2단계: 빈 분석 루프.
 * requestAnimationFrame만 사용하며 detect·MediaPipe·canvas는 호출하지 않습니다.
 */
export function useAnalysisLoop(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
) {
  const rafRef = useRef(0);
  const loopRunningRef = useRef(false);
  const tickCountRef = useRef(0);
  const lastUiUpdateRef = useRef(0);

  const [loopTicks, setLoopTicks] = useState(0);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (!active) {
      loopRunningRef.current = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      tickCountRef.current = 0;
      setLoopTicks(0);
      setVideoReady(false);
      return;
    }

    if (loopRunningRef.current) return;
    loopRunningRef.current = true;

    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;

      const video = videoRef.current;
      if (video) {
        const ready = video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
        tickCountRef.current += 1;

        if (now - lastUiUpdateRef.current >= UI_UPDATE_INTERVAL_MS) {
          lastUiUpdateRef.current = now;
          setLoopTicks(tickCountRef.current);
          setVideoReady(ready);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    lastUiUpdateRef.current = 0;
    tickCountRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      loopRunningRef.current = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      tickCountRef.current = 0;
      setLoopTicks(0);
      setVideoReady(false);
    };
  }, [active, videoRef]);

  return { loopTicks, videoReady };
}
