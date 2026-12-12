# TTEUKKEUN — 매움지수 테스트 (¿Qué nivel de picante tienes hoy?)

NFC 키링으로 열리는 뜨끈의 인터랙티브 매움지수 테스트입니다. 빌드 과정이 없는 정적 HTML/CSS/JS 사이트입니다.

## 실행

```bash
cd tteukkeun
python3 -m http.server 8000
```
브라우저에서 http://localhost:8000 을 엽니다. 휴대폰에서 확인하려면 같은 Wi‑Fi에서 `http://<컴퓨터 IP>:8000`으로 접속하세요.

## NFC 키링 URL
정적 호스팅(GitHub Pages, Netlify, Vercel 등)에 폴더를 그대로 올리고, **루트 URL**(예: `https://tteukkeun.example/`)을 NFC 태그에 기록합니다.
화면별 주소: `#/` 시작 · `#/test/1`~`5` 질문 · `#/resultado/suave|medio|picante` 결과 · `#/receta/suave|medio|picante` 레시피.

## 파일 구조
```
index.html          화면 골격 + 아이콘 SVG
css/fonts.css       폰트(사이트에 포함) — Bagel Fat One(제목) · Noto Sans / Noto Sans KR(본문·퀴즈)
css/style.css       디자인 시스템 (토큰 → 컴포넌트 → 화면 → 모션)
js/data.js          ★ 질문 · 결과 문구 · 레시피 · 이미지 경로 (여기만 수정)
js/app.js           라우터 · 점수 계산 · 화면 렌더링 · 뚝배기 일러스트
assets/fonts/       폰트 파일
assets/characters/  결과 화면 폴폴이 일러스트
assets/food/        결과·레시피 음식 일러스트 (사이트용 .webp + 원본 .png 보관)
assets/pairing/     음료 페어링 일러스트 (사이트용 .webp, 원본은 originals/)
assets/hero/        시작 화면 애니메이션 (원본 프레임은 frames/)
assets/logo/        로고
```

## 에셋 교체 방법
1. 파일을 `assets/` 아래 해당 폴더에 넣습니다.
2. `js/data.js`의 `assets` 항목에 경로를 적습니다. 비어 있으면 자리표시자가 보입니다.

| 항목 | 위치 | 권장 형식 |
|---|---|---|
| 로고 ✅ | `assets.logo` → `assets/logo/tteukkeun-logo.svg` | SVG 원본 그대로 (시작 48px · 결과 44px, 파비콘 겸용) |
| 결과 화면 캐릭터 ✅ | `assets.characters.*` → `assets/characters/result-*.png` | 1080×1080 투명 PNG |
| 음료 페어링 ✅ | `assets.pairing.*` → `assets/pairing/pairing-*.webp` | 800×800 무손실 WebP (흰 배경은 카드 색에 곱하기로 섞임). 원본 3334px PNG는 `assets/pairing/originals/` |
| 시작 화면 일러스트 | `assets.heroImageWebp` 등 → `assets/hero/` | 애니메이션 WebP. 원본 PNG 프레임(1000×1100, 30fps, 151장)은 `assets/hero/frames/`에 보관 |
| 퀴즈 카드 아래 반응 캐릭터 | `assets.quizMascot` | 투명 PNG |
| 음식 일러스트 ✅ | `assets.food.*` → `assets/food/food-*.webp` | 1200×1200 투명 PNG → 무손실 WebP로 변환. 원본 PNG는 같은 폴더에 보관 |

레시피 3종은 `js/data.js`의 `recipes`에 입력되어 있습니다 (레시피 페이지는 한국어 → 스페인어 순으로 표시).
한국어 병기를 끄려면 `config.showKorean: false`로 바꿉니다.

## 점수 로직
A=1, B=2, C=3 → 총점 5–15 · 5–8 SUAVE / 9–12 MEDIO / 13–15 PICANTE.
