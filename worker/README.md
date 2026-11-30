# Tracker (Cloudflare Worker + D1)

1. Cloudflare dashboard -> Storage & Databases -> D1 -> Create database `bassliner-visits`. In its Console tab run the two lines of `schema.sql`.
2. Workers & Pages -> Create -> Worker (name it `bassliner-track`) -> Deploy, then Edit code and paste `worker.js`, Deploy.
3. Worker -> Settings -> Bindings -> Add -> D1 database: variable name `DB`, pick `bassliner-visits`.
4. Worker -> Settings -> Variables and Secrets -> add secret `STATS_KEY` with any long random text.
5. Copy the worker URL (https://bassliner-track.YOURNAME.workers.dev) into `trackUrl` at the top of docs/index.html.
6. Read the numbers at https://bassliner-track.YOURNAME.workers.dev/stats?key=YOUR_STATS_KEY
