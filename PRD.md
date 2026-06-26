# Product Requirements Document (PRD)
## Sistem Try Out CBT TPA Magang Pertamina Hulu Rokan (PHR)

---

### 1. Ringkasan Proyek
[cite_start]Pengembangan sistem Computer Based Test (CBT) berbasis web untuk pelaksanaan Try Out Tes Potensi Akademik (TPA) seleksi magang Pertamina Hulu Rokan[cite: 184]. [cite_start]Sistem dirancang untuk menggantikan purwarupa statis menjadi aplikasi full-stack yang aman, anti-kecurangan, dan mampu mengelola data secara dinamis[cite: 185].

### 2. Spesifikasi Teknologi (Tech Stack)
* [cite_start]**Framework Utama:** Next.js (App Router) untuk Frontend dan Backend API[cite: 186].
* [cite_start]**Database Utama:** MySQL (Berjalan di Laragon untuk tahap pengembangan lokal)[cite: 187].
* [cite_start]**Database ORM:** Prisma Client untuk kemudahan dan keamanan interaksi skema database[cite: 188].
* [cite_start]**Styling & UI:** Tailwind CSS dikombinasikan dengan Shadcn UI untuk komponen siap pakai yang modern[cite: 189].
* [cite_start]**Layanan Email:** Resend terintegrasi dengan React Email untuk mengirimkan akses login dan jadwal otomatis secara profesional[cite: 190].
* [cite_start]**Deployment:** Vercel untuk performa hosting maksimal dan gratis[cite: 191].

---

### 3. Fitur Utama Pengguna (User Features)

#### A. Portal Peserta (Participant Area)
* [cite_start]**Autentikasi Aman:** Peserta masuk menggunakan email/nomor pendaftaran yang telah terdaftar[cite: 192]. [cite_start]Sistem menerapkan Multiple Login Prevention untuk mencegah akun dipakai di dua perangkat berbeda[cite: 193].
* [cite_start]**Penyimpanan Otomatis (Auto-Save):** Setiap klik pada opsi jawaban langsung dikirim dan disimpan ke MySQL di latar belakang[cite: 194]. [cite_start]Jika terjadi gangguan jaringan, peserta tidak akan kehilangan progres[cite: 195].
* [cite_start]**Waktu Berbasis Server:** Validasi hitung mundur dilakukan oleh server untuk mencegah peserta memanipulasi jam di komputer lokal[cite: 196].

#### B. Panel Admin (Admin Dashboard)
* [cite_start]**Manajemen Bank Soal:** Admin dapat menambah, mengedit, atau menghapus soal beserta opsi jawabannya[cite: 197].
* [cite_start]**Import Massal:** Fasilitas unggah bank soal dari format Excel (.xlsx) atau CSV untuk efisiensi[cite: 198].
* [cite_start]**Live Monitor:** Dasbor yang menampilkan peserta yang sedang mengerjakan ujian secara langsung beserta progres pengisian soal[cite: 199].
* [cite_start]**Ekspor Laporan:** Mengunduh hasil nilai peserta dalam format PDF/Excel untuk laporan ke pihak manajemen PHR[cite: 200].

---

### 4. Sistem Keamanan & Proctoring
* [cite_start]**Pendeteksi Tab (Visibility API):** Sistem mendeteksi dan memperingatkan peserta jika mereka membuka tab baru, aplikasi lain, atau meminimalisir jendela browser[cite: 201].
* [cite_start]**Pembatasan UI:** Fitur klik kanan, blok teks, copy-paste, dan pintasan developer tools akan dinonaktifkan sepenuhnya[cite: 202].
* [cite_start]**Webcam Snapshot:** Sistem meminta izin webcam dan akan mengambil foto secara berkala, menyimpannya di server sebagai bukti audit jika dicurigai ada kecurangan[cite: 203].

---

### 5. Aturan Penilaian & Kelulusan
[cite_start]Sistem menggunakan pembobotan berbasis tingkat kesulitan dan relevansi, tanpa menerapkan sistem nilai minus[cite: 204].

| Kategori Soal | Jumlah Soal | Poin per Benar | Total Poin Maksimal |
| :--- | :--- | :--- | :--- |
| **Numerik** | [cite_start]20 [cite: 206] | [cite_start]1.5 [cite: 206] | [cite_start]30 [cite: 206] |
| **Penalaran Logis** | [cite_start]20 [cite: 207] | [cite_start]1.5 [cite: 207] | [cite_start]30 [cite: 207] |
| **Spasial / Ruang** | [cite_start]20 [cite: 208] | [cite_start]1.0 [cite: 208] | [cite_start]20 [cite: 208] |
| **Verbal & B. Inggris** | [cite_start]20 [cite: 209] | [cite_start]1.0 [cite: 209] | [cite_start]20 [cite: 209] |
| **Ms. Office & Email** | [cite_start]20 [cite: 210] | [cite_start]1.0 [cite: 210] | [cite_start]20 [cite: 210] |

> **Ketentuan Kalkulasi:**
> [cite_start]Total skor maksimal adalah 120 poin[cite: 211]. [cite_start]Setelah dikumpulkan, skor ini akan dikonversikan oleh server menjadi skala 100[cite: 211]. [cite_start]Batas nilai kelulusan (Passing Grade) ditetapkan pada skor 65/100[cite: 212].

---

### Catatan Implementasi Database (Prisma + MySQL)
[cite_start]Karena Anda mengubah basis data ke MySQL, konfigurasi awal pada berkas `schema.prisma` Anda nantinya hanya perlu diubah pada bagian provider menjadi seperti ini[cite: 213]:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}