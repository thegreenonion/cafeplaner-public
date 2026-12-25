import mysql from 'mysql2/promise';
//connection pool zur mysql db im docker container erstellen 10 verbindungen gleichzeitig 
//erlauben durch Pool, da man sich wiederholt mit der db verbindet
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export default pool;