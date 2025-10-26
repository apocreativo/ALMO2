import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { kv, keyUserByEmail, keyUser } from './db.js';
import { json } from './http.js';

export async function findUserByEmail(email) {
  const uid = await kv.get(keyUserByEmail(email));
  if (!uid) return null;
  return await kv.get(keyUser(uid));
}

export async function createUser({ name, email, password }) {
  const exists = await kv.get(keyUserByEmail(email));
  if (exists) throw new Error('EMAIL_EXISTS');
  const id = `u_${crypto.randomUUID()}`;
  const passHash = await bcrypt.hash(password, 10);
  const user = { id, name, email: email.toLowerCase(), passHash, createdAt: Date.now() };
  await kv.set(keyUser(id), user);
  await kv.set(keyUserByEmail(email), id);
  return user;
}

export function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('MISSING_JWT_SECRET');
  return jwt.sign({ sub: user.id, email: user.email }, secret, { expiresIn: '7d' });
}

export async function requireUser(req, res) {
  try {
    const auth = req.headers['authorization'] || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) throw new Error('NO_TOKEN');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await kv.get(keyUser(payload.sub));
    if (!user) throw new Error('NO_USER');
    return user;
  } catch (e) {
    json(res, { ok: false, error: 'UNAUTHORIZED' }, 401);
    return null;
  }
}
