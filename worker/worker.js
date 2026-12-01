// Worker do Mapear com Claude (mapa de calor de toques)
// Variaveis em Settings > Variables and Secrets:
//   ANTHROPIC_API_KEY  (Secret)  chave da API da Anthropic
//   ALLOWED_ORIGIN     (Text)    endereco do site, ex.: https://mapa-de-calor.pages.dev
//                                aceita tambem os subenderecos de deploy (abc123.mapa-de-calor.pages.dev)
//                                varios enderecos: separe por virgula
//   MODEL              (Text, opcional) padrao: claude-sonnet-5-5

const norm = (s) => String(s || '').trim().toLowerCase().replace(/\/+$/, '');

function originOk(origin, list) {
  const o = norm(origin);
  if (!o) return false;
  let host;
  try { host = new URL(o).host; } catch { return false; }
  return list.some((a) => {
    const n = norm(a);
    if (!n) return false;
    if (n === o) return true;
    try {
      const ah = new URL(n.includes('://') ? n : 'https://' + n).host;
      return host === ah || host.endsWith('.' + ah);
    } catch { return false; }
  });
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const list = String(env.ALLOWED_ORIGIN || '').split(',');
    const ok = originOk(origin, list);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };
    const json = (body, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
      });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!norm(env.ALLOWED_ORIGIN)) return json({ error: 'ALLOWED_ORIGIN vazio no Worker. Use: ' + (origin || 'o endereco do site') }, 403);
    if (!ok) return json({ error: 'origem nao permitida: ' + (origin || 'sem origem') + ' (ALLOWED_ORIGIN = ' + env.ALLOWED_ORIGIN + ')' }, 403);
    if (req.method !== 'POST') return json({ error: 'use POST' }, 405);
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
  },
};
