export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ok:false});
  if (!String(req.headers['content-type']).startsWith('application/json')) return res.status(415).json({ok:false});
  const endpoint = process.env.APPS_SCRIPT_URL;
  const secret = process.env.PORTAL_SECRET;
  if (!secret || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint || ''))
    return res.status(503).json({ok:false,error:'Настройте подключение к таблице.'});
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body || JSON.stringify(body).length > (body.action === 'save_photo' ? 324000 : 24000)) return res.status(400).json({ok:false});
    const upstream = await fetch(endpoint, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:body.action, data:body.data, token:body.token, secret}),
      signal:AbortSignal.timeout(25000)
    });
    if (!upstream.ok) throw Error();
    const reply = await upstream.json();
    return res.status(reply.ok ? 200 : 400).json(reply);
  } catch { return res.status(502).json({ok:false,error:'Нет подтверждения от таблицы.'}); }
}
