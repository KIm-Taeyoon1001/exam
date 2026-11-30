# 시험공부 플래너 — Cloudflare Worker

ClassMate와 별개의 정적 PWA입니다. 공개 Git 저장소에 영어 본문 원문이나 교과서 원본은 포함하지 않았습니다.

## Cloudflare Git 연결

GitHub 저장소를 Workers Builds에 연결합니다. 저장소 루트의 `wrangler.jsonc`를 사용합니다. Worker 이름은 `exam-study-pwa`입니다. Cloudflare 대시보드의 Worker 이름도 같아야 합니다. 빌드 명령은 비우고, 배포 명령은 `npx wrangler deploy`를 사용합니다.

`dist/worksheets/`에는 10과목의 인쇄용 학습지가 있습니다. 각 페이지의 인쇄 버튼으로 PDF를 저장할 수 있습니다. 영어 3·4단원 본문은 앱의 영어 화면에서 개인 TXT를 불러옵니다.

100점은 학습 목표입니다. 미적분Ⅱ 전용 자료와 다운로드 제한 자료 등은 원본 대조가 필요합니다.


## 학습 경험 v2
- 듀오링고의 학습 목표·XP·레벨·연속 학습에서 영감을 받은 게임화 UI
- 암기고래/클래스카드의 카드 회상, 단계별 문제 풀이, 오답 반복 학습 흐름
- 과목별 개념 완료와 카드/문제 풀이에 XP 지급
- 하루 50 XP 목표, 레벨은 100 XP 단위로 상승
- 학습 데이터는 브라우저 localStorage에 저장되며 계정 동기화는 아직 제공하지 않습니다.
