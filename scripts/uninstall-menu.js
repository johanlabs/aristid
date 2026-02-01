const { exec } = require('child_process');

if (process.platform !== 'win32') {
  process.exit(0);
}

const command = `REG DELETE "HKEY_CLASSES_ROOT\\*\\shell\\Aristid" /f`;

exec(command, (err) => {
  if (err) {
    console.error('Erro ao remover registro:', err);
  } else {
    console.log('Aristid removido do menu de contexto.');
  }
});