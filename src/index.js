// Worker do mapa de calor: serve o site (public/) e a rota /api/map do "Mapear com Claude".
// Secret no Worker (Settings > Variables and Secrets): ANTHROPIC_API_KEY
// Opcional (Text): MODEL, padrao claude-sonnet-5-5

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

async function mapear(req, env) {
  if (req.method !== 'POST') return json({ error: 'use POST' }, 405);
  // So aceita chamadas da propria pagina (mesmo endereco).
  const origin = req.headers.get('Origin') || '';
  let same = false;
  try { same = new URL(origin).host === new URL(req.url).host; } catch {}
  if (!same) return json({ error: 'origem nao permitida' }, 403);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'ANTHROPIC_API_KEY nao configurada no Worker' }, 500);

  let body;
  try { body = await req.json(); } catch { return json({ error: 'JSON invalido' }, 400); }
  const { prompt, image, media_type } = body || {};
  if (typeof prompt !== 'string' || prompt.length > 20000) return json({ error: 'prompt invalido' }, 400);
  if (typeof image !== 'string' || image.length > 7000000) return json({ error: 'imagem invalida ou grande demais' }, 400);
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(media_type)) return json({ error: 'formato de imagem nao suportado' }, 400);

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: env.MODEL || 'claude-sonnet-5-5',
      max_tokens: 4000,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type, data: image } },
          { type: 'text', text: prompt },
        ],
      }],
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: (d && d.error && d.error.message) || ('API respondeu ' + r.status) }, 502);
  const text = (d.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return json({ error: 'resposta sem JSON' }, 502);
  try { return json(JSON.parse(m[0])); } catch { return json({ error: 'JSON da resposta invalido' }, 502); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/map') return mapear(req, env);
    if (url.pathname.startsWith('/api/')) return json({ error: 'rota nao encontrada' }, 404);
    return env.ASSETS.fetch(req);
  },
};
