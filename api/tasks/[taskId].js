import { kv, keyTask, keyBoard, keyBoardTasks } from '../../_lib/db.js';
import { requireUser } from '../../_lib/auth.js';
import { json, readJson, getPathParams } from '../../_lib/http.js';

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const parts = getPathParams(req); // e.g. ['api','tasks','t_xxx']
  const taskId = parts[2];
  if (!taskId) return json(res, { ok:false, error:'MISSING_TASK' }, 400);

  const task = await kv.get(keyTask(taskId));
  if (!task) return json(res, { ok:false, error:'TASK_NOT_FOUND' }, 404);

  const board = await kv.get(keyBoard(task.boardId));
  if (!board || !board.members.includes(user.id)) return json(res, { ok:false, error:'NO_ACCESS' }, 403);

  if (req.method === 'PUT') {
    const { title, userId, dueDate, description, items, boardId } = await readJson(req);
    if (title !== undefined) task.title = title;
    if (userId !== undefined) task.userId = userId;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (description !== undefined) task.description = description;
    if (Array.isArray(items)) task.items = items;

    if (boardId && boardId !== task.boardId) {
      const newBoard = await kv.get(keyBoard(boardId));
      if (!newBoard || !newBoard.members.includes(user.id)) return json(res, { ok:false, error:'NO_ACCESS_NEW_BOARD' }, 403);
      await kv.lrem(keyBoardTasks(task.boardId), 0, task.id);
      await kv.rpush(keyBoardTasks(boardId), task.id);
      task.boardId = boardId;
    }

    await kv.set(keyTask(taskId), task);
    return json(res, { ok:true, task });
  }

  if (req.method === 'DELETE') {
    await kv.del(keyTask(taskId));
    await kv.lrem(keyBoardTasks(task.boardId), 0, taskId);
    return json(res, { ok:true });
  }

  return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);
}
