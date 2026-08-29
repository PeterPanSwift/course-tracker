const DEFAULT_STATE = { v: 2, savedAt: '', courses: [] };
const MAX_BODY_BYTES = 512 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function readRow(db) {
  return db.prepare('SELECT data, version FROM app_state WHERE id = 1').first();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== '/api/state') {
      return new Response('Not found', { status: 404 });
    }

    if (request.method === 'GET') {
      const row = await readRow(env.DB);
      if (!row) return json({ state: DEFAULT_STATE, version: 0 });
      return json({ state: JSON.parse(row.data), version: row.version });
    }

    if (request.method === 'PUT') {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return json({ error: 'too_large' }, 413);
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return json({ error: 'bad_json' }, 400);
      }
      if (!body || typeof body !== 'object' || !body.state || !Array.isArray(body.state.courses) ||
          !Number.isInteger(body.baseVersion) || body.baseVersion < 0) {
        return json({ error: 'bad_request' }, 400);
      }

      const data = JSON.stringify(body.state);
      const now = new Date().toISOString();

      if (body.baseVersion === 0) {
        // first write: create the row if it does not exist yet
        const ins = await env.DB
          .prepare('INSERT INTO app_state (id, data, version, updated_at) VALUES (1, ?, 1, ?) ON CONFLICT(id) DO NOTHING')
          .bind(data, now)
          .run();
        if (ins.meta.changes === 1) return json({ version: 1 });
      }

      const upd = await env.DB
        .prepare('UPDATE app_state SET data = ?, version = version + 1, updated_at = ? WHERE id = 1 AND version = ?')
        .bind(data, now, body.baseVersion)
        .run();
      if (upd.meta.changes === 1) return json({ version: body.baseVersion + 1 });

      // someone else saved in between: hand back the current truth
      const row = await readRow(env.DB);
      return json(
        { error: 'conflict', state: row ? JSON.parse(row.data) : DEFAULT_STATE, version: row ? row.version : 0 },
        409,
      );
    }

    return json({ error: 'method_not_allowed' }, 405);
  },
};
