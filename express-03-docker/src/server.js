const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Use /data and /cache in production (Docker), or local ./data and ./cache on macOS/dev
const DATA_DIR = process.env.DATA_DIR || (isProd ? '/data' : path.join(process.cwd(), 'data'));
const CACHE_DIR = process.env.CACHE_DIR || (isProd ? '/cache' : path.join(process.cwd(), 'cache'));

const NOTES_FILE = path.join(DATA_DIR, 'notes.json');
const HITS_FILE = path.join(CACHE_DIR, 'hits.txt');

let queue = Promise.resolve();
const locked = (fn) => {
  const run = queue.then(fn);
  queue = run.catch(() => {});
  return run;
};

async function readNotes() {
  try {
    return JSON.parse(await fs.readFile(NOTES_FILE, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

async function writeNotes(notes) {
  const tmp = NOTES_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(notes, null, 2));
  await fs.rename(tmp, NOTES_FILE); // atomic on the same filesystem
}

const app = express();
app.use(express.json({ limit: '10kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok', mode: 'dev' }));

app.get('/notes', async (req, res, next) => {
  try {
    res.json(await readNotes());
  } catch (e) {
    next(e);
  }
});

app.post('/notes', async (req, res, next) => {
  const text = req.body?.text;
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'text is required' });
  }
  try {
    const note = await locked(async () => {
      const notes = await readNotes();
      const n = { id: randomUUID(), text: text.trim(), createdAt: new Date().toISOString() };
      notes.push(n);
      await writeNotes(notes);
      return n;
    });
    res.status(201).json(note);
  } catch (e) {
    next(e);
  }
});

app.get('/notes/:id', async (req, res, next) => {
  try {
    const note = (await readNotes()).find((n) => n.id === req.params.id);
    note ? res.json(note) : res.status(404).json({ error: 'not_found' });
  } catch (e) {
    next(e);
  }
});

app.delete('/notes/:id', async (req, res, next) => {
  try {
    const found = await locked(async () => {
      const notes = await readNotes();
      const rest = notes.filter((n) => n.id !== req.params.id);
      if (rest.length === notes.length) return false;
      await writeNotes(rest);
      return true;
    });
    found ? res.status(204).end() : res.status(404).json({ error: 'not_found' });
  } catch (e) {
    next(e);
  }
});

// Scratch counter that lives in CACHE_DIR (for the tmpfs demo)
app.get('/stats', async (req, res, next) => {
  try {
    const hits = await locked(async () => {
      let n = 0;
      try {
        n = parseInt(await fs.readFile(HITS_FILE, 'utf8'), 10) || 0;
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
      }
      n += 1;
      await fs.writeFile(HITS_FILE, String(n));
      return n;
    });
    res.json({ hits, cacheDir: CACHE_DIR });
  } catch (e) {
    next(e);
  }
});

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.status ? 'bad_request' : 'internal_error' });
});

(async () => {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const server = app.listen(PORT, '0.0.0.0', () =>
    console.log(`listening on ${PORT}, data in ${DATA_DIR}`)
  );
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGTERM', shutdown); // docker stop
  process.on('SIGINT', shutdown);  // Ctrl-C
})();

