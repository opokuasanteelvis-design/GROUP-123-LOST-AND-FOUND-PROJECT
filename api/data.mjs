import { neon } from '@neondatabase/serverless';
import { metric } from '@vercel/functions';

let schemaReady = false;

function getDbUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function getSql() {
  const url = getDbUrl();
  if (!url) return null;
  return neon(url);
}

async function ensureSchema(sql) {
  if (schemaReady) return;
  await sql`
    CREATE TABLE IF NOT EXISTS qf_users (
      email TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      pw TEXT NOT NULL,
      avatar TEXT,
      verified BOOLEAN NOT NULL DEFAULT TRUE,
      student_verified BOOLEAN NOT NULL DEFAULT FALSE,
      student_id TEXT DEFAULT '',
      student_id_card TEXT,
      department TEXT DEFAULT '',
      hall TEXT DEFAULT '',
      sms_alerts BOOLEAN NOT NULL DEFAULT TRUE,
      created_at BIGINT NOT NULL
    )
  `;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT ''`;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS student_verified BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS student_id TEXT DEFAULT ''`;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS student_id_card TEXT`;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS department TEXT DEFAULT ''`;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS hall TEXT DEFAULT ''`;
  await sql`ALTER TABLE qf_users ADD COLUMN IF NOT EXISTS sms_alerts BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`
    CREATE TABLE IF NOT EXISTS qf_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      category TEXT NOT NULL,
      building TEXT NOT NULL,
      location TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      question TEXT DEFAULT '',
      details TEXT DEFAULT '',
      photo TEXT,
      reporter TEXT NOT NULL,
      reporter_name TEXT DEFAULT '',
      date_seen TEXT DEFAULT '',
      time_of_day TEXT DEFAULT ''
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS qf_claims (
      id TEXT PRIMARY KEY,
      item_id TEXT NOT NULL,
      email TEXT NOT NULL,
      claimant_name TEXT DEFAULT '',
      type TEXT NOT NULL,
      answer TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      created_at BIGINT NOT NULL
    )
  `;
  schemaReady = true;
}

function mapItem(r) {
  return {
    id: r.id,
    title: r.title,
    status: r.status,
    category: r.category,
    building: r.building,
    location: r.location,
    createdAt: Number(r.created_at),
    question: r.question || '',
    details: r.details || '',
    photo: r.photo || null,
    reporter: r.reporter,
    reporterName: r.reporter_name || '',
    dateSeen: r.date_seen || '',
    timeOfDay: r.time_of_day || ''
  };
}

function mapUser(u) {
  return {
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    pw: u.pw,
    avatar: u.avatar || null,
    verified: Boolean(u.verified),
    studentVerified: Boolean(u.student_verified),
    studentId: u.student_id || '',
    studentIdCard: u.student_id_card || null,
    department: u.department || '',
    hall: u.hall || '',
    smsAlerts: u.sms_alerts !== false,
    createdAt: Number(u.created_at)
  };
}

function mapClaim(c) {
  return {
    id: c.id,
    itemId: c.item_id,
    email: c.email,
    claimantName: c.claimant_name || '',
    type: c.type,
    answer: c.answer,
    status: c.status,
    createdAt: Number(c.created_at)
  };
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  const startedAt = performance.now();
  let outcome = 'success';
  try {
    const sql = getSql();
    if (!sql) {
      outcome = 'unconfigured';
      return Response.json({ ok: false, connected: false }, { headers: { 'Cache-Control': 'no-store' } });
    }
    await ensureSchema(sql);
    const [items, users, claims] = await Promise.all([
      sql`SELECT * FROM qf_items ORDER BY created_at DESC`,
      sql`SELECT * FROM qf_users ORDER BY created_at ASC`,
      sql`SELECT * FROM qf_claims ORDER BY created_at DESC`
    ]);
    return Response.json(
      {
        ok: true,
        connected: true,
        items: items.map(mapItem),
        users: users.map(mapUser),
        claims: claims.map(mapClaim)
      },
      { headers: { ...CORS_HEADERS, 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    outcome = 'error';
    console.error('[api/data GET] Database query failed:', error);
    return Response.json({ ok: false, error: 'Database query failed.' }, { status: 500 });
  } finally {
    metric('db.request', 1, { outcome, op: 'read_all' });
    metric('db.duration_ms', performance.now() - startedAt, { outcome, op: 'read_all' });
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = 'success';
  let op = 'unknown';

  try {
    const sql = getSql();
    if (!sql) {
      outcome = 'unconfigured';
      return Response.json({ ok: false, connected: false }, { status: 503 });
    }
    await ensureSchema(sql);

    const body = await request.json();
    op = String(body.op || 'unknown');

    if (op === 'upsert_user') {
      const u = body.user || {};
      const email = String(u.email || '').trim().toLowerCase();
      if (!email || !u.name || !u.pw) {
        outcome = 'bad_request';
        return Response.json({ ok: false, error: 'Missing user fields.' }, { status: 400 });
      }
      await sql`
        INSERT INTO qf_users (email, name, phone, pw, avatar, verified, student_verified, student_id, student_id_card, department, hall, sms_alerts, created_at)
        VALUES (
          ${email}, ${String(u.name)}, ${String(u.phone || '')}, ${String(u.pw)}, ${u.avatar || null},
          ${Boolean(u.verified !== false)}, ${Boolean(u.studentVerified)},
          ${String(u.studentId || '')}, ${u.studentIdCard || null}, ${String(u.department || '')}, ${String(u.hall || '')},
          ${Boolean(u.smsAlerts !== false)},
          ${Number(u.createdAt || Date.now())}
        )
        ON CONFLICT (email) DO UPDATE SET
          name = EXCLUDED.name,
          phone = CASE WHEN EXCLUDED.phone <> '' THEN EXCLUDED.phone ELSE qf_users.phone END,
          avatar = COALESCE(EXCLUDED.avatar, qf_users.avatar),
          student_verified = COALESCE(EXCLUDED.student_verified, qf_users.student_verified),
          student_id = CASE WHEN EXCLUDED.student_id <> '' THEN EXCLUDED.student_id ELSE qf_users.student_id END,
          student_id_card = COALESCE(EXCLUDED.student_id_card, qf_users.student_id_card),
          department = CASE WHEN EXCLUDED.department <> '' THEN EXCLUDED.department ELSE qf_users.department END,
          hall = CASE WHEN EXCLUDED.hall <> '' THEN EXCLUDED.hall ELSE qf_users.hall END
      `;
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'update_user') {
      const email = String(body.email || '').trim().toLowerCase();
      const patch = body.patch || {};
      if (!email) {
        outcome = 'bad_request';
        return Response.json({ ok: false, error: 'Missing email.' }, { status: 400 });
      }
      const existing = await sql`SELECT * FROM qf_users WHERE email = ${email}`;
      if (existing.length) {
        const cur = existing[0];
        const nextName = patch.name !== undefined ? String(patch.name) : cur.name;
        const nextPhone = patch.phone !== undefined ? String(patch.phone || '') : (cur.phone || '');
        const nextAvatar = patch.avatar !== undefined ? (patch.avatar || null) : cur.avatar;
        const nextSv = patch.studentVerified !== undefined ? Boolean(patch.studentVerified) : Boolean(cur.student_verified);
        const nextSid = patch.studentId !== undefined ? String(patch.studentId || '') : (cur.student_id || '');
        const nextCard = patch.studentIdCard !== undefined ? (patch.studentIdCard || null) : (cur.student_id_card || null);
        const nextDept = patch.department !== undefined ? String(patch.department || '') : (cur.department || '');
        const nextHall = patch.hall !== undefined ? String(patch.hall || '') : (cur.hall || '');
        const nextSms = patch.smsAlerts !== undefined ? Boolean(patch.smsAlerts) : (cur.sms_alerts !== false);
        await sql`
          UPDATE qf_users
          SET name = ${nextName}, phone = ${nextPhone}, avatar = ${nextAvatar}, student_verified = ${nextSv},
              student_id = ${nextSid}, student_id_card = ${nextCard}, department = ${nextDept}, hall = ${nextHall},
              sms_alerts = ${nextSms}
          WHERE email = ${email}
        `;
      }
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'upsert_item') {
      const it = body.item || {};
      if (!it.id || !it.title || !it.reporter) {
        outcome = 'bad_request';
        return Response.json({ ok: false, error: 'Missing item fields.' }, { status: 400 });
      }
      let itemId = String(it.id);
      const conflict = await sql`SELECT reporter, created_at FROM qf_items WHERE id = ${itemId}`;
      if (conflict.length && (conflict[0].reporter !== it.reporter || Number(conflict[0].created_at) !== Number(it.createdAt))) {
        const allIds = await sql`SELECT id FROM qf_items`;
        let maxNum = 1000;
        for (const r of allIds) {
          const n = parseInt(String(r.id).replace(/\D/g, ''), 10);
          if (n > maxNum) maxNum = n;
        }
        itemId = `#QF-${maxNum + 1}`;
      }
      await sql`
        INSERT INTO qf_items (
          id, title, status, category, building, location, created_at,
          question, details, photo, reporter, reporter_name, date_seen, time_of_day
        ) VALUES (
          ${itemId}, ${String(it.title)}, ${String(it.status || 'Lost')}, ${String(it.category || 'Other')},
          ${String(it.building || '')}, ${String(it.location || '')}, ${Number(it.createdAt || Date.now())},
          ${String(it.question || '')}, ${String(it.details || '')}, ${it.photo || null},
          ${String(it.reporter).toLowerCase()}, ${String(it.reporterName || '')},
          ${String(it.dateSeen || '')}, ${String(it.timeOfDay || '')}
        )
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          status = EXCLUDED.status,
          details = EXCLUDED.details,
          photo = COALESCE(EXCLUDED.photo, qf_items.photo)
      `;
      return Response.json({ ok: true, id: itemId }, { headers: CORS_HEADERS });
    }

    if (op === 'update_item') {
      const id = String(body.id || '');
      const patch = body.patch || {};
      if (!id) {
        outcome = 'bad_request';
        return Response.json({ ok: false, error: 'Missing item id.' }, { status: 400 });
      }
      if (patch.status) {
        await sql`UPDATE qf_items SET status = ${String(patch.status)} WHERE id = ${id}`;
      }
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'delete_item') {
      const id = String(body.id || '');
      await sql`DELETE FROM qf_claims WHERE item_id = ${id}`;
      await sql`DELETE FROM qf_items WHERE id = ${id}`;
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'upsert_claim') {
      const c = body.claim || {};
      if (!c.id || !c.itemId || !c.email) {
        outcome = 'bad_request';
        return Response.json({ ok: false, error: 'Missing claim fields.' }, { status: 400 });
      }
      await sql`
        INSERT INTO qf_claims (id, item_id, email, claimant_name, type, answer, status, created_at)
        VALUES (
          ${String(c.id)}, ${String(c.itemId)}, ${String(c.email).toLowerCase()},
          ${String(c.claimantName || '')}, ${String(c.type || 'claim')},
          ${String(c.answer || '')}, ${String(c.status || 'Pending')}, ${Number(c.createdAt || Date.now())}
        )
        ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status
      `;
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'update_claim') {
      const id = String(body.id || '');
      const patch = body.patch || {};
      if (id && patch.status) {
        await sql`UPDATE qf_claims SET status = ${String(patch.status)} WHERE id = ${id}`;
      }
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'delete_claim') {
      const id = String(body.id || '');
      await sql`DELETE FROM qf_claims WHERE id = ${id}`;
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    if (op === 'sync_local') {
      const users = Array.isArray(body.users) ? body.users : [];
      const items = Array.isArray(body.items) ? body.items : [];
      const claims = Array.isArray(body.claims) ? body.claims : [];

      for (const u of users) {
        if (!u || !u.email || !u.name || !u.pw) continue;
        await sql`
          INSERT INTO qf_users (email, name, phone, pw, avatar, verified, student_verified, student_id, student_id_card, department, hall, created_at)
          VALUES (
            ${String(u.email).toLowerCase()}, ${String(u.name)}, ${String(u.phone || '')}, ${String(u.pw)}, ${u.avatar || null},
            ${Boolean(u.verified !== false)}, ${Boolean(u.studentVerified)},
            ${String(u.studentId || '')}, ${u.studentIdCard || null}, ${String(u.department || '')}, ${String(u.hall || '')},
            ${Number(u.createdAt || Date.now())}
          )
          ON CONFLICT (email) DO NOTHING
        `;
      }
      for (const it of items) {
        if (!it || !it.id || !it.title || !it.reporter) continue;
        let itemId = String(it.id);
        const conflict = await sql`SELECT reporter, created_at FROM qf_items WHERE id = ${itemId}`;
        if (conflict.length && (conflict[0].reporter !== it.reporter || Number(conflict[0].created_at) !== Number(it.createdAt))) {
          const allIds = await sql`SELECT id FROM qf_items`;
          let maxNum = 1000;
          for (const r of allIds) {
            const n = parseInt(String(r.id).replace(/\D/g, ''), 10);
            if (n > maxNum) maxNum = n;
          }
          itemId = `#QF-${maxNum + 1}`;
        }
        await sql`
          INSERT INTO qf_items (
            id, title, status, category, building, location, created_at,
            question, details, photo, reporter, reporter_name, date_seen, time_of_day
          ) VALUES (
            ${itemId}, ${String(it.title)}, ${String(it.status || 'Lost')}, ${String(it.category || 'Other')},
            ${String(it.building || '')}, ${String(it.location || '')}, ${Number(it.createdAt || Date.now())},
            ${String(it.question || '')}, ${String(it.details || '')}, ${it.photo || null},
            ${String(it.reporter).toLowerCase()}, ${String(it.reporterName || '')},
            ${String(it.dateSeen || '')}, ${String(it.timeOfDay || '')}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }
      for (const c of claims) {
        if (!c || !c.id || !c.itemId || !c.email) continue;
        await sql`
          INSERT INTO qf_claims (id, item_id, email, claimant_name, type, answer, status, created_at)
          VALUES (
            ${String(c.id)}, ${String(c.itemId)}, ${String(c.email).toLowerCase()},
            ${String(c.claimantName || '')}, ${String(c.type || 'claim')},
            ${String(c.answer || '')}, ${String(c.status || 'Pending')}, ${Number(c.createdAt || Date.now())}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    outcome = 'bad_request';
    return Response.json({ ok: false, error: 'Unsupported operation.' }, { status: 400 });
  } catch (error) {
    outcome = 'error';
    console.error(`[api/data POST op=${op}] Failed:`, error);
    return Response.json({ ok: false, error: 'Database write failed.' }, { status: 500 });
  } finally {
    metric('db.request', 1, { outcome, op });
    metric('db.duration_ms', performance.now() - startedAt, { outcome, op });
  }
}
