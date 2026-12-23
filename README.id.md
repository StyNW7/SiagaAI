<div align="center">

<img src="images/SiagaAI-Logo.png" alt="Logo SiagaAI" width="112" />

# SiagaAI

### Kecerdasan Kebencanaan Personal Berbasis AI untuk Indonesia

**Kenali Risiko. Pahami Dampaknya. Ambil Tindakan.**

[🇬🇧 English](README.md) · **🇮🇩 Bahasa Indonesia**

Diajukan untuk **UNDP Youth AI4SDGs Impact Challenge 2027**<br>
**Skill Our Future: AI4SDGs Lab Indonesia 2026** · Kelompok 33
Topik inovasi **Climate Adaptation & Resilience** · **SDG 13** Penanganan Perubahan Iklim

![SDG 13](https://img.shields.io/badge/SDG-13_Climate_Action-3F7E44)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-5-396CB2?logo=maplibre&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-3FCF8E?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini_·_Groq-8E75B2?logo=googlegemini&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--ready-5A0FC8?logo=pwa&logoColor=white)
![Tests](https://img.shields.io/badge/tests-52_passing-2EA44F)

**[🌐 Demo live](https://siagaai.stynw.com)** · **[🇺🇳 AI4SDGs Lab 2026](#-ai4sdgs-lab-2026)** · **[🎬 Panduan demo](#-panduan-demo)** · **[📐 Metodologi](docs/METHODOLOGY.md)** · **[🏗️ Arsitektur](docs/ARCHITECTURE.md)**

</div>

> Label pada gambar di README ini berbahasa Inggris. Aplikasinya sepenuhnya dwibahasa (ID/EN); tautan langsung versi Indonesia: [siagaai.stynw.com/?lang=id](https://siagaai.stynw.com/?lang=id).

---

## Ringkasan

**SiagaAI** adalah *Progressive Web App* yang mengubah data kebencanaan resmi Indonesia (BMKG, NASA FIRMS, Copernicus CAMS & GloFAS) menjadi **risiko personal yang mudah dipahami dan langkah nyata yang bisa langsung dilakukan**, sesuai lokasi, pekerjaan, transportasi, dan keluarga setiap pengguna.

> Sistem informasi biasa menjawab *"Apa yang terjadi?"*. SiagaAI menjawab sampai *"Apa artinya bagi saya?"* dan *"Apa yang harus saya lakukan sekarang?"*.

**Coba langsung:** [siagaai.stynw.com](https://siagaai.stynw.com) (tanpa login, bisa diinstal sebagai aplikasi)

Prinsip inti: **Algorithm calculates. AI communicates.** Skor risiko dihitung oleh algoritma deterministik yang transparan dan teruji; AI hanya menjelaskan dan menyusun rencana aksi, **tidak pernah mengarang angka**.

## Daftar isi

1. [AI4SDGs Lab 2026](#-ai4sdgs-lab-2026) · 2. [Masalah](#-masalah) · 3. [Solusi](#-solusi) · 4. [Keunggulan](#-keunggulan) · 5. [Fitur](#-fitur) · 6. [Tampilan](#-tampilan) · 7. [Panduan demo](#-panduan-demo)
8. [Arsitektur](#-arsitektur) · 9. [Siaga Risk Engine](#-siaga-risk-engine) · 10. [Integrasi AI](#-integrasi-ai) · 11. [Teknologi](#-teknologi) · 12. [Sumber data](#-sumber-data)
13. [Menjalankan lokal](#-menjalankan-lokal) · 14. [Deployment](#-deployment) · 15. [Struktur repository](#-struktur-repository) · 16. [Kualitas & pengujian](#-kualitas--pengujian)
17. [Privasi & keamanan](#-privasi--keamanan) · 18. [Keterbatasan](#-keterbatasan) · 19. [Rencana pilot & keberlanjutan](#-rencana-pilot--keberlanjutan) · 20. [Dampak & SDGs](#-dampak--sdgs)
21. [Atribusi](#-atribusi--pengungkapan-ai) · 22. [Tim](#-tim)

---

## 🇺🇳 AI4SDGs Lab 2026

SiagaAI adalah proposal inovasi **Kelompok 33** pada **Skill Our Future: AI4SDGs Lab Indonesia 2026**, program pengembangan keterampilan AI bagi anak muda untuk mendukung pencapaian SDGs yang diselenggarakan oleh **UNDP** dan **InfraDigital Foundation**, berkolaborasi dengan **Tencent**. Kini tim mengajukannya ke **UNDP Youth AI4SDGs Impact Challenge 2027**.

| | |
|---|---|
| **Topik inovasi** | Climate Adaptation & Resilience (Adaptasi Iklim) |
| **SDGs** | Utama **SDG 13.1** (ketahanan terhadap bahaya iklim) & **13.3** (literasi, adaptasi, peringatan dini); pendukung 11.5, 3.9, dan 15 |
| **Fokus bahaya** | Karhutla & asap, dengan banjir dan cuaca ekstrem sebagai bahaya pelengkap |
| **Kota uji awal** | Palangka Raya, Pekanbaru, Palembang, Pontianak, Samarinda, Jakarta Utara |
| **Prototype** | [siagaai.stynw.com](https://siagaai.stynw.com) · galeri gambar proposal: [s.id/SiagaAI](https://s.id/SiagaAI) |
| **Mentor** | Fathan Nidar |

**Linimasa program yang relevan**

| Kegiatan | Jadwal |
|---|---|
| AI4SDGs Lab & Innovation Challenge | 28 November – 3 Desember 2026 |
| Innovation Development & Mentorship | 28 November – 3 Desember 2026 |
| Training of Trainers (berbagi literasi AI ke komunitas) | 30 November – 5 Desember 2026 |
| **Innovation Pitch Day** | **12 – 13 Desember 2026** |

## 🚨 Masalah

Sepanjang 2025, Indonesia mencatat **3.233 kejadian bencana**, rata-rata hampir **9 per hari**, dan **99%** di antaranya bencana hidrometeorologi (banjir, cuaca ekstrem, karhutla) yang sebenarnya **bisa diprakirakan lebih awal**.

<img src="images/readme/01-disaster-facts.webp" alt="Fakta bencana Indonesia 2025" width="100%" />

Masalahnya **bukan kekurangan data**, melainkan data yang tidak "bicara" pada warga. Informasi bencana:

- **terpencar** di banyak portal dan format berbeda;
- **teknis**: angka mentah seperti *"PM2.5 182 µg/m³"* atau *"24 titik panas"* tanpa makna;
- **generik**: satu peringatan untuk satu provinsi, sama untuk semua orang.

Akibatnya, **peringatan dini ada, tetapi tindakan dini tidak terjadi**.

<img src="images/readme/02-problem.webp" alt="Celah antara informasi, pemahaman, dan tindakan" width="100%" />

## 💡 Solusi

SiagaAI adalah **penerjemah risiko pribadi**. Empat tahap menjawab satu per satu hambatan dari informasi menuju tindakan.

<img src="images/readme/03-solution.webp" alt="Solusi SiagaAI: Detect, Understand, Personalize, Act" width="100%" />

| Tahap | Pertanyaan | Implementasi |
|---|---|---|
| **01 Detect** | Apa yang sedang terjadi? | Agregasi data live BMKG (prakiraan, peringatan dini, gempa), NASA FIRMS, CAMS, GloFAS |
| **02 Understand** | Apa arti data ini? | **Siaga Risk Engine**: skor 0–100 per bahaya, deterministik dan teruji |
| **03 Personalize** | Apa artinya bagi saya? | Pengubah paparan dari pekerjaan, transportasi, aktivitas, dan kelompok usia keluarga |
| **04 Act** | Apa yang harus saya lakukan? | AI menyusun brief, dampak personal, rencana aksi tiga fase, rencana keluarga, dan menjawab pertanyaan |

## 🏆 Keunggulan

<img src="images/readme/04-positioning.webp" alt="Posisi SiagaAI dibanding layanan yang ada" width="100%" />

1. **Risiko personal**: skor berubah sesuai pekerjaan, transportasi, dan anggota keluarga.
2. **Banyak bahaya, satu skor**: karhutla, asap, banjir, dan cuaca ekstrem dinilai sekaligus.
3. **Langsung ada langkahnya**: rencana aksi *Sekarang / Beberapa jam ke depan / Jika memburuk* yang bisa dicentang.
4. **AI yang jujur**: algoritma menghitung, AI menjelaskan, dan sumber setiap angka selalu ditampilkan.
5. **Mudah diakses**: tanpa login, bisa diinstal (PWA), tetap berguna saat offline, dua bahasa (ID/EN), mode gelap/terang.

## ✨ Fitur

| Fitur | Keterangan |
|---|---|
| 🏠 **Siaga Dashboard** | Menjawab *"Seberapa aman lokasi Anda hari ini?"* dalam 5 detik: Siaga Score personal/lokasi + tren, 4 kartu bahaya, peta sekitar, **SiagaAI Brief**, grafik cuaca 24 jam, jam aman beraktivitas, PM2.5, peringatan resmi, dan panel kesegaran data |
| 📍 **Lokasi cerdas** | GPS (hanya dengan izin, tidak disimpan), pencarian kota/kabupaten, lokasi tersimpan, dan pintasan wilayah rawan |
| 🗺️ **Siaga Map** | Peta WebGL dengan 8 lapisan: kluster titik panas, heatmap, aktivitas per provinsi, peringatan BMKG, cuaca kota, PM2.5, gempa, laporan warga |
| 🧭 **Ringkasan regional** | Klik provinsi: titik panas 24 jam/7 hari, tren, grafik harian, cuaca ibu kota, skor risiko, peringatan BMKG, dan **Jelaskan dengan AI** |
| ✨ **Risiko Saya** | *"Apa artinya bagi saya?"*: ubah profil dan lihat skor berubah, rincian kontribusi setiap indikator, indeks jam aman, perbandingan 4 persona, dan analisis dampak personal AI |
| ♿ **Mode Disabilitas** | Peringatan yang bisa dipahami semua orang. Profil sukarela (tanpa diagnosis) untuk **Tuli** (layar merah BAHAYA + getar berulang + langkah bergambar), **netra/penglihatan rendah** (peringatan & langkah dibacakan suara, tombol *Ulangi*), **disabilitas fisik** (peringatan *Bersiap* lebih awal, daftar alat bantu, tombol *Butuh Bantuan Evakuasi*), dan **disabilitas intelektual** (kalimat pendek, satu langkah per layar, ketuk foto pendamping untuk menelepon, *Saya Sudah Aman*). Kontak pendamping + pesan WhatsApp berisi lokasi dengan satu ketukan, latihan peringatan, kontras tinggi & kurangi animasi. Disimpan hanya di perangkat |
| 🔔 **Pusat Peringatan** | Peringatan dini BMKG, gempa BMKG, dan sinyal indikatif SiagaAI dalam 4 level. Level gempa disesuaikan dengan **jarak dan usia kejadian** dari lokasi pengguna |
| 📋 **Rencana Aksi AI** | Rencana tiga fase yang bisa dicentang, dibagikan, dicetak, tersimpan, dan tersedia offline, plus **Tas Siaga Bencana** dan nomor darurat (112, 117, 113, 115, 119, 110, 123) yang bisa langsung ditelepon |
| 👨‍👩‍👧 **Keluarga Siaga** | Risiko per anggota keluarga (balita, anak, lansia, paparan tinggi), status prioritas, dan rencana aksi keluarga |
| 📡 **Lingkar Keluarga** | Pelacakan live satu keluarga yang bersifat sukarela: gabung dengan kode undangan privat, lihat semua anggota di satu peta, bagikan status *Aman / Mengungsi / Butuh bantuan*, kirim **SOS**, atau minta kabar. Lokasi tepat atau perkiraan (±1 km), hanya dibagikan selama aplikasi terbuka |
| 💬 **Tanya Ara** | Asisten AI kontekstual (paham lokasi, skor, cuaca, profil) dengan pertanyaan saran dan *follow-up* |
| 📣 **Laporan Warga** | Laporan kejadian dengan foto terkompresi tanpa EXIF dan GPS opsional, realtime lewat Supabase. Setiap laporan dimulai sebagai **"Belum terverifikasi"** dan baru terverifikasi setelah dikonfirmasi ≥ 3 warga lain atau petugas |
| 🏅 **Peringkat Relawan** | Poin untuk laporan terverifikasi, foto bukti, dan validasi akurat, dengan pengurangan untuk laporan yang ditolak; lima level, lencana, dan peringkat bulanan. Poin dihitung di database, bukan di klien |
| 📚 **Data & Metodologi** | Sumber data, bobot (dirender langsung dari kode engine), peran AI, privasi, dan batasan |
| 📶 **PWA offline-first** | Bisa diinstal, app shell & basemap di-cache, data lama selalu berlabel, notifikasi lokal untuk peringatan penting |

Maskot **Ara**, relawan siaga, memandu pengguna di setiap halaman dan menjadi persona utama: mahasiswi bermotor di Palangka Raya yang tinggal bersama nenek dan adiknya.

## 📱 Tampilan

<img src="images/readme/08-ui-desktop.webp" alt="Tampilan desktop SiagaAI" width="100%" />

<img src="images/readme/09-ui-mobile.webp" alt="Tampilan mobile SiagaAI" width="100%" />

## 🎬 Panduan demo

> **Live:** [siagaai.stynw.com](https://siagaai.stynw.com) · **Login tidak wajib**; semua fitur inti berjalan dalam mode tamu.
> Akun demo (opsional, untuk mencoba sinkronisasi & Laporan Warga): `demo@siagaai.id` / `SiagaAI2026!`

<img src="images/readme/07-user-flow.webp" alt="User flow SiagaAI" width="100%" />

1. Di beranda, klik **Cek Lokasi Saya** (atau **Jelajahi Siaga Map**).
2. Di **Dashboard**, lihat Siaga Score, kartu bahaya, peta sekitar, dan **SiagaAI Brief**.
3. Pada kartu *Eksplorasi*, pilih wilayah rawan lain, misalnya **Palangka Raya** atau **Pekanbaru**.
4. Buka **Risiko Saya** → **Analisis dampak personal**. Ganti transportasi menjadi *Mobil* dan lihat skornya berubah.
5. Buka **Rencana Aksi** → **Buat Rencana Aksi Saya**, lalu centang beberapa langkah.
6. Buka **Siaga Map**, klik provinsi, lalu **Jelaskan dengan AI**.
7. Klik **Tanya Ara** dan coba *"Saya naik motor ke kampus jam 8 besok. Bagaimana?"*.
8. Buka **Mode Disabilitas** (ikon tangan-hati di topbar atau menu *Kesiapsiagaan*), pilih misalnya *Tuli* + *Disabilitas Fisik*, isi kontak pendamping, lalu tekan **Mulai latihan peringatan** untuk melihat layar BAHAYA → langkah bergambar → hubungi pendamping.

Label kecil di bawah setiap jawaban AI menunjukkan penyedianya (**Google Gemini**, **Groq**, atau *Local Reasoner* saat offline).

## 🏗️ Arsitektur

<img src="images/readme/06-architecture.webp" alt="Arsitektur sistem SiagaAI" width="100%" />

- **Frontend (React PWA)** mengambil data publik yang mendukung CORS langsung dari sumbernya, lalu menghitung risiko **di perangkat pengguna**.
- **Serverless API (Vercel Edge)** menangani sumber yang tidak mendukung CORS dan semua rahasia. Logikanya ditulis sekali di `backend/core/` dan dijalankan di Vercel Edge, Supabase Edge (Deno), maupun dev server Vite.
- **Supabase (opsional)** untuk akun, sinkronisasi antarperangkat, foto laporan, dan realtime. Tanpa Supabase, data tersimpan aman di perangkat.

| Endpoint | Fungsi |
|---|---|
| `POST /api/ai` | Gateway LLM: validasi, rate limit, prompt terstruktur, rantai penyedia & model cadangan, validasi skema JSON |
| `GET /api/hotspots?range=7d\|24h` | Proxy NASA FIRMS (CSV → JSON ringkas, deduplikasi, cache CDN 30 menit) |
| `GET /api/alerts` | Proxy BMKG Nowcast (RSS → JSON, cache 10 menit) |
| `GET /api/health` | Status integrasi (tanpa membuka rahasia) |

**Ketahanan (graceful degradation):** setiap sumber punya cadangan. BMKG gagal → Open-Meteo; FIRMS gagal → snapshot berlabel; LLM gagal → *Local Reasoner*; offline → data cache berlabel. Detail ada di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (bahasa Inggris).

## 📐 Siaga Risk Engine

Kode: [`frontend/src/features/risk/engine/`](frontend/src/features/risk/engine) · Rincian lengkap: [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md) (bahasa Inggris)

1. **Skor per bahaya (0–100)** = Σ (indikator ternormalisasi × bobot):

   | Bahaya | Indikator (bobot) |
   |---|---|
   | 🔥 Karhutla | Kedekatan & kepadatan titik panas 30% · Kebaruan 20% · Kekeringan 15% · Angin 15% · PM2.5 20% |
   | 💨 Asap | PM2.5 50% · Titik panas searah angin 30% · Jarak pandang 20% (tidak pernah di bawah skor PM2.5 terukur ≥ 35 µg/m³) |
   | 🌊 Banjir | Hujan 24 jam 35% · Intensitas puncak 25% · Anomali debit GloFAS 20% · Peringatan BMKG 20% |
   | ⛈️ Cuaca ekstrem | Badai petir 35% · Hembusan angin 25% · Peluang hujan 20% · Panas 20% |

2. **Data tidak tersedia ≠ nol.** Bobotnya dialihkan proporsional dan tingkat keyakinan diturunkan; bila cakupan < 40%, bahaya tidak dinilai.
3. **Skor lokasi** = 85% bahaya dominan + 15% bahaya kedua.
4. **Skor personal** = skor bahaya × pengubah paparan (dibatasi **0,8–1,3**), dihitung per bahaya.
5. **Kategori**: 0–20 Aman · 21–40 Rendah · 41–60 Sedang · 61–80 Tinggi · 81–100 Kritis, selalu ditampilkan sebagai **warna + ikon + teks**.
6. Ditampilkan sebagai **Indicative Siaga Score**: alat bantu keputusan, **bukan peringatan resmi**.

## 🤖 Integrasi AI

Desain lengkap ada di [`ai/README.md`](ai/README.md) (bahasa Inggris).

- **Tugas**: SiagaAI Brief, dampak personal, rencana aksi, rencana keluarga, penjelasan regional, dan asisten Tanya Ara.
- **Alur aman**: PWA → `/api/ai` → LLM. Kunci API hanya ada di server.
- **Rantai penyedia**: **Google Gemini** (utama) → **Groq** → OpenRouter → **Local Reasoner** (deterministik, berjalan di browser & offline). Setiap penyedia punya beberapa kandidat model, sehingga model yang dipensiunkan atau sedang penuh otomatis dilewati. Bila penyedia utama belum menjawab dalam 6 detik, penyedia berikutnya dijalankan paralel dan jawaban valid pertama yang dipakai; semua percobaan berbagi tenggat 22 detik.
- **Guardrails**: validasi request, batas payload 32 KB, rate limit per IP, output JSON yang divalidasi skema, sanitasi output, dan *system prompt* yang melarang mengarang angka atau menyebut titik panas sebagai "kebakaran".
- **Konteks minimal-privasi**: hanya data terstruktur yang dikirim; koordinat dibulatkan ±1 km, tanpa nama, email, atau data medis.
- **Grounding**: rekomendasi berlandaskan pustaka aksi kesiapsiagaan yang mengacu pada panduan BNPB, BMKG, dan Kemenkes.

## 🧰 Teknologi

<img src="images/readme/05-method-tech.webp" alt="Metode pengembangan dan teknologi SiagaAI" width="100%" />

| Layer | Teknologi |
|---|---|
| Frontend | React 19, Vite 7, TypeScript 5.9 (strict), React Router 7 |
| UI | Tailwind CSS v4, pola komponen shadcn/ui di atas Radix UI, Lucide, Plus Jakarta Sans & IBM Plex Mono |
| Peta & grafik | MapLibre GL JS (WebGL), Recharts |
| State & form | TanStack Query (cache, retry, offline), Zustand (persist), React Hook Form + Zod |
| Backend | Vercel Edge Functions (alternatif: Supabase Edge Functions) |
| Database & Auth | Supabase: PostgreSQL + Row Level Security, Auth, Storage, Realtime |
| AI | Google Gemini, Groq, OpenRouter, SiagaAI Local Reasoner |
| PWA | vite-plugin-pwa (Workbox) |
| Kualitas | ESLint (typescript-eslint), Prettier, Vitest |

## 🛰️ Sumber data

| Sumber | Data | Akses |
|---|---|---|
| **BMKG** Prakiraan Cuaca (adm4) | Suhu, kelembapan, angin, kondisi per 3 jam | Langsung |
| **BMKG** Peringatan Dini Cuaca (Nowcast) | Peringatan per provinsi + masa berlaku | `/api/alerts` |
| **BMKG** Informasi Gempabumi (TEWS) | Gempa terbaru & M5+ | Langsung |
| **NASA FIRMS** VIIRS NRT (NOAA-20/21, S-NPP) | Titik panas 7 hari, keyakinan, FRP | `/api/hotspots` (+ snapshot berlabel) |
| **Open-Meteo** Forecast | Hujan & peluang per jam, hembusan, jarak pandang | Langsung |
| **Copernicus CAMS** via Open-Meteo | PM2.5, PM10, US AQI (model) | Langsung |
| **Copernicus GloFAS** via Open-Meteo | Debit sungai 30 hari + prakiraan 7 hari | Langsung |
| Batas provinsi (ans-4175, MIT) | 34 provinsi, disederhanakan | Statis |

Atribusi **"Sumber: BMKG"** ditampilkan di aplikasi sesuai ketentuan BMKG.

## 💻 Menjalankan lokal

Prasyarat: **Node.js ≥ 20**.

```bash
git clone https://github.com/StyNW7/SiagaAI.git
cd SiagaAI/frontend
npm install
npm run dev        # http://localhost:5173 (frontend + /api lewat bridge Vite)
```

**Tanpa kunci API apa pun, aplikasi tetap berfungsi penuh**: AI memakai Local Reasoner, titik panas memakai feed publik FIRMS, dan akun memakai mode perangkat. Untuk mengaktifkan LLM, salin `.env.example` menjadi `.env` di **root repository**:

| Variabel | Lokasi | Keterangan |
|---|---|---|
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server | LLM utama. Kunci gratis: [Google AI Studio](https://aistudio.google.com/apikey) |
| `GROQ_API_KEY`, `GROQ_MODEL` | Server | Cadangan cepat. Kunci gratis: [console.groq.com](https://console.groq.com/keys) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Server | Cadangan kedua (opsional) |
| `FIRMS_MAP_KEY` | Server | Opsional: NASA FIRMS Area API (tanpa ini memakai feed publik) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Client | Opsional: Auth, sinkronisasi, realtime (anon key memang publik, dilindungi RLS) |
| `VITE_AI_ENDPOINT` | Client | Opsional: arahkan AI ke Supabase Edge Function |

`*_MODEL` boleh dikosongkan; gateway sudah punya daftar model default dan cadangan. **Jangan pernah commit `.env`.**

## 🚀 Deployment

Versi produksi berjalan di **Vercel**: [siagaai.stynw.com](https://siagaai.stynw.com) · status integrasi: [`/api/health`](https://siagaai.stynw.com/api/health).

**Vercel** (gratis, direkomendasikan):

1. Import repository dengan **Root Directory = root repo**. `vercel.json` sudah mengatur install, build, output, rewrite SPA, header keamanan, dan Edge Functions di `api/`.
2. Isi variabel lingkungan di *Settings → Environment Variables* (minimal `GEMINI_API_KEY` dan `GROQ_API_KEY`), lalu **Redeploy**.
3. Buka `/api/health` dan pastikan `"ai"` berisi penyedia yang aktif.

**Supabase** (opsional):

```bash
cd backend
supabase link --project-ref <PROJECT_REF>   # ID proyek dari dashboard Supabase
supabase db push                              # schema + RLS + storage + realtime
supabase functions deploy siaga-ai hotspots   # gateway alternatif (opsional)
```

Jalankan `backend/supabase/seed.sql` sekali di SQL Editor untuk membuat akun demo, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di Vercel.

## 🗂️ Struktur repository

```text
.
├── frontend/              # React PWA
│   ├── public/            # brand, ikon PWA, maskot Ara, batas provinsi, snapshot FIRMS
│   └── src/
│       ├── app/           # router, error boundary
│       ├── components/    # ui/ (pola shadcn), common/ (brand, risk, data-state, Ara)
│       ├── features/      # risk/engine (+ tes), map, ai, alerts, community, story, pwa, …
│       ├── pages/         # landing, dashboard, map, risk, alerts, action plan, family, …
│       ├── services/      # weather, hazards, geo, ai (client, context, local reasoner), supabase
│       ├── hooks/ stores/ data/ lib/ types/
├── api/                   # Vercel Edge Functions (pembungkus tipis backend/core)
├── backend/
│   ├── core/              # handler runtime-agnostic: ai-gateway, hotspots, alerts (+ tes)
│   └── supabase/          # migrations (schema + RLS), Edge Functions, seed
├── ai/                    # kontrak AI (skema, validator), pustaka prompt, desain AI
├── docs/                  # ARCHITECTURE.md, METHODOLOGY.md
├── images/                # logo, gambar README (readme/), dan sumber HTML-nya (source/)
└── vercel.json
```

## ✅ Kualitas & pengujian

```bash
cd frontend
npm run test        # 52 tes Vitest
npm run lint        # ESLint
npm run typecheck   # TypeScript strict
npm run build       # typecheck + build produksi + service worker
```

Cakupan tes otomatis: kurva & kategori skor, redistribusi bobot, skenario karhutla/banjir, batas pengubah paparan, kedekatan & arah angin titik panas, pencocokan provinsi, jendela waktu aman, parser RSS BMKG & CSV FIRMS, jendela Area API FIRMS, level gempa berbasis jarak, validasi request/skema AI, ekstraksi JSON, rate limit, Lingkar Keluarga (kode undangan dan validasi payload), SQL gamifikasi (verifikasi, anti-curang, poin, peringkat), serta Mode Disabilitas (normalisasi nomor HP, tautan WhatsApp, konten langkah darurat, pesan latihan, dan penyaringan tindakan inklusif).

Pengujian manual: semua halaman pada lebar 360–1440 px tanpa *overflow* horizontal, mode gelap/terang, ID/EN, semua state data (loading, sukses, error, snapshot, offline), dan aksesibilitas (*skip link*, fokus terlihat, ARIA, risiko = warna + ikon + teks). Keempat Edge Function diverifikasi lewat builder `@vercel/node`.

## 🔒 Privasi & keamanan

- GPS hanya diakses setelah izin dan **tidak disimpan** kecuali pengguna memilih *Simpan lokasi*.
- Riwayat skor dan laporan menyimpan koordinat yang dibulatkan (±1 km). Tidak ada data medis; profil keluarga hanya berisi kelompok usia dan paparan.
- **Lingkar Keluarga** bersifat sukarela: posisi live dikirim lewat Supabase Realtime dan tidak pernah ditulis ke database; tiap perangkat hanya menyimpan status terakhir yang dilihat, dibulatkan ke ~100 m.
- Foto laporan dikompres dan metadata EXIF/GPS dihapus di perangkat; teks laporan disanitasi.
- Supabase memakai **Row Level Security** di semua tabel milik pengguna, unggahan dibatasi ke folder pemilik, suara dan poin laporan lewat fungsi `SECURITY DEFINER`, dengan batas 10 laporan per 24 jam.
- Preferensi **Mode Disabilitas** & kontak pendamping bersifat sukarela, disimpan hanya di perangkat, dan bisa dihapus. Gateway AI hanya menerima kategori kebutuhan (tanpa nama, nomor, atau diagnosis). Lokasi dikirim ke pendamping hanya saat pengguna menekan tombol.
- Kunci API hanya di server; header keamanan (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) diatur di `vercel.json`.

## ⚠️ Keterbatasan

- Titik panas adalah **deteksi termal satelit**, bukan kebakaran terkonfirmasi.
- PM2.5 berasal dari **model** CAMS (resolusi ±40 km), bukan sensor lokal; GloFAS beresolusi ±5 km dan tidak mencakup drainase kota maupun rob.
- Peta memakai 34 batas provinsi (pra-pemekaran Papua 2022); provinsi baru dipetakan ke provinsi induknya.
- Bobot dan ambang skor adalah **heuristik terdokumentasi** yang belum dikalibrasi dengan data kejadian historis.
- Rate limit gateway bersifat per-instance; skala produksi memerlukan *store* bersama.
- Suara, getar & notifikasi Mode Disabilitas bergantung pada perangkat, browser & izin (getar umumnya hanya Android); peringatan saat aplikasi tertutup masih dalam pengembangan.

## 🧪 Rencana pilot & keberlanjutan

| Tahap | Kegiatan |
|---|---|
| **1** · Bulan 1 | Menstabilkan prototype, memeriksa sumber & status data, menguji kondisi API gagal, merapikan alur inti dan dokumentasi |
| **2** · Bulan 2 | Uji pengguna di enam kota, termasuk penyandang disabilitas dan lansia; menyempurnakan Mode Disabilitas |
| **3** · Bulan 3–4 | Kalibrasi skor dengan data historis bersama calon mitra BPBD/akademisi; evaluasi peringatan keliru & terlewat |
| **4** · Bulan 5–6 | Uji notifikasi, dukungan institusi, dan model pembiayaan; bahasa daerah & kanal WhatsApp/SMS setelah fungsi inti lolos uji |

**Target uji awal:** 60 peserta (±10 per kota), termasuk sedikitnya 12 penyandang disabilitas atau lansia. Indikator keberhasilan:

- ≥ 80% peserta dapat menjelaskan bahaya utama, keterbatasan data, dan satu tindakan yang sesuai;
- ≥ 80% peserta menyelesaikan alur inti tanpa bantuan dalam 3 menit;
- ≥ 70% peserta melaporkan satu tindakan kesiapsiagaan dalam 7 hari.

Syarat sebelum uji lapangan: **nol angka rekaan dan nol saran berbahaya** pada kumpulan kasus uji AI. Angka di atas adalah target, bukan hasil yang sudah dicapai.

**Model bisnis (hipotesis, belum ada transaksi):** informasi keselamatan inti **selalu gratis**.

| Layanan | Biaya | Nilai |
|---|---|---|
| Siaga Publik (B2C) | Gratis | Seluruh fitur inti untuk warga |
| Siaga Plus (B2C) | Rp15.000/bulan | Banyak lokasi, pengingat personal non-darurat, riwayat |
| Siaga Institusi (B2B) | Mulai Rp500.000/bulan | Dashboard banyak lokasi untuk sekolah, kampus, perusahaan |
| Siaga Daerah (B2G) | Kontrak tahunan | Dashboard regional & integrasi data untuk BPBD |
| Kemitraan & API | Sesuai kerja sama | Dukungan CSR/NGO dan data agregat; **data pribadi tidak dijual** |

## 🌏 Dampak & SDGs

| SDG | Kontribusi yang dituju |
|---|---|
| **13.1** Penanganan Perubahan Iklim | Ketahanan & kapasitas adaptasi rumah tangga terhadap karhutla, asap, banjir, dan cuaca ekstrem |
| **13.3** Penanganan Perubahan Iklim | Literasi risiko iklim dan peringatan dini yang berujung pada tindakan dini |
| **11.5** Kota Berkelanjutan | Kesiapsiagaan warga untuk mengurangi dampak bencana |
| **3.9** Kehidupan Sehat | Pemahaman paparan asap dan polusi udara |
| **15** Ekosistem Daratan | Pemantauan titik panas karhutla |

Kontribusi ini adalah **tujuan inovasi yang akan dievaluasi lewat pilot**, bukan dampak yang telah terbukti. Selaras dengan **Kerangka Sendai** (Prioritas 1 & 4) dan inisiatif PBB **Early Warnings for All**.

## 📜 Atribusi & pengungkapan AI

**Open source:** React, React Router, Vite, TypeScript, Tailwind CSS, Radix UI, shadcn/ui (pola komponen), Lucide, MapLibre GL JS, Recharts, TanStack Query, Zustand, React Hook Form, Zod, Sonner, vite-plugin-pwa/Workbox, Supabase JS, Fontsource, class-variance-authority, clsx, tailwind-merge, sharp, Vitest, ESLint, Prettier.

**Data:** BMKG, NASA FIRMS, Open-Meteo (CC BY 4.0) dengan Copernicus CAMS & GloFAS, © OpenStreetMap contributors, OpenFreeMap/CARTO, ans-4175/peta-indonesia-geojson (MIT), Nominatim, BigDataCloud. Statistik bencana 2025: BNPB.

**Pengungkapan AI:** pengembangan repository ini dibantu AI coding assistant **Claude Code (Anthropic)** untuk penulisan kode, dokumentasi, dan pengujian, sebagaimana juga diungkapkan dalam proposal. Seluruh keputusan produk, review, dan pengujian menjadi tanggung jawab tim. Di dalam produk, AI (Gemini/Groq) hanya menjelaskan hasil algoritma.

## 👤 Tim

**Kelompok 33 · AI4SDGs Lab Indonesia 2026** · Mentor: Fathan Nidar

| Peran | Nama | Institusi |
|---|---|---|
| Ketua Tim | Stanley Nathanael Wijaya | BINUS University |
| Anggota | Jovan Diego Benedictus Situngkir | Politeknik Siber dan Sandi Negara (Poltek SSN) |

---

<div align="center">
<sub>SiagaAI adalah platform pendukung keputusan dan <b>tidak menggantikan peringatan atau instruksi resmi</b> dari BMKG, BNPB, BPBD, dan aparat berwenang. Dalam keadaan darurat, hubungi <b>112</b>.</sub>
</div>
