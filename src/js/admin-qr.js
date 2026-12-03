/* ============================================================
   Ny Mart POS — small QR encoder for staff attendance badges
   QR version 3-M, byte mode, fixed mask 0. No dependencies.
   ============================================================ */
(function () {
  'use strict';

  const P = window.POS;
  const VERSION = 3;
  const SIZE = 17 + VERSION * 4;
  const DATA_CODEWORDS = 44;
  const ECC_CODEWORDS = 26;
  const ALIGNMENT = 22;
  const EC_LEVEL_M = 0;
  const MASK = 0;

  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let current = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = current;
    LOG[current] = i;
    current <<= 1;
    if (current & 0x100) current ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function multiply(a, b) {
    if (!a || !b) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function generator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= multiply(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function errorCodewords(data, degree) {
    const gen = generator(degree);
    const message = data.concat(new Array(degree).fill(0));
    for (let i = 0; i < data.length; i++) {
      const factor = message[i];
      if (!factor) continue;
      for (let j = 0; j < gen.length; j++) message[i + j] ^= multiply(gen[j], factor);
    }
    return message.slice(data.length);
  }

  function encodeData(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const capacity = DATA_CODEWORDS * 8;
    const bits = [];
    const push = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    };

    push(0b0100, 4);
    push(bytes.length, 8);
    bytes.forEach((byte) => push(byte, 8));
    for (let i = 0; i < 4 && bits.length < capacity; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let value = 0;
      for (let j = 0; j < 8; j++) value = (value << 1) | bits[i + j];
      codewords.push(value);
    }
    const pads = [0xec, 0x11];
    let padIndex = 0;
    while (codewords.length < DATA_CODEWORDS) codewords.push(pads[padIndex++ % 2]);
    return codewords;
  }

  function bitLength(value) {
    let length = 0;
    while (value) {
      length += 1;
      value >>>= 1;
    }
    return length;
  }

  function formatBits(data) {
    let remainder = data << 10;
    while (bitLength(remainder) - bitLength(0x537) >= 0) {
      remainder ^= 0x537 << (bitLength(remainder) - bitLength(0x537));
    }
    return ((data << 10) | remainder) ^ 0x5412;
  }

  function maskBit(row, col) {
    /* Fixed mask pattern 0: (row + column) mod 2 === 0. */
    return (row + col) % 2 === 0 ? 1 : 0;
  }

  function buildMatrix(text) {
    const value = String(text == null ? '' : text).trim();
    if (!value) throw new Error('QR text is empty.');
    if (new TextEncoder().encode(value).length > 42) throw new Error('QR text is too long.');

    const data = encodeData(value);
    const codewords = data.concat(errorCodewords(data, ECC_CODEWORDS));
    const modules = Array.from({ length: SIZE }, () => new Array(SIZE).fill(false));
    const reserved = Array.from({ length: SIZE }, () => new Array(SIZE).fill(false));

    const set = (row, col, dark) => {
      if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return;
      modules[row][col] = !!dark;
      reserved[row][col] = true;
    };

    const finder = (row, col) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const dark =
            (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
            (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4);
          set(row + r, col + c, dark);
        }
      }
    };

    finder(0, 0);
    finder(0, SIZE - 7);
    finder(SIZE - 7, 0);

    for (let i = 8; i < SIZE - 8; i++) {
      if (!reserved[6][i]) set(6, i, i % 2 === 0);
      if (!reserved[i][6]) set(i, 6, i % 2 === 0);
    }

    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        set(ALIGNMENT + r, ALIGNMENT + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
      }
    }

    /* Reserve the format-information modules and dark module. */
    for (let i = 0; i < 15; i++) {
      const verticalRow = i < 6 ? i : i < 8 ? i + 1 : SIZE - 15 + i;
      reserved[verticalRow][8] = true;
      const horizontalCol = i < 8 ? SIZE - i - 1 : i < 9 ? 7 : 15 - i - 1;
      reserved[8][horizontalCol] = true;
    }
    reserved[SIZE - 8][8] = true;
    modules[SIZE - 8][8] = true;

    let bitIndex = 0;
    let upward = true;
    for (let right = SIZE - 1; right >= 1; right -= 2) {
      if (right === 6) right -= 1;
      for (let step = 0; step < SIZE; step++) {
        const row = upward ? SIZE - 1 - step : step;
        for (let offset = 0; offset < 2; offset++) {
          const col = right - offset;
          if (reserved[row][col]) continue;
          const raw =
            bitIndex < codewords.length * 8
              ? ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1
              : false;
          modules[row][col] = raw !== (maskBit(row, col) === 1);
          bitIndex += 1;
        }
      }
      upward = !upward;
    }

    const bits = formatBits((EC_LEVEL_M << 3) | MASK);
    for (let i = 0; i < 15; i++) {
      const dark = ((bits >> i) & 1) === 1;
      const verticalRow = i < 6 ? i : i < 8 ? i + 1 : SIZE - 15 + i;
      const horizontalCol = i < 8 ? SIZE - i - 1 : i < 9 ? 7 : 15 - i - 1;
      modules[verticalRow][8] = dark;
      modules[8][horizontalCol] = dark;
    }
    modules[SIZE - 8][8] = true;

    return modules;
  }

  function svg(text, options) {
    const opts = options || {};
    const quiet = opts.quiet == null ? 4 : opts.quiet;
    const modules = buildMatrix(text);
    const total = SIZE + quiet * 2;
    let path = '';
    modules.forEach((row, y) => {
      row.forEach((dark, x) => {
        if (dark) path += 'M' + (x + quiet) + ' ' + (y + quiet) + 'h1v1h-1z';
      });
    });
    return (
      '<svg class="qr-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      total +
      ' ' +
      total +
      '" role="img" aria-label="QR code for staff badge ' +
      P.esc(text) +
      '" shape-rendering="crispEdges"><rect width="' +
      total +
      '" height="' +
      total +
      '" fill="#ffffff"/><path d="' +
      path +
      '" fill="#000000"/></svg>'
    );
  }

  P.qr = {
    matrix: buildMatrix,
    svg,
  };
})();
