import { kv, keyBoard, keyBoardTasks, keyTask } from '../../_lib/db.js';
import { requireUser } from '../../_lib/auth.js';
import { json, readJson, getQuery } from '../../_lib/http.js';

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const query = getQuery(req);
    const boardId = query.boardId;
    if (!boardId) return json(res, { ok:false, error:'MISSING_BOARD' }, 400);
    const board = await kv.get(keyBoard(boardId));
    if (!board || !board.members.includes(user.id)) return json(res, { ok:false, error:'NO_ACCESS' }, 403);
    const ids = await kv.lrange(keyBoardTasks(boardId), 0, -1) || [];
    const tasks = await Promise.all(ids.map(id => kv.get(keyTask(id))));
    return json(res, { ok:true, tasks: tasks.filter(Boolean) });
  }

  if (req.method === 'POST') {
    const { boardId, title, userId, dueDate, description } = await readJson(req);
    if (!boardId || !title) return json(res, { ok:false, error:'MISSING_FIELDS' }, 400);
    const board = await kv.get(keyBoard(boardId));
    if (!board || !board.members.includes(user.id)) return json(res, { ok:false, error:'NO_ACCESS' }, 403);

    const id = `t_${crypto.randomUUID()}`;
    const task = { id, boardId, title, userId: userId || '', dueDate: dueDate || '', description: description || '', items: [], createdAt: Date.now() };
    await kv.set(keyTask(id), task);
    await kv.rpush(keyBoardTasks(boardId), id);
    return json(res, { ok:true, task });
  }

  return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);
}
