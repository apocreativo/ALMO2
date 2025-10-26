import { kv, keyBoard, keyUserBoards, keyBoardTasks, keyTask } from '../../_lib/db.js';
import { requireUser } from '../../_lib/auth.js';
import { json, readJson, getPathParams } from '../../_lib/http.js';

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const parts = getPathParams(req); // e.g. ['api','boards','b_xxx']
  const boardId = parts[2];
  if (!boardId) return json(res, { ok:false, error:'MISSING_BOARD' }, 400);

  const board = await kv.get(keyBoard(boardId));
  if (!board) return json(res, { ok:false, error:'BOARD_NOT_FOUND' }, 404);
  if (!board.members.includes(user.id)) return json(res, { ok:false, error:'NO_ACCESS' }, 403);

  if (req.method === 'PUT') {
    const { name, color } = await readJson(req);
    if (name) board.name = name;
    if (color) board.color = color;
    await kv.set(keyBoard(boardId), board);
    return json(res, { ok:true, board });
  }

  if (req.method === 'DELETE') {
    const taskIds = await kv.lrange(keyBoardTasks(boardId), 0, -1) || [];
    for (const tid of taskIds) await kv.del(keyTask(tid));
    await kv.del(keyBoardTasks(boardId));
    await kv.del(keyBoard(boardId));
    for (const uid of board.members) await kv.srem(keyUserBoards(uid), boardId);
    return json(res, { ok:true });
  }

  return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);
}
