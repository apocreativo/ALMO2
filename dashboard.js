async function api(path, opts={}){
  const token = localStorage.getItem('token')||'';
  const headers = {'Content-Type':'application/json'};
  if(token) headers['Authorization'] = 'Bearer '+token;
  const res = await fetch(path,{...opts,headers,body:opts.body?JSON.stringify(opts.body):undefined});
  return res.json();
}

function el(tag, props={}, children=[]){
  const e = document.createElement(tag);
  Object.entries(props).forEach(([k,v])=>{
    if(k==='style'&&typeof v==='object') Object.assign(e.style,v);
    else if(k.startsWith('on')&&typeof v==='function') e.addEventListener(k.slice(2), v);
    else e[k]=v;
  });
  (Array.isArray(children)?children:[children]).forEach(c=>{
    if(c==null) return;
    if(typeof c==='string') e.appendChild(document.createTextNode(c));
    else e.appendChild(c);
  });
  return e;
}

function itemRow(task, item, render){
  const chk = el('input', {type:'checkbox'});
  chk.checked = !!item.completed;
  const span = el('span', {}, item.content);
  if (item.completed) span.style.textDecoration='line-through';

  chk.onchange = async () => {
    item.completed = chk.checked;
    await api('/api/tasks/'+task.id, { method:'PUT', body:{ items: task.items } });
    render();
  };

  const editBtn = el('button', { onclick: async ()=>{
    const nc = prompt('Editar item', item.content);
    if(nc!=null){
      item.content = nc.trim();
      await api('/api/tasks/'+task.id, { method:'PUT', body:{ items: task.items } });
      render();
    }
  }}, 'Editar');

  const delBtn = el('button', { onclick: async ()=>{
    task.items = task.items.filter(it=>it.id!==item.id);
    await api('/api/tasks/'+task.id, { method:'PUT', body:{ items: task.items } });
    render();
  }}, '×');

  return el('li', {}, [chk, span, editBtn, delBtn]);
}

function taskCard(board, task, users, refresh){
  const card = el('div', { className:'card task', style:{'--color': board.color}});
  const title = el('h3', {}, task.title);
  const desc = el('p', {}, task.description || '');
  const due = el('p', {}, task.dueDate ? ('Vence: '+task.dueDate) : '');

  const assign = el('select');
  assign.appendChild(el('option', {value:''}, 'Unassigned'));
  users.forEach(u=> assign.appendChild(el('option', {value:u.id, selected: task.userId===u.id}, u.name)));
  assign.onchange = async ()=>{
    await api('/api/tasks/'+task.id, { method:'PUT', body:{ userId: assign.value } });
    refresh();
  };

  const move = el('select');
  window._boards.forEach(b=> move.appendChild(el('option', {value:b.id, selected: task.boardId===b.id}, b.name)));
  move.onchange = async ()=>{
    await api('/api/tasks/'+task.id, { method:'PUT', body:{ boardId: move.value } });
    refresh();
  };

  const editBtn = el('button', { onclick: async ()=>{
    const nt = prompt('Título', task.title) ?? task.title;
    const nd = prompt('Descripción', task.description||'') ?? task.description;
    const dd = prompt('Fecha (YYYY-MM-DD)', task.dueDate||'') ?? task.dueDate;
    await api('/api/tasks/'+task.id, { method:'PUT', body:{ title: nt, description: nd, dueDate: dd } });
    refresh();
  }}, 'Editar');

  const delBtn = el('button', { onclick: async ()=>{
    if(confirm('¿Eliminar tarea?')){
      await api('/api/tasks/'+task.id, { method:'DELETE' });
      refresh();
    }
  }}, 'Eliminar');

  // Items
  const itemsBox = el('div', {});
  const list = el('ul', { className:'task-items' });
  task.items.forEach(it=> list.appendChild(itemRow(task, it, async()=>{ await load(); })));
  const addInput = el('input', { placeholder:'Nuevo item' });
  const addBtn = el('button', { onclick: async ()=>{
    const txt = addInput.value.trim();
    if(!txt) return;
    task.items.push({ id:'i_'+crypto.randomUUID(), content: txt, completed:false });
    addInput.value='';
    await api('/api/tasks/'+task.id, { method:'PUT', body:{ items: task.items } });
    await load();
  }}, 'Añadir item');
  itemsBox.appendChild(list);
  itemsBox.appendChild(el('div', { className:'row' }, [addInput, addBtn]));

  card.appendChild(title);
  card.appendChild(desc);
  card.appendChild(due);
  card.appendChild(el('div', { className:'row' }, [assign, move, editBtn, delBtn]));
  card.appendChild(itemsBox);
  return card;
}

async function fetchUsers(){
  // Minimal: usamos únicamente el usuario actual como lista (puedes ampliar a endpoint de usuarios)
  const u = JSON.parse(localStorage.getItem('user')||'{}');
  return [u]; // placeholder
}

async function load(){
  const token = localStorage.getItem('token');
  if(!token){ location.href='login.html'; return; }
  const users = await fetchUsers();
  const r = await api('/api/boards');
  if(!r.ok){ alert('Error cargando boards'); return; }
  window._boards = r.boards;
  const cont = document.getElementById('boards');
  cont.innerHTML='';

  for(const b of r.boards){
    const box = el('div', { className:'card board', style:{'--color': b.color}});
    box.appendChild(el('h2', {}, b.name));
    // Invite
    const inviteRow = el('div', { className:'row' });
    const invInput = el('input', { placeholder:'Invitar por email' });
    const invBtn = el('button', { onclick: async ()=>{
      const email = invInput.value.trim();
      if(!email) return;
      const x = await api('/api/invite', { method:'POST', body:{ boardId: b.id, email } });
      if(x.ok) { alert('Invitación enviada'); invInput.value=''; } else { alert('Error invitando'); }
    }}, 'Invitar');
    inviteRow.appendChild(invInput);
    inviteRow.appendChild(invBtn);
    box.appendChild(inviteRow);

    // New task row
    const row = el('div', { className:'row' });
    const tTitle = el('input', { placeholder:'Título de la tarea' });
    const tDesc  = el('input', { placeholder:'Descripción' });
    const tDue   = el('input', { placeholder:'YYYY-MM-DD' });
    const tAdd   = el('button', { onclick: async ()=>{
      const title = tTitle.value.trim(); if(!title) return;
      const desc = tDesc.value.trim();
      const due = tDue.value.trim();
      await api('/api/tasks', { method:'POST', body:{ boardId: b.id, title, description: desc, dueDate: due } });
      tTitle.value=''; tDesc.value=''; tDue.value='';
      await load();
    }}, 'Añadir tarea');
    row.appendChild(tTitle); row.appendChild(tDesc); row.appendChild(tDue); row.appendChild(tAdd);
    box.appendChild(row);

    // tasks
    const tasksRes = await api('/api/tasks?boardId='+encodeURIComponent(b.id));
    if(tasksRes.ok){
      tasksRes.tasks.forEach(t => box.appendChild(taskCard(b, t, users, load)));
    }

    cont.appendChild(box);
  }
}

document.getElementById('addBoard').onclick = async ()=>{
  const name = document.getElementById('boardName').value.trim();
  const color = document.getElementById('boardColor').value.trim() || '#4dabf7';
  if(!name) return;
  const r = await api('/api/boards', { method:'POST', body:{ name, color } });
  if(r.ok){ document.getElementById('boardName').value=''; await load(); } else { alert('Error creando tablero'); }
};

document.getElementById('logout').onclick = ()=>{
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  location.href='login.html';
};

load();
