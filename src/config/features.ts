/**
 * 단계별 기능 복구 스위치.
 * 한 번에 하나씩만 true로 올리세요.
 */
export const FEATURES = {
  /** 1단계: 웹캠 미리보기만 */
  camera: true,
  /** 2단계: 빈 분석 루프 (detect 없음) */
  analysisLoop: true,
  /** 3단계: mock UI 갱신 */
  mockMetrics: false,
  /** 4단계: MediaPipe 모델 로드 */
  mediapipe: true,
  /** 5단계: 자세 detect + overlay */
  postureDetect: true,
} as const;
