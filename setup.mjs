import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const template = readFileSync('.env.example', 'utf8');
const env = template.replace(/^(DB_PASSWORD|MYSQL_ROOT_PASSWORD|PASSWORD_PEPPER|JWT_SECRET|CRON_SECRET)=$/gm,
  key => key + randomBytes(32).toString('hex'));
writeFileSync('.env', env, { flag: 'wx', mode: 0o600 });
console.log('.env erstellt. Sicher aufbewahren!');
