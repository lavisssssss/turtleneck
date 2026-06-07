"use client";

type Props = {
  sampleCount: number;
  minSamples: number;
  faceDetected: boolean;
  onConfirm: () => void;
  canConfirm: boolean;
};

/** 캘리브레이션 안내 — 영상 아래 */
export function CalibrationPanel({
  sampleCount,
  minSamples,
  faceDetected,
  onConfirm,
  canConfirm,
}: Props) {
  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50/80 p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
        기준 자세 맞추기
      </p>
      <p className="mt-1 text-sm font-medium text-slate-800">
        영상의 <span className="text-teal-700">얼굴 프레임</span>과{" "}
        <span className="text-teal-700">어깨선</span>에 맞게 정자세를 잡은 뒤,
        노란 실선이 가이드와 겹치는지 확인하세요.
      </p>

      <ol className="mt-3 grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
        <li>① 정면을 봅니다</li>
        <li>② 가슴을 내밀고 어깨를 뒤로</li>
        <li>③ 목을 일자로 펴 턱을 당깁니다</li>
        <li>④ 얼굴·어깨가 청록 가이드와 맞으면 설정</li>
      </ol>

      <div className="mt-4 rounded-xl border border-teal-100 bg-white px-4 py-3 text-sm">
        {!faceDetected ? (
          <p className="text-amber-700">
            얼굴과 어깨가 보이도록 카메라 거리를 조절해 주세요
          </p>
        ) : (
          <p className="text-slate-700">
            실시간 선(노란색)이 가이드와 비슷하면 준비 완료입니다.
            <span className="mt-1 block text-xs text-slate-500">
              인식 {sampleCount}/{minSamples}
            </span>
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onConfirm}
        disabled={!canConfirm}
        className="mt-4 w-full rounded-xl bg-teal-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        정자세 기준 설정
      </button>
    </div>
  );
}
