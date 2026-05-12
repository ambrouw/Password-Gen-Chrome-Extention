'use strict'; 

const CHAR_SETS = {
  digits:    '0123456789',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  special:   '~!@#$%^&*()-_=+[]{};:,<>/?€£µ',
};

const SIMILAR_CHARS = new Set(['0', 'O', 'o', '1', 'l', 'I']);


function cryptoRandInt(max) {
  if (max <= 1) return 0;
  const limit = (2 ** 32) - ((2 ** 32) % max);
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

function cryptoShuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * 
 *
 * @param {{
 *   digits: boolean,
 *   lowercase: boolean,
 *   uppercase: boolean,
 *   special: boolean,
 *   custom: string,
 *   excludeSimilar: boolean
 * }} opts
 *
 * @returns {{
 *   pool: string[],
 *   mandatorySets: string[][],
 *   error: string|null
 * }}
 */
function buildPool(opts) {
  const mandatorySets = [];

  for (const [key, chars] of Object.entries(CHAR_SETS)) {
    if (!opts[key]) continue;
    let setChars = opts.excludeSimilar
      ? chars.split('').filter(c => !SIMILAR_CHARS.has(c))
      : chars.split('');

    if (setChars.length === 0) {
      return {
        pool: [],
        mandatorySets: [],
        error: `Le type « ${key} » ne contient plus aucun caractère après exclusion des similaires.`,
      };
    }
    mandatorySets.push(setChars);
  }

  const customChars = [];
  if (opts.custom) {
    const seen = new Set();
    for (const c of opts.custom) {
      if (!seen.has(c)) {
        seen.add(c);
        if (!opts.excludeSimilar || !SIMILAR_CHARS.has(c)) {
          customChars.push(c);
        }
      }
    }
  }

  if (mandatorySets.length === 0 && customChars.length === 0) {
    return {
      pool: [],
      mandatorySets: [],
      error: 'Sélectionnez au moins un type de caractère, ou saisissez des caractères personnalisés.',
    };
  }

  const seen = new Set();
  const pool = [];
  for (const set of mandatorySets) {
    for (const c of set) {
      if (!seen.has(c)) { seen.add(c); pool.push(c); }
    }
  }
  for (const c of customChars) {
    if (!seen.has(c)) { seen.add(c); pool.push(c); }
  }

  return { pool, mandatorySets, error: null };
}

/**
 * 
 *
 * @param {{
 *   digits: boolean,
 *   lowercase: boolean,
 *   uppercase: boolean,
 *   special: boolean,
 *   custom: string,
 *   excludeSimilar: boolean,
 *   length: number,
 *   quantity: number
 * }} opts
 *
 * @returns {{ passwords: string[], error: string|null }}
 */
function generatePasswords(opts) {
  const { pool, mandatorySets, error } = buildPool(opts);
  if (error) return { passwords: [], error };

  const length   = opts.length;
  const quantity = opts.quantity;

  if (length < mandatorySets.length) {
    return {
      passwords: [],
      error: `La longueur (${length}) est trop faible. Il faut au moins ${mandatorySets.length} caractère(s) pour couvrir tous les types sélectionnés.`,
    };
  }

  const passwords = [];

  for (let p = 0; p < quantity; p++) {
    const chars = [];

    for (const set of mandatorySets) {
      chars.push(set[cryptoRandInt(set.length)]);
    }

    while (chars.length < length) {
      chars.push(pool[cryptoRandInt(pool.length)]);
    }

    cryptoShuffle(chars);
    passwords.push(chars.join(''));
  }

  return { passwords, error: null };
}
