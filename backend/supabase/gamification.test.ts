/**
 * Database tests for the gamification migration: runs the REAL migrations on an in-memory
 * Postgres (PGlite) with Supabase-like stubs (auth.uid(), anon/authenticated roles, RLS) and
 * checks verification, anti-cheat, points, leaderboards and rate limiting as different users.
 */
import { PGlite, type Transaction } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const dir = path.resolve(__dirname, 'migrations');

it('gamification: verification, anti-cheat, points & leaderboards', async () => {
  const db = new PGlite();
  const results: [boolean, string][] = [];
  const ok = (cond: boolean, msg: string) => results.push([cond, msg]);
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (bucket_id text, name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
    create publication supabase_realtime;
  `);
  for (const f of fs.readdirSync(dir).sort()) {
    let sql = fs.readFileSync(path.join(dir, f), 'utf8');
    sql = sql.replace(/create extension[^;]*;/gi, '');
    await db.exec(sql);
    }
  // Supabase grants table privileges to API roles; RLS decides what is visible.
  await db.exec(`
    grant usage on schema public to anon, authenticated;
    grant all on all tables in schema public to anon, authenticated;
  `);

  const U = {
    rina: '00000000-0000-4000-8000-000000000001',
    budi: '00000000-0000-4000-8000-000000000002',
    sari: '00000000-0000-4000-8000-000000000003',
    dimas: '00000000-0000-4000-8000-000000000004',
    eko: '00000000-0000-4000-8000-000000000005',
  };
  for (const [n, id] of Object.entries(U))
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [
      id,
      `${n}@x.id`,
      JSON.stringify({ name: n === 'rina' ? 'Rina Kartika' : n[0].toUpperCase() + n.slice(1) }),
    ]);

  /** Runs `fn` as a given user (or anon) inside a transaction with Supabase-like role & JWT. */
  async function as<T>(user: string | null, fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
      return fn(tx);
    });
  }
  const tryAs = async <T,>(user: string | null, fn: (tx: Transaction) => Promise<T>): Promise<{ value?: T; error?: string }> => {
    try {
      return { value: await as(user, fn) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  };
  const report = (user: string, extra: { hazard?: string; lat?: number; lon?: number; image?: string; confirmations?: number; status?: string } = {}) =>
    as(user, async (tx) => {
      const r = await tx.query(
        `insert into public.community_reports (user_id, hazard_type, description, latitude, longitude, author_name, image_url, confirmations, verification_status)
         values ($1, $2, 'Genangan air setinggi lutut di jalan utama', $3, $4, 'x', $5, $6, $7) returning id, confirmations, verification_status`,
        [user, extra.hazard ?? 'flood', extra.lat ?? -6.2, extra.lon ?? 106.8, extra.image ?? null, extra.confirmations ?? 0, extra.status ?? 'unverified'],
      );
      return r.rows[0];
    });
  const vote = (user: string, id: string, v: string) => as(user, (tx) => tx.query(`select * from public.vote_report($1, $2)`, [id, v]).then((r) => r.rows[0]));

  /* ── 1. New reports start clean (no forged confirmations / status) ── */
  const tamper = await tryAs(U.rina, (tx) =>
    tx.query(`insert into public.community_reports (user_id, hazard_type, description, latitude, longitude, confirmations, verification_status)
              values ($1, 'flood', 'Percobaan memalsukan konfirmasi laporan', -6.2, 106.8, 999, 'confirmed')`, [U.rina]),
  );
  const forged = (await db.query(`select verification_status, confirmations from public.community_reports where user_id = $1`, [U.rina])).rows[0];
  ok(!tamper.error && forged.verification_status === 'unverified' && forged.confirmations === 0, "forged status='confirmed' + confirmations=999 are reset to a clean, unverified report");
  const r1 = await report(U.rina, { image: 'https://x/photo.jpg', confirmations: 999 });
  ok(r1.confirmations === 0, 'forged confirmations=999 is reset to 0 on insert');

  /* ── 2. Voting rules ── */
  const own = await tryAs(U.rina, (tx) => tx.query(`select * from public.vote_report($1, 'confirm')`, [r1.id]));
  ok(/own_report/.test(own.error ?? ''), 'cannot vote on your own report');
  const anonVote = await tryAs(null, (tx) => tx.query(`select * from public.vote_report($1, 'confirm')`, [r1.id]));
  ok(!!anonVote.error, 'anonymous users cannot vote');
  let s = await vote(U.budi, r1.id, 'confirm');
  s = await vote(U.budi, r1.id, 'confirm'); // duplicate
  s = await vote(U.budi, r1.id, 'confirm'); // duplicate
  ok(s.confirmations === 1 && s.status === 'unverified', 'repeated votes by one user count once');
  const legacy = await as(U.budi, (tx) => tx.query(`select public.confirm_report($1) as c`, [r1.id]).then((r) => r.rows[0].c));
  ok(legacy === 1, 'legacy confirm_report() no longer inflates confirmations');
  await vote(U.sari, r1.id, 'confirm');
  s = await vote(U.dimas, r1.id, 'confirm');
  ok(s.status === 'confirmed' && s.confirmations === 3, '3 distinct confirmations → report verified');
  s = await vote(U.eko, r1.id, 'dispute');
  ok(s.status === 'confirmed' && s.disputes === 0, 'voting closes once a report is resolved');

  /* ── 3. A false report gets rejected ── */
  const r2 = await report(U.budi, { hazard: 'fire', lat: 0.5, lon: 101.4 });
  await vote(U.rina, r2.id, 'dispute');
  await vote(U.sari, r2.id, 'dispute');
  s = await vote(U.dimas, r2.id, 'dispute');
  ok(s.status === 'rejected', '3 disputes → report rejected');

  /* ── 4. Direct writes are blocked ── */
  const upd = await as(U.budi, (tx) =>
    tx.query(`update public.community_reports set verification_status = 'confirmed' where id = $1`, [r2.id]).then((r) => r.affectedRows),
  );
  ok(upd === 0, 'users cannot UPDATE verification status directly (RLS)');
  const directVote = await tryAs(U.eko, (tx) => tx.query(`insert into public.report_votes (report_id, user_id, vote) values ($1, $2, 'confirm')`, [r2.id, U.eko]));
  ok(!!directVote.error, 'users cannot INSERT votes directly (RLS)');
  const rawPoints = await tryAs(U.eko, (tx) => tx.query(`select * from public.points_events()`));
  ok(/permission denied/.test(rawPoints.error ?? ''), 'raw points ledger is not callable by users');
  const othersVotes = await as(U.eko, (tx) => tx.query(`select * from public.report_votes`).then((r) => r.rows.length));
  ok(othersVotes === 0, 'users only see their own votes');
  const mod = await tryAs(U.eko, (tx) => tx.query(`select public.moderate_report($1, 'confirmed')`, [r2.id]));
  ok(/moderator_only/.test(mod.error ?? ''), 'non-moderators cannot moderate');

  /* ── 4b. Users cannot grant themselves privileges ── */
  const promo = await as(U.eko, (tx) =>
    tx.query<{ role: string }>(`update public.profiles set role = 'moderator', is_sample = true where user_id = $1 returning role`, [U.eko]),
  );
  ok(promo.rows[0]?.role === 'citizen', 'users cannot promote themselves to moderator');

  /* ── 5. Moderator verification ── */
  await db.query(`update public.profiles set role = 'moderator' where user_id = $1`, [U.eko]);
  const r3 = await report(U.sari, { hazard: 'smoke', lat: -2.2, lon: 113.9 });
  await as(U.eko, (tx) => tx.query(`select public.moderate_report($1, 'confirmed')`, [r3.id]));
  const r3s = (await db.query(`select verification_status, resolved_by from public.community_reports where id = $1`, [r3.id])).rows[0];
  ok(r3s.verification_status === 'confirmed' && r3s.resolved_by === 'moderator', 'moderator can verify a report');

  /* ── 6. Leaderboard & points ── */
  const lb = await as(null, (tx) => tx.query(`select * from public.leaderboard()`).then((r) => r.rows));
  const by = Object.fromEntries(lb.map((r) => [r.name, r]));
  // Rina: verified 50 + photo 10 + first reporter 15 + accurate dispute 5 = 80
  ok(by['Rina K.']?.points === 80, 'Rina: 50 verified + 10 photo + 15 first reporter + 5 accurate vote = 80');
  // Sari: accurate confirm 5 + accurate dispute 5 + own verified (moderator) 50 + first 15 = 75
  ok(by['Sari']?.points === 75, 'Sari: 50 + 15 + 5 + 5 = 75');
  // Budi: accurate confirm 5 − rejected 20 = −15 → not listed
  ok(!by['Budi'], 'Budi (net negative after a false report) is not on the board');
  ok(lb[0].rank === 1 && lb[0].name === 'Rina K.', 'ranking ordered by points');
  ok(lb.every((r) => !('user_id' in r)) && lb.every((r) => r.is_me === false), 'no user ids exposed; is_me false for anon');
  const meRow = await as(U.rina, (tx) => tx.query(`select * from public.leaderboard() where is_me`).then((r) => r.rows));
  ok(meRow.length === 1 && meRow[0].name === 'Rina K.', 'is_me marks the signed-in user');

  const mine = await as(U.rina, (tx) => tx.query(`select * from public.my_contribution()`).then((r) => r.rows[0]));
  ok(mine.points_month === 80 && mine.rank_month === 1 && mine.verified === 1 && mine.validations === 1, 'my_contribution summary is correct');
  const anonMine = await tryAs(null, (tx) => tx.query(`select * from public.my_contribution()`));
  ok(!!anonMine.error, 'my_contribution requires sign-in');

  const hist = await as(U.rina, (tx) => tx.query(`select * from public.leaderboard_history(3)`).then((r) => r.rows));
  ok(hist.length === 3 && hist[0].champion === 'Rina K.' && hist[0].participants === 3 && hist[0].my_rank === 1, 'monthly history: champion, participants, my rank');

  /* ── 7. Rate limit ── */
  let limited = null;
  for (let i = 0; i < 12; i++) {
    const res = await tryAs(U.dimas, (tx) =>
      tx.query(`insert into public.community_reports (user_id, hazard_type, description, latitude, longitude) values ($1, 'weather', 'Hujan deras disertai angin kencang', -7, 110)`, [U.dimas]),
    );
    if (res.error) {
      limited = i;
      break;
    }
  }
  ok(limited === 10, `11th report within 24 h is rejected (stopped at #${limited + 1})`);
  const failed = results.filter(([c]) => !c).map(([, m]) => m);
  expect(failed).toEqual([]);
  expect(results.length).toBeGreaterThanOrEqual(25);
}, 60_000);
