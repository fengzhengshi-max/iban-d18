import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(join(inDir, name));
const n = buf.length;

// Answers run about 10 bytes a line against 20+ input bytes a line, so
// 2n almost always holds the whole answer; emit grows it if a test of
// mostly empty lines overflows that.
let out = Buffer.allocUnsafe(Math.max(1024, n * 2));
let o = 0;

// Write "CC VALID\n" (9 bytes) or "CC INVALID\n" (11 bytes).
function emit(c0, c1, valid) {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 11);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  out[o] = c0;
  out[o + 1] = c1;
  out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; // V
    out[o + 4] = 65; // A
    out[o + 5] = 76; // L
    out[o + 6] = 73; // I
    out[o + 7] = 68; // D
    out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; // I
    out[o + 4] = 78; // N
    out[o + 5] = 86; // V
    out[o + 6] = 65; // A
    out[o + 7] = 76; // L
    out[o + 8] = 73; // I
    out[o + 9] = 68; // D
    out[o + 10] = 10;
    o += 11;
  }
}

// Body character values: digit -> 0..9, letter (either case) -> 10..35,
// anything else -> -1.
const VAL = new Int8Array(256).fill(-1);
for (let c = 48; c <= 57; c++) VAL[c] = c - 48;
for (let c = 65; c <= 90; c++) VAL[c] = c - 55;
for (let c = 97; c <= 122; c++) VAL[c] = c - 87;

let i = 0;
while (i < n) {
  // First non-space character.
  let b = buf[i];
  while (b === 32) {
    i++;
    if (i >= n) break;
    b = buf[i];
  }
  if (i >= n) {
    // Trailing spaces with no LF: spec says every line ends with LF,
    // so this is unreachable on graded input; answer the line anyway.
    emit(88, 88, false);
    break;
  }
  if (b === 10) {
    i++;
    emit(88, 88, false);
    continue;
  }
  // Upper-case a-z; anything else stays as-is and fails the A-Z test.
  let c0 = b >= 97 && b <= 122 ? b - 32 : b;
  if (c0 < 65 || c0 > 90) {
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? n : nl + 1;
    emit(88, 88, false);
    continue;
  }
  i++;
  // Second non-space character.
  while (i < n && buf[i] === 32) i++;
  if (i >= n || buf[i] === 10) {
    if (i < n) i++;
    emit(88, 88, false);
    continue;
  }
  b = buf[i];
  let c1 = b >= 97 && b <= 122 ? b - 32 : b;
  if (c1 < 65 || c1 > 90) {
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? n : nl + 1;
    emit(88, 88, false);
    continue;
  }
  i++;
  // Check digits: third and fourth non-space characters must be digits.
  let tail = -1; // expanded first-4 value once both check digits are read
  let d2 = -1;
  let bad = false;
  while (i < n) {
    b = buf[i];
    if (b === 10) break;
    i++;
    if (b === 32) continue;
    if (b < 48 || b > 57) {
      bad = true;
      break;
    }
    if (d2 < 0) {
      d2 = b - 48;
    } else {
      // ((l0 * 100 + l1) * 10 + d2) * 10 + d3, l = letter value 10..35
      tail = (((c0 - 55) * 100 + (c1 - 55)) * 10 + d2) * 10 + (b - 48);
      break;
    }
  }
  if (bad || tail < 0) {
    if (i < n && buf[i] !== 10) {
      const nl = buf.indexOf(10, i);
      i = nl === -1 ? n : nl + 1;
    } else if (i < n) {
      i++;
    }
    emit(c0, c1, false);
    continue;
  }
  // Body: positions 5..34, digits and letters only. Accumulate the
  // expanded digit string mod 97, reducing only when it grows large.
  let pos = 4;
  let rem = 0;
  bad = false;
  while (i < n) {
    b = buf[i];
    if (b === 10) break;
    i++;
    if (b === 32) continue;
    pos++;
    if (pos > 34) {
      bad = true;
      break;
    }
    const v = VAL[b];
    if (v < 0) {
      bad = true;
      break;
    }
    rem = v < 10 ? rem * 10 + v : rem * 100 + v;
    if (rem > 10000000) rem %= 97;
  }
  if (bad) {
    if (i < n && buf[i] !== 10) {
      const nl = buf.indexOf(10, i);
      i = nl === -1 ? n : nl + 1;
    } else if (i < n) {
      i++;
    }
    emit(c0, c1, false);
    continue;
  }
  if (i < n) i++; // consume LF
  // Append the first four characters (6 expanded digits) at the end:
  // (rem * 10^6 + tail) mod 97, and 10^6 mod 97 = 27.
  const valid = pos >= 15 && (rem * 27 + tail) % 97 === 1;
  emit(c0, c1, valid);
}

writeFileSync(join(outDir, name.replace(/\.in$/, '.out')), out.subarray(0, o));
