// Bitmap font 3x5, kao na automatima. Svaki znak je 15 bitova, red po red (3 kolone x 5 redova).
// btext(b, tekst, x, y, boja, uvećanje, poravnanje): x je levo, sredina ili desno, y je vrh.
// Č Ć Š Ž dobijaju kvačicu iznad slova, Đ se piše kao D.
const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  ' ': '000000000000000', ':': '000010000010000', '.': '000000000000010', '/': '001001010100100', '-': '000000111000000',
  '!': '010010010000010', '>': '100010001010100', '+': '000010111010000', '?': '110001010000010', '·': '000000010000000',
  '%': '101001010100101', ',': '000000000010100',
};
const MARK = { Č: ['C', 'caron'], Ć: ['C', 'acute'], Š: ['S', 'caron'], Ž: ['Z', 'caron'], Đ: ['D', null] };

export const textWidth = (s, scale = 1) => (String(s).length * 4 - 1) * scale;

export function btext(b, s, x, y, col, scale = 1, align = 'left', shadow = null) {
  s = String(s).toUpperCase();
  const w = textWidth(s, scale);
  let cx = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
  y = Math.round(y);
  if (shadow) { drawRun(b, s, cx + scale, y + scale, shadow, scale); }
  drawRun(b, s, cx, y, col, scale);
}

function drawRun(b, s, x, y, col, k) {
  b.fillStyle = col;
  for (const ch of s) {
    const m = MARK[ch], bits = G[m ? m[0] : ch] || G['?'];
    for (let i = 0; i < 15; i++) if (bits[i] === '1') b.fillRect(x + (i % 3) * k, y + Math.floor(i / 3) * k, k, k);
    if (m && m[1] === 'caron') b.fillRect(x + k, y - 2 * k, k, k);
    if (m && m[1] === 'acute') b.fillRect(x + 2 * k, y - 2 * k, k, k);
    x += 4 * k;
  }
}
