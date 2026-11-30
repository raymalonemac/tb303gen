// Cloudflare Worker: BASSLINER303 visit tracker (stores one row per visit in a D1 database).
// The page POSTs { id, t: 'start' | 'ping' } as text (no preflight needed). The country comes from Cloudflare itself.
// GET /stats?key=YOUR_STATS_KEY returns the numbers as JSON.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = { 'Access-Control-Allow-Origin': '*' };

    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST, GET', 'Access-Control-Allow-Headers': '*' } });

    if (request.method === 'POST') {
      let b = {};
      try { b = JSON.parse(await request.text()); } catch (e) { return new Response('bad request', { status: 400, headers: cors }); }
      const id = String(b.id || '').slice(0, 64);
      if (!/^[\w-]{8,64}$/.test(id)) return new Response('bad id', { status: 400, headers: cors });
      const now = Date.now(), country = (request.cf && request.cf.country) || '';
      if (b.t === 'start')
        await env.DB.prepare('INSERT OR IGNORE INTO visits (id, start, last, country) VALUES (?1, ?2, ?2, ?3)').bind(id, now, country).run();
      else if (b.t === 'ping')
        await env.DB.prepare('UPDATE visits SET last = ?2 WHERE id = ?1').bind(id, now).run();
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === 'GET' && url.pathname === '/stats') {
      if (!env.STATS_KEY || url.searchParams.get('key') !== env.STATS_KEY) return new Response('forbidden', { status: 403 });
      const day = 86400000, now = Date.now();
      const one = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first());
      const total = await one('SELECT COUNT(*) n, ROUND(AVG((last-start)/60000.0),1) avg_min FROM visits');
      const d1 = await one('SELECT COUNT(*) n FROM visits WHERE start > ?1', now - day);
      const d7 = await one('SELECT COUNT(*) n FROM visits WHERE start > ?1', now - 7 * day);
      const byCountry = (await env.DB.prepare("SELECT COALESCE(NULLIF(country,''),'??') c, COUNT(*) n FROM visits GROUP BY c ORDER BY n DESC LIMIT 30").all()).results;
      const perDay = (await env.DB.prepare("SELECT date(start/1000,'unixepoch') d, COUNT(*) n FROM visits GROUP BY d ORDER BY d DESC LIMIT 30").all()).results;
      return Response.json({ visits: total.n, avg_minutes: total.avg_min, last_24h: d1.n, last_7d: d7.n, countries: byCountry, per_day: perDay });
    }
    return new Response('BASSLINER303 tracker', { status: 200 });
  }
};
