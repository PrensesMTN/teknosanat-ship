import crypto from 'node:crypto';
import readline from 'node:readline';

function makeSaltedHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
  return `v2:${salt}:${digest}`;
}

function promptPassword() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('Yönetici şifresini girin (en az 8 karakter): ', (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const argPw = process.argv[2];
  const password = argPw !== undefined ? argPw : await promptPassword();

  if (!password || password.length < 8) {
    console.error('Hata: Şifre en az 8 karakter olmalıdır.');
    process.exit(1);
  }

  const hash = makeSaltedHash(password);
  console.log('\nTuzlanmış SHA-256 Şifre Özeti (VITE_ADMIN_PASSWORD_HASH veya site-config.json için):');
  console.log(hash);
  console.log('');
}

main();
