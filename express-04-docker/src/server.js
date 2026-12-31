const express = require('express');
const { Pool } = require('pg');
const { createClient } = require('redis');
const dns = require('node:dns').promises;
const os = require('node:os');

const PORT = process.env.PORT || 3000;

const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 2000 });
pool.on('error', (e) => console.error('pg pool error:', e.message));

const redis = createClient({ url: process.env.REDIS_URL });
redis.on('error', (e) => console.error('redis error:', e.message));
redis.connect().catch((e) => console.error('redis connect:', e.message));

const app = express();

app.get('/', (req, res) =>
  res.json({ message: 'Hello from express-04-docker', hostname: os.hostname() })
);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/ready', async (req, res) => {
  const out = { postgres: 'down', redis: 'down' };
  try { await pool.query('SELECT 1'); out.postgres = 'ok'; } catch (e) { out.postgresError = e.message; }
  try { await redis.ping(); out.redis = 'ok'; } catch (e) { out.redisError = e.message; }
  res.status(out.postgres === 'ok' && out.redis === 'ok' ? 200 : 503).json(out);
});

app.get('/visits', async (req, res) => {
  try {
    await pool.query('CREATE TABLE IF NOT EXISTS visits (id serial PRIMARY KEY, at timestamptz DEFAULT now())');
    await pool.query('INSERT INTO visits DEFAULT VALUES');
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM visits');
    const redisCounter = await redis.incr('visits');
    res.json({ postgresRows: rows[0].n, redisCounter });
  } catch (e) {
    res.status(503).json({ error: e.message });
  }
});

app.get('/net', async (req, res) => {
  const hosts = [new URL(process.env.DATABASE_URL).hostname, new URL(process.env.REDIS_URL).hostname];
  const result = {};
  for (const h of hosts) {
    try { result[h] = (await dns.lookup(h, { all: true })).map((r) => r.address); }
    catch (e) { result[h] = e.code; }
  }
  res.json({ hostname: os.hostname(), resolved: result, interfaces: Object.keys(os.networkInterfaces()) });
});

const server = app.listen(PORT, '0.0.0.0', () => console.log(`listening on ${PORT}`));
const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);   // docker stop
process.on('SIGINT', shutdown);    // Ctrl-C