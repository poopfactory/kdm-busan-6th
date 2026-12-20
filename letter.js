(() => {
  const entries = window.ROLLING_PAPER_DATA || {};
  const id = new URLSearchParams(location.search).get('to');
  const recipient = entries[id];
  const $ = selector => document.querySelector(selector);
  const error = $('#lock-error');
  if (!recipient) {
    $('#recipient-name').textContent = 'NOT FOUND';
    $('#recipient-ko').textContent = '프로필을 찾을 수 없습니다.';
    $('#unlock-form').hidden = true;
    return;
  }
  $('#recipient-index').textContent = `[ ${id} ] / 12`;
  $('#recipient-name').textContent = recipient.name;
  $('#recipient-ko').textContent = recipient.ko;
  document.title = `${recipient.name} — ROLLING PAPER`;

  const bytes = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
  const decrypt = async password => {
    const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: bytes(recipient.salt), iterations: 310000, hash: 'SHA-256' },
      keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
    );
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(recipient.iv) }, key, bytes(recipient.data));
    return JSON.parse(new TextDecoder().decode(plain));
  };
  $('#unlock-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!crypto?.subtle) {
      error.textContent = 'HTTPS에서 페이지를 열어주세요.';
      return;
    }
    const input = $('#passcode');
    const button = $('#unlock-form button');
    if (!input.value) { error.textContent = '비밀번호를 입력해주세요.'; input.focus(); return; }
    button.disabled = true;
    button.textContent = 'OPENING…';
    error.textContent = '';
    try {
      const letters = await decrypt(input.value);
      input.value = '';
      showLetters(letters);
    } catch {
      error.textContent = '비밀번호가 맞지 않습니다. 다시 확인해주세요.';
      input.select();
    } finally {
      button.disabled = false;
      button.textContent = 'UNLOCK ↗';
    }
  });
  function showLetters(letters) {
    $('#lock-view').hidden = true;
    $('#paper-view').hidden = false;
    $('#paper-title').textContent = recipient.name;
    $('#paper-count').textContent = `${String(letters.length).padStart(2, '0')} LETTERS / FROM THE 7TH COHORT`;
    const container = $('#letters');
    container.replaceChildren();
    letters.forEach((letter, index) => {
      const card = document.createElement('article');
      card.className = 'letter-card';
      const number = document.createElement('span');
      number.className = 'letter-card-index';
      number.textContent = `[ ${String(index + 1).padStart(2, '0')} ]`;
      const quote = document.createElement('blockquote');
      quote.textContent = letter.body;
      const author = document.createElement('p');
      author.className = 'letter-card-author';
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      author.append(arrow, `FROM ${letter.author}`);
      card.append(number, quote, author);
      container.append(card);
    });
    scrollTo(0, 0);
    $('#paper-title').focus({ preventScroll: true });
  }
})();
