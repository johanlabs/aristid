const fs = require('fs');
const path = require('path');
const matrixManager = require('./matrix_manager');

let aristidCore;
try {
  aristidCore = require('../index.linux-x64-gnu.node');
} catch (e) {
  console.warn('[AVISO] Motor Rust não carregado.');
  aristidCore = null;
}

function serializeRulesBinary(rules) {
  if (!rules || !rules.length) return Buffer.alloc(0);
  const chunks = [];
  for (const { token, value } of rules) {
    const header = Buffer.alloc(1 + 4);
    header.writeUInt8(token.length, 0);
    header.writeUInt32BE(value.length, 1);
    chunks.push(header, token, value);
  }
  return Buffer.concat(chunks);
}

function comprimir(filePath) {
  const originalData = fs.readFileSync(filePath);

  let result;
  let localRulesBin = Buffer.alloc(0);

  if (aristidCore) {
    const matrixBuffer = matrixManager.loadBinary();
    result = aristidCore.encodeGrammar(originalData, matrixBuffer);
    localRulesBin = serializeRulesBinary(result.rules);
    matrixManager.learnBinary(result.rules);
  } else {
    result = { seed: originalData, rules: [] };
  }

  const payload = {
    seed: result.seed.toString('base64'),
    rules: localRulesBin.toString('base64')
  };

  fs.writeFileSync(filePath + '.ari', JSON.stringify(payload));
}

function reconstruir(filePath) {
  const ariData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  const globalMatrix = matrixManager.loadBinary();
  const localRules = ariData.rules ? Buffer.from(ariData.rules, 'base64') : Buffer.alloc(0);
  const fullMatrix = Buffer.concat([globalMatrix, localRules]);

  const seedBuffer = Buffer.from(ariData.seed, 'base64');

  const finalOutput = aristidCore
    ? aristidCore.decodeGrammar(seedBuffer, fullMatrix)
    : Buffer.from('Erro motor');

  const outputName = filePath.endsWith('.txt.ari')
    ? filePath.replace('.txt.ari', '_florescido.txt')
    : filePath.replace('.ari', '_florescido.txt');

  fs.writeFileSync(outputName, finalOutput);
}

module.exports = { comprimir, reconstruir };