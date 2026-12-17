#!/usr/bin/env node
/* 보드 비밀번호 해시 만들기
   사용법:  node tools/hash.js <id> <YYMMDD>
   예시:    node tools/hash.js m07 010203
   출력된 pw 값을 data.js 의 해당 멤버 pw: "" 에 붙여넣으세요.
   (hash.js 와 같은 방식: SHA-256 20000회, id 를 소금으로 사용) */
const crypto = require('crypto');

const ROUNDS = 20000;
function rpHash(id, pw) {
  let h = crypto.createHash('sha256').update('kdm+busan-6th:' + id + ':' + pw, 'utf8').digest();
  for (let r = 1; r < ROUNDS; r++) h = crypto.createHash('sha256').update(h).digest();
  return h.toString('hex');
}

if (require.main === module) {
  const [id, pw] = process.argv.slice(2);
  if (!id || !/^\d{6}$/.test(pw || '')) {
    console.error('사용법: node tools/hash.js <id> <YYMMDD>   예) node tools/hash.js m07 010203');
    process.exit(1);
  }
  console.log(`pw: "${rpHash(id, pw)}"`);
}
module.exports = { rpHash };
