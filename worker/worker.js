// Cloudflare Worker: BASSLINER303 visit tracker (stores one row per visit in a D1 database).
// The page POSTs { id, t: 'start' | 'ping' } as text (no preflight needed). The country comes from Cloudflare itself.
// GET /stats?key=YOUR_STATS_KEY returns the numbers as JSON.
// Other apps (BEATLINER1000) send { id, t, app } and read GET /export?app=NAME; GET /caps says this version is live.
// GET /export returns the visit list as CSV for docs/stats.html (id,start,secs,country,region,city,lat,lon). It holds nothing identifying:
// no cookie, no address; city / region / rounded coordinates are the approximate ones Cloudflare resolves at its edge.
// The extra columns are added to the table automatically the first time this version runs, so no SQL is needed.

let colsReady = false;
async function ensureCols(env) {
  if (colsReady) return;
  for (const c of ['region TEXT', 'city TEXT', 'lat REAL', 'lon REAL', 'app TEXT'])
    try { await env.DB.prepare('ALTER TABLE visits ADD COLUMN ' + c).run(); } catch (e) { /* already there */ }
  colsReady = true;
}
const clean = v => String(v || '').replace(/["',\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const round2 = v => { const x = Number(v); return isFinite(x) && v !== '' && v != null ? Math.round(x * 100) / 100 : null; };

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
      if (b.t === 'start') {
        await ensureCols(env);
        const cf = request.cf || {};
        const app = /^[\w-]{1,24}$/.test(String(b.app || '')) ? String(b.app) : '';      // '' = BASSLINER303 itself
        await env.DB.prepare('INSERT OR IGNORE INTO visits (id, start, last, country, region, city, lat, lon, app) VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
          .bind(id, now, country, clean(cf.region), clean(cf.city), round2(cf.latitude), round2(cf.longitude), app).run();
      }
      else if (b.t === 'ping')
        await env.DB.prepare('UPDATE visits SET last = ?2 WHERE id = ?1').bind(id, now).run();
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === 'GET' && url.pathname === '/caps')                  // lets other apps check this version is live before they send
      return Response.json({ apps: true }, { headers: { ...cors, 'Cache-Control': 'no-store' } });

    if (request.method === 'GET' && url.pathname === '/export') {
      await ensureCols(env);
      const app = /^[\w-]{1,24}$/.test(url.searchParams.get('app') || '') ? url.searchParams.get('app') : '';   // ?app=beatliner1000; none = BASSLINER303
      const rows = (await env.DB.prepare("SELECT id, start, last, country, region, city, lat, lon FROM visits WHERE COALESCE(app,'') = ?1 ORDER BY start DESC LIMIT 5000").bind(app).all()).results.reverse();
      const out = rows.map(r => [r.id, new Date(r.start).toISOString(), Math.max(0, Math.round((r.last - r.start) / 1000)), r.country || '', r.region || '', r.city || '',
        r.lat == null ? '' : r.lat, r.lon == null ? '' : r.lon].join(','));
      return new Response('id,start,secs,country,region,city,lat,lon\n' + out.join('\n') + (out.length ? '\n' : ''),
        { headers: { ...cors, 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store' } });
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
