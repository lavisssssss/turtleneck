"use client";

import { useEffect, useRef, useState } from "react";
import type { PostureMetrics } from "@/lib/pose/posture";

const MOCK_INTERVAL_MS = 500;

function buildMockMetrics(): PostureMetrics {
  const turtleNeckIndex = Math.round(15 + Math.random() * 50);
  const neckAngleDeg = Math.round((8 + Math.random() * 14) * 10) / 10;

  let status: PostureMetrics["status"] = "good";
  let message = "목과 어깨 정렬이 좋습니다. (데모 데이터)";

  if (turtleNeckIndex >= 55) {
    status = "bad";
    message = "목이 앞으로 나왔습니다. (데모 데이터)";
  } else if (turtleNeckIndex >= 35) {
    status = "caution";
    message = "목이 살짝 앞으로 기울어졌습니다. (데모 데이터)";
  }

  return {
    turtleNeckIndex,
    neckAngleDeg,
    forwardOffset: Math.round(Math.random() * 100) / 1000,
    message,
    status,
    isBadPosture: status === "bad",
  };
}

/**
 * 3단계: MediaPipe 없이 mock 지표만 500ms마다 갱신.
 */
export function useMockMetrics(active: boolean) {
  const badAccumRef = useRef(0);
  const [metrics, setMetrics] = useState<PostureMetrics | null>(null);
  const [badPostureSeconds, setBadPostureSeconds] = useState(0);
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    if (!active) {
      badAccumRef.current = 0;
      setMetrics(null);
      setBadPostureSeconds(0);
      setShowWarning(false);
      return;
    }

    const tick = () => {
      const next = buildMockMetrics();
      setMetrics(next);

      if (next.isBadPosture) {
        badAccumRef.current += MOCK_INTERVAL_MS / 1000;
        setBadPostureSeconds(badAccumRef.current);
      }
      setShowWarning(false);
    };

    tick();
    const id = window.setInterval(tick, MOCK_INTERVAL_MS);

    return () => {
      window.clearInterval(id);
      badAccumRef.current = 0;
      setMetrics(null);
      setBadPostureSeconds(0);
      setShowWarning(false);
    };
  }, [active]);

  return { metrics, badPostureSeconds, showWarning };
}
