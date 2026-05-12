'use strict';


const ICON_W  = 24;
const ICON_H  = 24;
const ICON_ID = '__pwgen_icon__';
const ATTR    = 'data-pwgen-attached';

const SVG_LOCK = `
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
     viewBox="0 0 24 24" fill="none"
     stroke="#cc0000" stroke-width="2.5"
     stroke-linecap="round" stroke-linejoin="round">
  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
</svg>`.trim();

const SVG_CHECK = `
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
     viewBox="0 0 24 24" fill="none"
     stroke="#1a8a00" stroke-width="2.5"
     stroke-linecap="round" stroke-linejoin="round">
  <polyline points="20 6 9 17 4 12"/>
</svg>`.trim();

function createIcon() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.title = 'Générer un mot de passe sécurisé';
  btn.setAttribute('data-pwgen-btn', '1');
  btn.innerHTML = SVG_LOCK;

  Object.assign(btn.style, {
    position:       'fixed',
    zIndex:         '2147483647',
    width:          ICON_W + 'px',
    height:         ICON_H + 'px',
    padding:        '0',
    margin:         '0',
    border:         'none',
    borderRadius:   '4px',
    background:     'transparent',
    cursor:         'pointer',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    opacity:        '0.55',
    transition:     'opacity 0.15s, background 0.15s',
    pointerEvents:  'auto',
    boxShadow:      'none',
    outline:        'none',
  });

  btn.addEventListener('mouseenter', () => {
    btn.style.opacity    = '1';
    btn.style.background = 'rgba(204,0,0,0.08)';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.opacity    = '0.55';
    btn.style.background = 'transparent';
  });

  return btn;
}

function positionIcon(btn, input) {
  const r = input.getBoundingClientRect();
  if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) {
    btn.style.visibility = 'hidden';
    return;
  }
  btn.style.visibility = 'visible';
  btn.style.left = Math.round(r.right - ICON_W - 4) + 'px';
  btn.style.top  = Math.round(r.top + (r.height - ICON_H) / 2) + 'px';
}

function getDefaultOpts() {
  return {
    digits: true, lowercase: true, uppercase: true,
    special: false, excludeSim: true, custom: '', length: 14, quantity: 1,
  };
}

async function getOptions() {
  return new Promise(resolve => {
    try {
      chrome.storage.local.get('pwgen_options', res => {
        resolve(res && res.pwgen_options ? res.pwgen_options : getDefaultOpts());
      });
    } catch {
      resolve(getDefaultOpts());
    }
  });
}

function fillInput(el, value) {
  try {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, value);
  } catch {
    el.value = value;
  }
  el.dispatchEvent(new Event('input',  { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

async function generateAndFill(input) {
  const opts = await getOptions();

  const { passwords, error } = generatePasswords({
    digits:         opts.digits       ?? true,
    lowercase:      opts.lowercase    ?? true,
    uppercase:      opts.uppercase    ?? true,
    special:        opts.special      ?? false,
    custom:         opts.custom       ?? '',
    excludeSimilar: opts.excludeSim   ?? true,
    length:         opts.length       ?? 14,
    quantity:       1,
  });

  if (error || !passwords.length) return null;

  const pw = passwords[0];
  fillInput(input, pw);

  const container = input.closest('form') || input.closest('fieldset') || input.parentElement;
  if (container) {
    container.querySelectorAll('input[type="password"]').forEach(other => {
      if (other !== input) fillInput(other, pw);
    });
  }

  return pw;
}

function flashSuccess(btn) {
  btn.innerHTML = SVG_CHECK;
  btn.style.opacity    = '1';
  btn.style.background = 'rgba(26,138,0,0.08)';
  setTimeout(() => {
    btn.innerHTML        = SVG_LOCK;
    btn.style.opacity    = '0.55';
    btn.style.background = 'transparent';
  }, 1800);
}

function getIconRoot() {
  let root = document.getElementById('__pwgen_root__');
  if (!root) {
    root = document.createElement('div');
    root.id = '__pwgen_root__';
    root.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;' +
      'overflow:visible;pointer-events:none;z-index:2147483646;';
    document.documentElement.appendChild(root);
  }
  return root;
}

function attachIcon(input) {
  if (input.hasAttribute(ATTR)) return;
  input.setAttribute(ATTR, '1');

  const btn = createIcon();
  btn.style.pointerEvents = 'auto';
  getIconRoot().appendChild(btn);
  positionIcon(btn, input);

  btn.addEventListener('click', async e => {
    e.preventDefault();
    e.stopPropagation();
    const pw = await generateAndFill(input);
    if (pw) flashSuccess(btn);
  });

  const updatePos = () => positionIcon(btn, input);
  window.addEventListener('scroll',  updatePos, { passive: true, capture: true });
  window.addEventListener('resize',  updatePos, { passive: true });

  input.addEventListener('focus', () => { btn.style.opacity = '0.25'; });
  input.addEventListener('blur',  () => { btn.style.opacity = '0.55'; });

  const domObserver = new MutationObserver(() => {
    if (!document.contains(input)) {
      btn.remove();
      domObserver.disconnect();
    }
  });
  domObserver.observe(document.documentElement, { childList: true, subtree: true });
}


function scanAll() {
  document.querySelectorAll('input[type="password"]:not([data-pwgen-attached])').forEach(attachIcon);
}

scanAll();

const pageObserver = new MutationObserver(scanAll);
pageObserver.observe(document.body, { childList: true, subtree: true });
