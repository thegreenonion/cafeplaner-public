import bcrypt from "bcrypt";

const PEPPER = process.env.PASSWORD_PEPPER;
const SALT_ROUNDS = 12;

function getPepper(): string {
  if (!PEPPER) {
    throw new Error("PASSWORD_PEPPER muss in .env gesetzt sein!");
  }
  return PEPPER;
}

export async function hashPassword(password: string): Promise<string> {
  const pepperedPassword = password + getPepper();
  return bcrypt.hash(pepperedPassword, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const pepperedPassword = password + getPepper();
  return bcrypt.compare(pepperedPassword, storedHash);
}
