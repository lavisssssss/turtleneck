"use client";

type Props = {
  faceDetected: boolean;
};

/** 영상 하단 얇은 힌트 */
export function CalibrationVideoHint({ faceDetected }: Props) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/55 via-black/20 to-transparent px-3 pb-3 pt-10"
      aria-live="polite"
    >
      <p className="text-center text-xs font-medium text-white drop-shadow">
        {faceDetected
          ? "청록 가이드에 얼굴·어깨선을 맞춘 뒤 [정자세 기준 설정]"
          : "얼굴과 어깨가 보이게 맞춰 주세요"}
      </p>
    </div>
  );
}
