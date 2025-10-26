import { kv } from '@vercel/kv';

export const keyUserByEmail = (email) => `user:email:${email.toLowerCase()}`;
export const keyUser = (uid) => `user:${uid}`;
export const keyUserBoards = (uid) => `u:${uid}:boards`;     // set of board ids
export const keyBoard = (bid) => `board:${bid}`;
export const keyBoardTasks = (bid) => `b:${bid}:tasks`;      // list of task ids
export const keyTask = (tid) => `task:${tid}`;

export { kv };
