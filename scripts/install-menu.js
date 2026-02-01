const { exec } = require('child_process');
const path = require('path');

if (process.platform !== 'win32') {
  console.log('A instalação automática do menu de contexto é suportada apenas em Windows no momento.');
  process.exit(0);
}

const nodePath = process.execPath;
const scriptPath = path.join(__dirname, '../src/cli.js');
const command = `REG ADD "HKEY_CLASSES_ROOT\\*\\shell\\Aristid\\command" /t REG_SZ /v "" /d "\\"${nodePath}\\" \\"${scriptPath}\\" \\"%1\\"" /f`;

console.log('Registrando Aristid no menu de contexto...');

exec(command, (err) => {
  if (err) {
    console.error('Erro ao registrar:', err);
  } else {
    console.log('--- Aristid Instalado ---');
    console.log('Agora você pode clicar com o botão direito em qualquer arquivo para ver o Aristid em ação.');
  }
});