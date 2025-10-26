import bcrypt from 'bcryptjs';
import { findUserByEmail, signToken } from '../_lib/auth.js';
import { json, readJson } from '../_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);
  const { email, password } = await readJson(req);
  if (!email || !password) return json(res, { ok:false, error:'MISSING_FIELDS' }, 400);
  const user = await findUserByEmail(email);
  if (!user) return json(res, { ok:false, error:'BAD_CREDENTIALS' }, 401);
  const ok = await bcrypt.compare(password, user.passHash);
  if (!ok) return json(res, { ok:false, error:'BAD_CREDENTIALS' }, 401);
  try {
    const token = signToken(user);
    return json(res, { ok:true, user: { id:user.id, name:user.name, email:user.email }, token });
  } catch (e) {
    return json(res, { ok:false, error:'MISSING_JWT_SECRET' }, 500);
  }
}
