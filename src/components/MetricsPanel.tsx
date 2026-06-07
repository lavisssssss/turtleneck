"use client";

import type { PostureMetrics } from "@/lib/pose/posture";

type Props = {
  metrics: PostureMetrics | null;
  badPostureSeconds: number;
  showWarning: boolean;
  phaseLabel?: string;
  isMock?: boolean;
};

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}분 ${s}초` : `${s}초`;
}

function statusColor(status: PostureMetrics["status"] | "idle") {
  switch (status) {
    case "good":
      return "text-teal-600";
    case "caution":
      return "text-amber-600";
    case "bad":
      return "text-rose-600";
    default:
      return "text-slate-400";
  }
}

export function MetricsPanel({
  metrics,
  badPostureSeconds,
  showWarning,
  phaseLabel,
  isMock,
}: Props) {
  const index = metrics?.turtleNeckIndex ?? 0;
  const status = metrics?.status ?? "idle";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {isMock && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 sm:col-span-2">
          데모(mock) 데이터 — 실제 자세와 무관합니다
        </p>
      )}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          거북목 지수
        </p>
        <div className="mt-2 flex items-end gap-2">
          <span
            className={`text-4xl font-bold tabular-nums ${statusColor(status)}`}
          >
            {metrics ? index : "—"}
          </span>
          <span className="mb-1 text-lg text-slate-400">%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              status === "bad"
                ? "bg-rose-500"
                : status === "caution"
                  ? "bg-amber-400"
                  : "bg-teal-500"
            }`}
            style={{ width: `${metrics ? index : 0}%` }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          추정 목 각도
        </p>
        <p className="mt-2 text-4xl font-bold tabular-nums text-slate-800">
          {metrics ? metrics.neckAngleDeg : "—"}
          <span className="ml-1 text-lg font-medium text-slate-400">°</span>
        </p>
        <p className="mt-2 text-sm text-slate-500">
          수직선 대비 기울기 (낮을수록 바른 자세)
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          자세 교정 메시지
        </p>
        <p
          className={`mt-2 text-base leading-relaxed ${
            metrics ? statusColor(status) : "text-slate-400"
          }`}
        >
          {metrics
            ? metrics.message
            : phaseLabel ??
              "카메라를 시작하면 실시간 피드백이 표시됩니다."}
        </p>
      </div>

      {metrics?.deltaFromBaseline != null && !isMock && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            기준 대비 변화
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-800">
            {metrics.deltaFromBaseline}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            캘리브레이션 때 맞춘 자세에서 멀어질수록 값이 커집니다
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          나쁜 자세 유지 시간
        </p>
        <p className="mt-2 text-3xl font-bold tabular-nums text-slate-800">
          {formatDuration(badPostureSeconds)}
        </p>
        {showWarning && (
          <div
            className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800"
            role="alert"
          >
            <span className="text-xl" aria-hidden>
              ⚠️
            </span>
            <div>
              <p className="font-semibold">거북목 경고</p>
              <p className="mt-1 text-sm text-rose-700">
                5초 이상 앞으로 숙인 자세가 감지되었습니다. 잠시 스트레칭을
                해 주세요.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
