const fs = require('fs');
const path = require('path');

const MATRIX_PATH = path.join(__dirname, '../matrix/user_solo.ari-matrix');

if (!fs.existsSync(path.dirname(MATRIX_PATH))) {
  fs.mkdirSync(path.dirname(MATRIX_PATH), { recursive: true });
}

function loadBinary() {
  if (!fs.existsSync(MATRIX_PATH)) return Buffer.alloc(0);
  return fs.readFileSync(MATRIX_PATH);
}

function learnBinary(rules) {
  if (!rules || !rules.length) return;

  const chunks = [];
  for (const { token, value } of rules) {
    const header = Buffer.alloc(1 + 4);
    header.writeUInt8(token.length, 0);
    header.writeUInt32BE(value.length, 1);
    chunks.push(header, token, value);
  }

  fs.appendFileSync(MATRIX_PATH, Buffer.concat(chunks));
}

module.exports = {
  loadBinary,
  learnBinary
};