export function json(res, data, status = 200) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { return {}; }
}

export function getQuery(req) {
  // Robust query extractor
  try {
    const u = new URL(req.url, 'http://localhost');
    const query = {};
    for (const [k,v] of u.searchParams.entries()) query[k] = v;
    return query;
  } catch (_) {
    return {};
  }
}

export function getPathParams(req) {
  // Returns array of path segments (without leading empty segment)
  try {
    const u = new URL(req.url, 'http://localhost');
    return u.pathname.split('/').filter(Boolean);
  } catch (_) {
    return [];
  }
}
