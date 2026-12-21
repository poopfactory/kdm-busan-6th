#!/usr/bin/env node
/*
 * 구글폼 응답 CSV → rolling-paper-data.js (수신자별 AES-GCM 암호화)
 *
 *   node tools/build-rolling-paper.js work/responses.csv work/rolling-paper-passwords-private.csv
 *
 * 비밀번호 CSV 형식: id,ko,password  (예: 01,홍길동,000000)
 * 응답 CSV와 비밀번호 CSV는 work/ 안에 두세요. .gitignore로 커밋되지 않습니다.
 * 웹 쪽 복호화(letter.js)와 같은 PBKDF2(SHA-256, 310000회) + AES-GCM-256 방식입니다.
 */
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const { subtle } = webcrypto;

const ROOT = path.join(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'rolling-paper-data.js');
const AUTHOR_ALIAS = { '연주': '김연주' };

function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim()));
}

async function encrypt(password, payload) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const material = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const data = await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload)));
  const b64 = v => Buffer.from(v).toString('base64');
  return { salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) };
}

async function main() {
  const [responsesPath, passwordsPath] = process.argv.slice(2);
  if (!responsesPath || !passwordsPath) {
    console.error('사용법: node tools/build-rolling-paper.js <응답.csv> <비밀번호.csv>');
    process.exit(1);
  }
  global.window = {};
  require(DATA_FILE);
  const current = window.ROLLING_PAPER_DATA; // 영문 이름(name)을 유지하기 위해 읽음

  const passwords = {};
  for (const [id, ko, password] of parseCSV(fs.readFileSync(passwordsPath, 'utf8')).slice(1)) {
    if (!password || !password.trim()) throw new Error(`${id} ${ko}: 비밀번호가 비어 있어요`);
    passwords[id.trim().padStart(2, '0')] = { ko: ko.trim(), password: password.trim() };
  }

  const [header, ...rows] = parseCSV(fs.readFileSync(responsesPath, 'utf8'));
  const authorCol = header.findIndex(h => h.includes('작성자'));
  const timeCol = header.findIndex(h => h.includes('타임스탬프'));
  if (authorCol < 0) throw new Error('작성자 열을 찾지 못했어요');

  const out = {};
  const collator = new Intl.Collator('ko');
  for (const [id, info] of Object.entries(passwords)) {
    const col = header.findIndex(h => h.includes(info.ko));
    if (col < 0) throw new Error(`${info.ko} 열을 찾지 못했어요`);
    const byAuthor = new Map(); // 같은 작성자가 여러 번 제출하면 마지막(가장 늦은) 답변 사용
    for (const r of rows) {
      const body = (r[col] || '').trim();
      if (!body) continue;
      const raw = (r[authorCol] || '').trim();
      const author = AUTHOR_ALIAS[raw] || raw;
      byAuthor.set(author, { author, body, t: r[timeCol] || '' });
    }
    const letters = [...byAuthor.values()]
      .sort((a, b) => collator.compare(a.author, b.author))
      .map(({ author, body }) => ({ author, body }));
    const name = current[id]?.name || info.ko;
    out[id] = { name, ko: info.ko, ...(await encrypt(info.password, letters)) };
    console.log(`${id} ${info.ko}: 편지 ${letters.length}통`);
  }
  fs.writeFileSync(DATA_FILE, 'window.ROLLING_PAPER_DATA=' + JSON.stringify(out) + ';\n');
  console.log('rolling-paper-data.js 를 다시 만들었어요.');
}

main().catch(e => { console.error(e.message); process.exit(1); });
