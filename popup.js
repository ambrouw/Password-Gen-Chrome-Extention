'use strict';


const form                = document.getElementById('passwordForm');
const chkDigits           = document.getElementById('include_digits');
const chkLower            = document.getElementById('include_lowercase');
const chkUpper            = document.getElementById('include_uppercase');
const chkSpecial          = document.getElementById('include_special');
const chkExclude          = document.getElementById('exclude_similar');
const inputCustom         = document.getElementById('custom_characters');
const inputLength         = document.getElementById('password_length');
const inputQuantity       = document.getElementById('quantity');
const errorMsg            = document.getElementById('errorMsg');
const resultsDiv          = document.getElementById('results');
const passwordList        = document.getElementById('passwordList');
const copyAllBtn          = document.getElementById('copyAllBtn');
const quickPasswordDisplay = document.getElementById('quickPassword');
const quickCopyBtn        = document.getElementById('quickCopyBtn');


const STORAGE_KEY = 'pwgen_options';

const DEFAULTS = {
  digits:       true,
  lowercase:    true,
  uppercase:    true,
  special:      false,
  excludeSim:   true,
  custom:       '',
  length:       14,
  quantity:     1,
};


function readOptions() {
  return {
    digits:      chkDigits.checked,
    lowercase:   chkLower.checked,
    uppercase:   chkUpper.checked,
    special:     chkSpecial.checked,
    excludeSim:  chkExclude.checked,
    custom:      inputCustom.value,
    length:      Number(inputLength.value),
    quantity:    Number(inputQuantity.value),
  };
}

function applyOptions(saved) {
  chkDigits.checked   = saved.digits    ?? DEFAULTS.digits;
  chkLower.checked    = saved.lowercase ?? DEFAULTS.lowercase;
  chkUpper.checked    = saved.uppercase ?? DEFAULTS.uppercase;
  chkSpecial.checked  = saved.special   ?? DEFAULTS.special;
  chkExclude.checked  = saved.excludeSim ?? DEFAULTS.excludeSim;
  inputCustom.value   = saved.custom    ?? DEFAULTS.custom;
  inputLength.value   = saved.length    ?? DEFAULTS.length;
  inputQuantity.value = saved.quantity  ?? DEFAULTS.quantity;
}

function saveOptions() {
  chrome.storage.local.set({ [STORAGE_KEY]: readOptions() });
}


function validateNumbers() {
  let length = parseInt(inputLength.value, 10);
  if (isNaN(length) || length < 4)   length = 4;
  if (length > 512)                   length = 512;
  inputLength.value = length;

  let quantity = parseInt(inputQuantity.value, 10);
  if (isNaN(quantity) || quantity < 1) quantity = 1;
  if (quantity > 30)                   quantity = 30;
  inputQuantity.value = quantity;
}


function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.hidden = false;
  resultsDiv.hidden = true;
}

function clearError() {
  errorMsg.hidden = true;
  errorMsg.textContent = '';
}


async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function flashCopied(btn) {
  btn.textContent = 'Copié ✓';
  btn.classList.add('copied');
  setTimeout(() => {
    btn.textContent = 'Copier';
    btn.classList.remove('copied');
  }, 1800);
}


function renderPasswords(passwords) {
  passwordList.innerHTML = '';

  for (const pw of passwords) {
    const li = document.createElement('li');
    li.className = 'password-item';

    const span = document.createElement('span');
    span.className = 'password-text';
    span.textContent = pw;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-copy-one';
    btn.textContent = 'Copier';
    btn.addEventListener('click', async () => {
      await copyText(pw);
      flashCopied(btn);
    });

    li.appendChild(span);
    li.appendChild(btn);
    passwordList.appendChild(li);
  }

  resultsDiv.hidden = false;
}


form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearError();
  validateNumbers();

  const opts = readOptions();
  saveOptions();

  const { passwords, error } = generatePasswords({
    digits:        opts.digits,
    lowercase:     opts.lowercase,
    uppercase:     opts.uppercase,
    special:       opts.special,
    custom:        opts.custom,
    excludeSimilar: opts.excludeSim,
    length:        opts.length,
    quantity:      opts.quantity,
  });

  if (error) {
    showError(error);
    return;
  }

  renderPasswords(passwords);
});


copyAllBtn.addEventListener('click', async () => {
  const items = passwordList.querySelectorAll('.password-text');
  const all = Array.from(items).map(s => s.textContent).join('\n');
  await copyText(all);

  const orig = copyAllBtn.textContent;
  copyAllBtn.textContent = 'Copié ✓';
  setTimeout(() => { copyAllBtn.textContent = orig; }, 1800);
});


[chkDigits, chkLower, chkUpper, chkSpecial, chkExclude].forEach(el => {
  el.addEventListener('change', saveOptions);
});
inputCustom.addEventListener('input', saveOptions);
inputLength.addEventListener('change', saveOptions);
inputQuantity.addEventListener('change', saveOptions);


quickCopyBtn.addEventListener('click', async () => {
  validateNumbers();
  const opts = readOptions();

  const { passwords, error } = generatePasswords({
    digits:         opts.digits,
    lowercase:      opts.lowercase,
    uppercase:      opts.uppercase,
    special:        opts.special,
    custom:         opts.custom,
    excludeSimilar: opts.excludeSim,
    length:         opts.length,
    quantity:       1,
  });

  if (error) {
    quickPasswordDisplay.value       = '';
    quickPasswordDisplay.placeholder = error;
    return;
  }

  const pw = passwords[0];
  quickPasswordDisplay.value = pw;
  quickPasswordDisplay.placeholder = '—';

  await copyText(pw);

  quickCopyBtn.textContent = 'Copié ✓';
  quickCopyBtn.classList.add('copied');
  setTimeout(() => {
    quickCopyBtn.textContent = 'Générer & Copier';
    quickCopyBtn.classList.remove('copied');
  }, 1800);
});


chrome.storage.local.get(STORAGE_KEY, (result) => {
  if (result[STORAGE_KEY]) {
    applyOptions(result[STORAGE_KEY]);
  }
});
