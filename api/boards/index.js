import { kv, keyBoard, keyUserBoards } from '../../_lib/db.js';
import { requireUser } from '../../_lib/auth.js';
import { json, readJson, getQuery } from '../../_lib/http.js';

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const ids = await kv.smembers(keyUserBoards(user.id)) || [];
    const boards = await Promise.all(ids.map(id => kv.get(keyBoard(id))));
    return json(res, { ok:true, boards: boards.filter(Boolean) });
  }

  if (req.method === 'POST') {
    const body = await readJson(req);
    const name = body?.name;
    const color = body?.color || '#4dabf7';
    if (!name) return json(res, { ok:false, error:'MISSING_NAME' }, 400);
    const id = `b_${crypto.randomUUID()}`;
    const board = { id, name, color, members:[user.id], createdBy:user.id, createdAt:Date.now() };
    await kv.set(keyBoard(id), board);
    await kv.sadd(keyUserBoards(user.id), id);
    return json(res, { ok:true, board });
  }

  return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);
}
