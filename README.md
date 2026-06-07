# Turtleneck Coach

웹캠 기반 거북목 자세 교정 웹앱입니다. 모든 자세 분석은 브라우저에서 처리됩니다.

## 기술 스택

- Next.js (App Router)
- TypeScript
- Tailwind CSS
## 실행

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

## 현재 상태: 5단계 (실시간 자세 분석)

- **Start Camera** → MediaPipe 로드 → **300ms 간격** detect
- 거북목 지수·목 각도·overlay·5초 지속 시 경고
- CPU delegate · 카메라 중지 시 모델·루프 해제

### 사용

```bash
npm run dev
```

정면 앉은 자세 · 밝은 조명 권장.

### 메모리 이슈 시

`src/config/features.ts`에서 `postureDetect: false`로 되돌리기.

## 권장 환경

- Chrome / Edge 최신 버전
- HTTPS 또는 `localhost` (카메라 API 요구)
- 상반신이 보이도록 정면 앉은 자세, 밝은 조명
