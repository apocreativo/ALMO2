# AL&MO TASKS – Vercel (Frontend + Serverless + KV)

Este proyecto está listo para desplegar **todo en Vercel**: frontend (HTML/CSS/JS) + API en **Serverless Functions** usando **Vercel KV** como almacenamiento.

## Requisitos
- Cuenta de Vercel
- Un almacén **KV** creado y asociado al proyecto (Vercel Dashboard → Storage → KV)
- Variables de entorno en Vercel:
  - `KV_URL`, `KV_REST_API_URL`, `KV_REST_API_TOKEN` (se crean al conectar el KV)
  - `JWT_SECRET` (cadena larga y aleatoria)
  - (Opcional) `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` para invitaciones por email

## Estructura
```
api/
  _lib/
    auth.js   # helpers de auth (JWT, bcrypt, ensure user)
    db.js     # claves y acceso a KV
    http.js   # utilidades (json, parse body, query)
  login.js
  register.js
  boards/
    index.js
    [boardId].js
  tasks/
    index.js
    [taskId].js
  invite.js
login.html
register.html
dashboard.html
dashboard.js
style.css
package.json
```

## Despliegue
1. Sube esta carpeta a un repositorio en GitHub.
2. En Vercel: **New Project** → selecciona tu repo.
3. **Root Directory**: esta carpeta.
4. **Framework**: `Other` — **Build Command**: vacío — **Output Directory**: vacío.
5. Conecta el **KV** y configura `JWT_SECRET`. (SMTP si quieres invitar por email).
6. **Deploy**.
7. Abre `/login.html` y prueba: registro → login → crear boards/tareas → invitar.

> Nota: este ejemplo usa una lista de "users" mínima (el usuario actual). Puedes ampliar con endpoints de usuarios y UI para listarlos.

## Licencia
MIT
