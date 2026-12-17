/* ==========================================================================
   KDM+ 부산 6기 롤링페이퍼 — 데이터 파일
   이 파일만 고치면 사이트 전체에 반영돼요.

   members[]  : 6기 12명. 순서대로 Frame 01 ~ 12 로 표시돼요.
     id       : 주소에 쓰이는 영문 아이디 (예: #/m/haneul). 영문·숫자·하이픈만.
     name     : 이름 (한글)
     en       : 영문 이름 (카드에 작게 표시, 생략 가능)
     pw       : 비밀번호(생년월일 YYMMDD)의 해시값. 생일 자체는 파일에 남기지 않아요.
                새로 만들거나 바꿀 때:  node tools/hash.js <id> <YYMMDD>
                출력된 값을 그대로 붙여넣으면 돼요. 비워두면 '비밀번호 미설정' 보드가 돼요.
     messages : 7기가 쓴 편지들
       from   : 쓴 사람 (7기 이름) — 이 이름이 커서 라벨로 날아다녀요
       text   : 편지 내용 (줄바꿈은 \n)
       color  : (선택) 포스트잇 색. "yellow" | "peach" | "mint" | "sky" | "lilac" | "apricot"

   writers[]  : (선택) 7기 명단. 비워두면 messages 의 from 에서 자동으로 모아요.
                편지를 안 쓴 7기도 로딩 커서로 등장시키고 싶으면 여기에 적어주세요.

   ⚠ 정적 웹이라 이 파일은 누구나 내려받아 볼 수 있어요.
     생년월일은 해시로만 들어 있어 바로 읽을 수는 없지만, 편지 내용은 그대로 보여요.
   ========================================================================== */

window.ROLLING = {
  cohort: "6기",
  from: "7기",
  year: 2026,

  // 7기 15명 — 편지를 안 쓴 사람도 로딩 커서로 등장해요
  writers: ["안진영", "강주연", "박성빈", "이태민", "신현석", "이가은", "백지은", "장서은", "김수현", "김지수", "신민석", "김정원", "송연우", "옥정민", "김연주"],

  members: [
    { id: "m01", name: "권보경", pw: "001c2afd0a8dcc0c42e9498719d6f5c0c115401da01b25981cbf56fde65b8722", messages: [] },
    { id: "m02", name: "박건화", pw: "327d836c9e0248156996406e7a76ffcbcbcaf2070e2c968efb2c692803954f0f", messages: [] },
    { id: "m03", name: "석유민", pw: "584fc16c8be2448e41ee38fc416bda9e7af4a1c67e69b58fb463fbcedba550e6", messages: [] },
    { id: "m04", name: "손민호", pw: "b55cfa4e87b15e0e7aaad3f2da1caf6e5ebbf941c27ea97ac935020fe3f74389", messages: [] },
    { id: "m05", name: "이승훈", pw: "52cf5e9ef80a7f91ddf6d77b755deae5b0852da2813a08fe12c55caff30f1506", messages: [] },
    { id: "m06", name: "지승준", pw: "5d36c392bc4f29020286eaa9c2a4eed2bf34e3e75828a66f1eea79177ceb5171", messages: [] },
    { id: "m07", name: "은경수", pw: "", messages: [] },  // 비밀번호 미정 — node tools/hash.js m07 YYMMDD 결과를 넣어주세요
    { id: "m08", name: "이예진", pw: "f975d5d39c55f023fcf2713929e9ff1349581f2a7b84230ccf24685aafe4c054", messages: [] },
    { id: "m09", name: "이지원", pw: "3c8009125856e70359025f08ae64b24947fe5857a3469f82880e1ed9a5ede512", messages: [] },
    { id: "m10", name: "이지현", pw: "2d2ac3648892a398f8e47a1c432c9f0c5adeaf8d7cd6cab5371610740461a205", messages: [] },
    { id: "m11", name: "정지수", pw: "551caf05e26dd1d54a9b43cae670b1f5dea78c432b1ed242d74bf2c5c4ea9001", messages: [] },
    { id: "m12", name: "한예은", pw: "522f946670bb3312c6b60a64e47ab2bf4c9e49794195de646b0148355fdc2a3c", messages: [] },
  ],
};
