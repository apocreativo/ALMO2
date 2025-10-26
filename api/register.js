import { createUser, signToken } from '../_lib/auth.js';
import { json, readJson } from '../_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);
  try {
    const { name, email, password } = await readJson(req);
    if (!name || !email || !password) return json(res, { ok:false, error:'MISSING_FIELDS' }, 400);
    const user = await createUser({ name, email, password });
    const token = signToken(user);
    return json(res, { ok:true, user: { id:user.id, name:user.name, email:user.email }, token });
  } catch (e) {
    if (e.message === 'EMAIL_EXISTS') return json(res, { ok:false, error:'EMAIL_EXISTS' }, 409);
    if (e.message === 'MISSING_JWT_SECRET') return json(res, { ok:false, error:'MISSING_JWT_SECRET' }, 500);
    return json(res, { ok:false, error:'REGISTER_FAILED' }, 500);
  }
}
