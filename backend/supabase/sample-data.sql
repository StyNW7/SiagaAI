-- ═══════════════════════════════════════════════════════════════════════════
-- SiagaAI — SAMPLE community data for the leaderboard (idempotent, removable).
--
-- Creates 12 sample residents (e-mails end with @sample.siagaai.id, login disabled) and
-- ~6 months of community reports with votes, so monthly rankings & history are populated.
-- Every row is flagged is_sample = true: the app labels it "contoh" and partner CSV exports
-- exclude it. Run AFTER 20261212000000_gamification.sql.
--
-- Remove all sample data at any time:
--   delete from auth.users where email like '%@sample.siagaai.id';
-- (profiles, reports and votes cascade.)
-- ═══════════════════════════════════════════════════════════════════════════

do $$
declare
  names text[] := array['Rina Kartika', 'Budi Santoso', 'Sari Wulandari', 'Dimas Pratama', 'Ayu Lestari',
    'Fajar Nugroho', 'Maya Rahmawati', 'Yusuf Hidayat', 'Intan Permata', 'Agus Setiawan',
    'Dewi Anggraini', 'Rizky Ramadhan'];
  ids uuid[] := '{}';
  -- place, lat, lon, hazard
  places text[][] := array[
    array['Palangka Raya, Kalimantan Tengah', '-2.209', '113.916', 'smoke'],
    array['Pekanbaru, Riau', '0.507', '101.447', 'smoke'],
    array['Kampar, Riau', '0.330', '101.200', 'fire'],
    array['Ogan Komering Ilir, Sumatera Selatan', '-3.410', '105.360', 'fire'],
    array['Jakarta Utara, DKI Jakarta', '-6.135', '106.860', 'flood'],
    array['Bekasi, Jawa Barat', '-6.238', '106.976', 'flood'],
    array['Semarang, Jawa Tengah', '-6.966', '110.420', 'flood'],
    array['Bandung, Jawa Barat', '-6.914', '107.609', 'weather'],
    array['Bengkulu, Bengkulu', '-3.790', '102.270', 'weather'],
    array['Makassar, Sulawesi Selatan', '-5.147', '119.432', 'weather'],
    array['Banjarmasin, Kalimantan Selatan', '-3.316', '114.590', 'flood'],
    array['Jambi, Jambi', '-1.610', '103.613', 'smoke']];
  descs jsonb := '{
    "smoke": ["Asap tipis tercium sejak pagi, jarak pandang sekitar 1 km.", "Kabut asap menebal sore hari, warga mulai memakai masker.", "Bau asap kebakaran lahan terasa sampai permukiman."],
    "fire": ["Terlihat api kecil di lahan semak dekat perkebunan, petugas sudah dihubungi.", "Asap putih membumbung dari lahan gambut di pinggir desa.", "Titik api di lahan kosong, warga membantu memadamkan dengan ember."],
    "flood": ["Genangan sekitar 30 cm di jalan utama setelah hujan deras, motor disarankan memutar.", "Air masuk ke rumah warga setinggi mata kaki di gang sempit.", "Underpass tergenang, kendaraan kecil tidak bisa lewat."],
    "weather": ["Angin kencang dan hujan lebat, beberapa ranting pohon patah di pinggir jalan.", "Petir sering menyambar sore ini, warga diimbau tidak berteduh di bawah pohon.", "Hujan es singkat disertai angin kencang selama 15 menit."]
  }';
  uid uuid;
  m int;
  k int;
  n int;
  star int;
  rep int;
  pl int;
  hz text;
  st text;
  created timestamptz;
  rid uuid;
  v int;
  voter int;
begin
  -- Sample residents (cannot log in: random password hash, unconfirmed provider).
  for i in 1 .. array_length(names, 1) loop
    uid := ('5a3f0000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid;
    ids := ids || uid;
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
            'warga' || i || '@sample.siagaai.id', md5(random()::text), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('name', names[i]),
            now() - interval '200 days', now(), '', '', '', '')
    on conflict (id) do nothing;
    insert into public.profiles (user_id, display_name, is_sample) values (uid, names[i], true)
    on conflict (user_id) do update set display_name = excluded.display_name, is_sample = true;
  end loop;

  -- Re-running replaces the previous sample reports.
  delete from public.community_reports where is_sample;

  -- Seed rows bypass the "clean insert" trigger on purpose (historic dates & resolved states).
  alter table public.community_reports disable trigger community_reports_before_insert;

  for m in 0 .. 5 loop
    n := case when m = 0 then 9 else 11 + (m * 3) % 6 end;
    star := (m * 5) % 12 + 1;                       -- a different leader each month
    for k in 1 .. n loop
      rep := case
        when k <= 4 then star
        when k <= 7 then star % 12 + 1
        when k <= 9 then (star + 1) % 12 + 1
        else abs(hashtext(m || '-' || k)) % 12 + 1 end;
      pl := abs(hashtext(k || '/' || m)) % array_length(places, 1) + 1;
      hz := places[pl][4];
      created := case
        when m = 0 then date_trunc('month', now()) + make_interval(days => (k - 1) % greatest(extract(day from now())::int - 1, 1), hours => 6 + (k * 5) % 12)
        else date_trunc('month', now()) - make_interval(months => m) + make_interval(days => (k * 2) % 26, hours => 6 + (k * 5) % 12) end;
      st := case
        when m = 0 and k >= n - 1 then 'unverified'   -- still waiting for votes
        when k % 7 = 0 then 'rejected'
        else 'confirmed' end;

      insert into public.community_reports (user_id, hazard_type, description, location_name, latitude, longitude,
                                            author_name, verification_status, confirmations, disputes,
                                            resolved_at, resolved_by, created_at, is_sample)
      values (ids[rep], hz::community_hazard,
              descs -> hz ->> ((k + m) % 3),
              places[pl][1],
              round((places[pl][2]::numeric + ((k % 5) - 2) * 0.011), 3),
              round((places[pl][3]::numeric + ((m % 5) - 2) * 0.013), 3),
              split_part(names[rep], ' ', 1),
              st::verification_status,
              case st when 'confirmed' then 3 + k % 3 when 'unverified' then 1 else 0 end,
              case st when 'rejected' then 3 else 0 end,
              case when st = 'unverified' then null else created + make_interval(hours => 2 + k % 5) end,
              case when st = 'unverified' then null else 'community' end,
              created, true)
      returning id into rid;

      -- Votes from other residents (they earn validation points when they were right).
      for v in 1 .. case st when 'confirmed' then 3 + k % 3 when 'unverified' then 1 else 3 end loop
        voter := (rep + v * (1 + m % 3) - 1) % 12 + 1;
        if voter = rep then voter := voter % 12 + 1; end if;
        insert into public.report_votes (report_id, user_id, vote, created_at)
        values (rid, ids[voter], case st when 'rejected' then 'dispute' else 'confirm' end, created + make_interval(mins => 20 * v))
        on conflict do nothing;
      end loop;
    end loop;
  end loop;

  alter table public.community_reports enable trigger community_reports_before_insert;
end $$;
