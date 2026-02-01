#!/usr/bin/env node

const path = require('path');
const handler = require('./handler');

const filePath = process.argv[2];

if (!filePath) {
  console.log('--- Aristid Engine ---');
  console.log('Uso: clique com o botão direito em um arquivo ou use: aristid <arquivo>');
  process.exit(1);
}

const ext = path.extname(filePath).toLowerCase();

if (ext === '.ari') {
  handler.reconstruir(filePath);
} else {
  handler.comprimir(filePath);
}