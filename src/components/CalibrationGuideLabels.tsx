"use client";

/** 캘리브레이션 라벨 — canvas 거울 모드 밖(HTML)에 표시해 글자가 뒤집히지 않음 */
export function CalibrationGuideLabels() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[2]"
      aria-hidden
    >
      <span className="absolute left-1/2 top-[13%] -translate-x-1/2 rounded bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-teal-200">
        얼굴
      </span>
      <span className="absolute left-1/2 top-[50%] -translate-x-1/2 rounded bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-teal-200">
        어깨선
      </span>
    </div>
  );
}
