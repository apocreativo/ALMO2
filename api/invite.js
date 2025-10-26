import { kv, keyBoard, keyUserBoards, keyUserByEmail } from './_lib/db.js';
import { requireUser } from './_lib/auth.js';
import { json, readJson } from './_lib/http.js';
import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;
  if (req.method !== 'POST') return json(res, { ok:false, error:'METHOD_NOT_ALLOWED' }, 405);

  const { boardId, email } = await readJson(req);
  if (!boardId || !email) return json(res, { ok:false, error:'MISSING_FIELDS' }, 400);

  const board = await kv.get(keyBoard(boardId));
  if (!board) return json(res, { ok:false, error:'BOARD_NOT_FOUND' }, 404);
  if (!board.members.includes(user.id)) return json(res, { ok:false, error:'NO_ACCESS' }, 403);

  const invitedUid = await kv.get(keyUserByEmail(email));
  if (invitedUid && !board.members.includes(invitedUid)) {
    board.members.push(invitedUid);
    await kv.set(keyBoard(boardId), board);
    await kv.sadd(keyUserBoards(invitedUid), boardId);
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    await transporter.sendMail({
      from,
      to: email,
      subject: 'Invitación a AL&MO TASKS',
      text: `Te invitaron al tablero "${board.name}". Crea tu cuenta o inicia sesión y lo verás en tu panel.`,
    });
  }

  return json(res, { ok:true });
}
