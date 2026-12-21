# KDM+ BUSAN — Graduation 2026

Figma의 **Section 2**를 바탕으로 만든 정적 웹사이트입니다. Intro, 활동 시퀀스, Momentum 정의, 브랜딩 및 축하 1·2·3, 롤링페이퍼 소개, 7기 이름 15개의 등장과 확산, [ 06 ] 전환, 6기 12명 프로필까지 구현했습니다.

## 보기

`index.html`을 브라우저에서 열면 됩니다. GitHub Pages는 저장소의 `main / (root)`에서 배포합니다. 빌드나 패키지 설치는 필요하지 않습니다.

## 인터랙션

- 장면 단위 자동 스크롤: 한 번의 휠·스와이프·방향키 입력으로 다음 장면이 완성되는 지점까지 연출이 자동 재생되며 이동함(위로 입력하면 이전 장면). 멈추는 지점은 `script.js`의 `sceneStops()`에서 조정. 트랙패드 관성은 한 번의 이동으로 묶음. 6기 프로필(편지) 구간은 입구에서만 멈추고 그 안은 데스크톱·모바일 모두 자유 스크롤(모바일 760px 이하는 2열 카드 목록). 한 번 프로필(편지) 구간에 들어오면 위로 올려도 인트로로 돌아가지 않고(편지 화면에서 돌아올 때도 유지), 왼쪽 위 `KDM+ BUSAN` 로고를 눌러야 인트로부터 다시 시작
- Intro에서 아래로 한 번 스크롤: 약 6초 동안 활동 시퀀스가 자동 재생되고 약 3.5회 반복하며 가속 후 감속해 끝 화면에 멈춤
- Momentum: 자동 시퀀스가 흰 끝 화면에서 멈추며 `Momentum`은 `ACCUMULATED` 바로 아래에 표시. 다음 스크롤부터 그 단어가 검은 정의 화면으로 이어져 이동. `Momentum`과 `운동량`을 먼저 보여 준 뒤 간격을 두고 영문 정의와 한글 해석이 순서대로 등장
- 브랜딩 및 축하 1·2: Figma 원본 사진이 아래에서 올라오며 화면을 채움. 영문과 한글 메시지가 모두 나타난 상태에서 한 번 멈추고, 다음 스크롤 입력부터 사진이 위로 움직이고 작아지며 사라짐
- 마우스: × 무늬 말 커서가 움직일 때 레퍼런스의 달리기 자세를 15프레임으로 재생해 네 다리, 머리, 꼬리가 함께 움직임. 멈추면 첫 프레임에서 정지함. 이동 경로에는 짧게 사라지는 발자국이 남음. 터치 화면과 모션 감소 설정에서는 기본 커서 사용
- 브랜딩 및 축하 3: 원본의 계단형 문구를 배치하고 메인·오른쪽·왼쪽 사진이 스크롤에 맞춰 차례로 나타남. 완성된 화면에서 약 한 화면 높이만큼 머문 뒤 추가 스크롤로 롤링페이퍼가 이어짐
- 브랜딩 및 축하 3의 `Momentum` 제목과 본문, 롤링페이퍼 소개의 제목과 본문은 사진들과 같은 중앙 레이아웃의 왼쪽 기준선에 맞춤
- 롤링페이퍼 소개: 제목과 메시지만 표시하며, 다음 이름 전환 화면으로 이어짐
- 이름 전환: Figma의 ‘브랜딩 및 롤링페이퍼 2’처럼 7기 이름 15개가 한 개씩 중앙에 맞춘 5열×3행으로 등장함. Juyeon Kang과 Jinyeong Ahn이 먼저 양쪽 끝 자리로 이동해 0·1 조각을 내려놓고, 나머지 이름도 차례로 자리까지 이동해 조각을 남긴 다음 ‘브랜딩 및 롤링페이퍼 3’의 위치로 퍼짐
- 숫자 전환: 각 라벨이 놓은 0·1로 중앙 [ 06 ]이 완성되고 같은 자리에서 단색 글자로 변함. 확대 도중에만 짧게 화면 왜곡이 지나가며, 확대 후에는 선명한 폰트 글자로 남음
- 프로필: 화살표 방향으로 가로 이동하며 6기 12명 표시

## 수정할 곳

- 활동 목록과 안내 문구, 7기 이름 15개, 6기 이름 12개: `index.html`
- 스크롤 길이와 연출: `styles.css`의 `.sequence`, `.momentum-definition`, `.celebration-visual`, `.rolling`, `.name-transition`, `.profiles`; `script.js`의 `update()`와 `renderNameField()`
- 축하 이미지: `assets/momentum-wide.png`와 `assets/celebration-3-*.png` (Figma 원본 에셋)
- Momentum 정의 및 축하 문구: `index.html`의 `.momentum-definition`, `.celebration-message`, `.celebration-three`
- 폰트: `assets/fonts/D2Coding-Regular.ttf`, `assets/fonts/Pretendard-Regular.woff2`
- 커서: `assets/cursor-horse-gallop.png` (달리기 프레임을 투명 스프라이트로 만든 이미지)

## 개인 롤링페이퍼

하단의 12명 이름을 누르면 각자의 잠금 화면(`letter.html`)으로 이동합니다. 개인 비밀번호를 입력하면 해당 수신자에게 남겨진 편지만 표시됩니다. 구글폼 답변 원문을 유지하고 작성자 이름을 가나다순으로 정렬했습니다. 폼의 `연주`는 `김연주`로 표시합니다. 답변은 AES-GCM으로 암호화되어 `rolling-paper-data.js`에 들어 있고, 비밀번호는 웹사이트 파일에 포함되어 있지 않습니다.

비밀번호 목록 `work/rolling-paper-passwords-private.csv`(형식: `id,ko,password`)와 구글폼 원본 `work/responses.csv`는 `.gitignore`로 제외되어 있으니 커밋·배포하지 마세요. GitHub Pages는 HTTPS라서 편지 잠금 기능이 동작합니다. 로컬에서는 `localhost` 또는 HTTPS 주소에서만 열립니다.

구글폼 응답을 다시 내려받으면 CSV를 `work/responses.csv`로 바꾼 뒤 아래 명령으로 데이터를 다시 만드세요. 같은 작성자가 여러 번 제출했다면 마지막 답변을 사용합니다.

```powershell
node tools/build-rolling-paper.js work/responses.csv work/rolling-paper-passwords-private.csv
```

개인 사진은 아직 추가하지 않았습니다.

폰트 라이선스 원문은 `assets/fonts/D2Coding-OFL.txt`와 `assets/fonts/PRETENDARD-LICENSE.txt`에 포함되어 있습니다.
