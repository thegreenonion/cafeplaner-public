import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
const [name, email] = process.argv.slice(2);
if (!name || name.length > 50 || !email?.includes('@') || !process.env.PASSWORD_PEPPER)
  throw new Error('Name, E-Mail und PASSWORD_PEPPER erforderlich');
const db = await mysql.createConnection({host:'mysql',user:'cafe',database:'cafe',password:process.env.DB_PASSWORD});
try {
  const [rows] = await db.query('SELECT id FROM user WHERE admin=1 OR name=? LIMIT 1',[name]);
  if (rows.length) throw new Error('Admin oder Benutzername existiert bereits');
  const password = randomBytes(18).toString('base64url');
  const hash = await bcrypt.hash(password + process.env.PASSWORD_PEPPER, 12);
  await db.execute("INSERT INTO user (name,email,password,firstname,lastname,admin) VALUES (?,?,?,?,?,1)",
    [name,email,hash,name,'']);
  console.log('Startpasswort (bitte sofort ändern):',password);
} finally { await db.end(); }
