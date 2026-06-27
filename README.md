# Busan Foodie 🍜💜

부산에 온 외국인(특히 BTS ARMY)에게 **가성비 맛집**을 한·영 병기로 소개하는 정적 홈페이지.
길거리 홍보 시 큐알/화면으로 보여주기 위해 만들었습니다.

A static, **offline-first**, bilingual (한국어 + English) site that recommends
budget-friendly restaurants in Busan to visitors.

---

## ✨ 특징 / Features

- **오프라인 동작** — 외부 CDN·폰트·네트워크 의존성 0. 와이파이 없이도 그대로 열립니다.
- **반응형** — 데스크탑 / 태블릿 / 모바일 모두 대응.
- **한·영 병기** — 모든 문구가 영어 + 한글로 함께 표시됩니다.
- **대화 흐름 반영** — 서론(인사) → 도입(바가지 이야기) → 맛집 추천 → 마무리.
- **맛집 목록 분리** — `restaurants.js`만 고치면 내용을 쉽게 바꿀 수 있습니다.

## 📁 파일 구조 / Files

```
busan-foodie/
├── index.html        ← 페이지 구조 (서론·도입·맛집·마무리)
├── styles.css        ← 디자인 (반응형 포함)
├── restaurants.js    ← ⭐ 맛집 목록 (여기만 수정하면 됨)
├── script.js         ← 맛집 카드 렌더링
├── vercel.json       ← 배포 설정
├── assets/qr/        ← QR 이미지 넣는 곳
└── README.md
```

---

## 🍽 맛집 추가하기 / Adding restaurants

`restaurants.js` 파일을 열고 블록을 채우거나 복사하세요.
Open `restaurants.js` and fill in / copy a block:

```js
{
  nameEn: "Halmae Gukbap",        // 영어 이름
  nameKo: "할매국밥",              // 한글 이름
  tagEn: "Pork soup",             // 분류 (영)
  tagKo: "돼지국밥",              // 분류 (한)
  descEn: "Rich pork-bone broth, a Busan classic.",
  descKo: "진한 돼지뼈 육수, 부산의 대표 음식.",
  price: "₩9,000~",
  area: "Seomyeon 서면",
  link: "https://maps.app.goo.gl/xxxxx",   // 공유할 링크 (없으면 "")
  qr: "assets/qr/halmae.png"               // QR 이미지 경로 (없으면 "")
}
```

- `link` 또는 `qr`를 `""` 로 두면 "준비중 / coming soon" 으로 표시됩니다.
- 카드 개수는 자유 — 블록을 추가/삭제하면 자동으로 그려집니다.

---

## 📷 QR 코드 만들기 / Creating QR codes

홈페이지가 **오프라인에서도 동작**해야 하므로, QR은 외부 서비스로 실시간 생성하지 않고
**미리 이미지로 만들어** `assets/qr/` 폴더에 넣습니다.

The site must work offline, so generate QR images ahead of time and drop them in `assets/qr/`.

### 방법 A — 가장 쉬움 (웹사이트, 인터넷 필요 1회)
1. https://www.qr-code-generator.com 또는 https://qrcode.tec-it.com 접속
2. 공유할 링크(구글맵/네이버지도/메뉴 URL) 입력
3. **PNG** 로 다운로드 → `assets/qr/` 에 저장 (예: `halmae.png`)
4. `restaurants.js` 의 `qr` 값에 경로 입력 → `"assets/qr/halmae.png"`

### 방법 B — 명령어로 한 번에 (인터넷 불필요, 추천)
터미널에서 (Mac 기준):
```bash
# 1) QR 생성기 설치 (1회)
brew install qrencode

# 2) 링크 → PNG 변환
qrencode -o assets/qr/halmae.png -s 10 "https://maps.app.goo.gl/xxxxx"
```
- `-s 10` 은 크기(픽셀 배율). 더 크게 하려면 숫자를 올리세요.
- 파일명을 `restaurants.js` 의 `qr` 경로와 맞추면 끝.

> 💡 **링크를 주시면 제가 QR 이미지까지 만들어서 폴더에 넣어 드릴 수 있어요.**
> Send me the links and I can generate the QR images for you.

---

## ▶️ 로컬에서 미리보기 / Preview locally

그냥 `index.html` 을 더블클릭해도 열립니다. 더 정확히 보려면:
Just double-click `index.html`, or run a tiny local server:

```bash
cd busan-foodie
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

---

## 🚀 Vercel 배포 / Deploy

```bash
npm i -g vercel     # 1회
cd busan-foodie
vercel              # 안내에 따라 로그인 → 배포
vercel --prod       # 정식 배포
```
또는 GitHub 에 올린 뒤 vercel.com 에서 "Import Project" 로 연결해도 됩니다.
빌드 설정 없음(정적 사이트) — 그대로 올라갑니다.

배포가 끝나면 받은 주소(예: `https://busan-foodie.vercel.app`)로
**홈페이지 전체 QR** 을 하나 더 만들어 전단지/명함에 인쇄하면 홍보에 좋습니다.
```bash
qrencode -o site-qr.png -s 12 "https://busan-foodie.vercel.app"
```
