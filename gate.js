(() => {
const LOCK = {"iter": 200000, "salt": "aa1aa38d0c0dda608af6d9ab30a18057", "hash": "55ed9a85b032a8639a2c2a5c8826cffd94c3f6cf06079c2c0e8afd38c8e889d9"}, NAME = 'tbot_gate', DAYS = 30;
const get = () => { const m = document.cookie.match(new RegExp('(?:^|; )' + NAME + '=([0-9a-f]+)')); return m ? m[1] : ''; };
if (get() === LOCK.hash) return;  // already opened on this browser
let lang = null; try { lang = localStorage.getItem('tbot-lang'); } catch (e) {}
const ja = lang === 'ja' || (!lang && (navigator.language || '').startsWith('ja'));
const T = (en, jp) => ja ? jp : en;
const hide = document.createElement('style');
hide.textContent = 'body>*:not(#tbot-gate){display:none!important}html{background:#0d1117}';
document.head.appendChild(hide);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const derive = async pw => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(LOCK.salt.match(/../g).map(h => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({name: 'PBKDF2', salt, iterations: LOCK.iter, hash: 'SHA-256'}, key, 256));
};
const build = () => {
  const box = document.createElement('div'); box.id = 'tbot-gate';
  box.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#0d1117;'
    + 'color:#e6edf3;font:16px system-ui,sans-serif;z-index:99999';
  box.innerHTML = '<form style="width:min(340px,90vw)"><h1 style="font-size:1.2rem;margin:0 0 14px">tbot</h1>'
    + '<label style="display:block;margin-bottom:8px">' + T('Password', 'パスワード')
    + '<input type="password" autocomplete="current-password" required autofocus style="display:block;width:100%;'
    + 'box-sizing:border-box;margin-top:6px;padding:8px;font:inherit;border:1px solid #30363d;border-radius:6px;'
    + 'background:#161b22;color:inherit"></label>'
    + '<button type="submit" style="font:inherit;padding:7px 18px;border:1px solid #1f6feb;border-radius:6px;'
    + 'background:#1f6feb;color:#fff;cursor:pointer">' + T('Open', '開く') + '</button> '
    + '<span style="color:#ff7b72"></span></form>';
  document.body.appendChild(box);
  const form = box.querySelector('form'), input = box.querySelector('input'), msg = box.querySelector('span');
  input.focus();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!window.crypto || !crypto.subtle) { msg.textContent = T('This needs https.', 'httpsで開いてください。'); return; }
    msg.textContent = '...';
    if (await derive(input.value) === LOCK.hash) {
      document.cookie = NAME + '=' + LOCK.hash + ';max-age=' + DAYS * 86400 + ';path=/;SameSite=Lax'
        + (location.protocol === 'https:' ? ';Secure' : '');
      box.remove(); hide.remove();
    } else { msg.textContent = T('Wrong password.', 'パスワードが違います。'); input.value = ''; input.focus(); }
  });
};
if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
