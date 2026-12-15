# Faza Music Studio

Website les piano dan gitar privat dengan tema terang. Nama studio masih sementara.

## Menjalankan lokal

Gunakan Node.js 18 atau lebih baru dari folder proyek.

```sh
npm start
```

Buka http://localhost:8000 dan http://localhost:8000/admin. Halaman memakai JavaScript modules sehingga perlu server lokal.

## Struktur backend

| Layanan | Data |
| --- | --- |
| Firebase Authentication | Login admin dengan email dan kata sandi |
| Firestore `courses` | Program, instrumen, deskripsi, level, dan status aktif |
| Firestore `bookings` | Pendaftaran, kontak, metode, area, catatan, dan status |
| Firestore `admins/{uid}` | Izin admin melalui field `enabled` |
| Supabase `studio_reviews` | Ulasan yang menunggu moderasi dan ulasan disetujui |

## Firebase FAZASWARA

1. Buka Firebase project `fazaswara-a1a61`. Di Project settings → Your apps, daftarkan Web App jika belum ada.
2. Salin nilai konfigurasi Web App ke `firebase-config.js`, terutama `apiKey` dan `appId`. Pastikan `projectId` tetap `fazaswara-a1a61`.
3. Aktifkan Authentication → Email/Password dan buat Firestore Database.
4. Buat akun admin di Authentication → Users. Salin UID akun tersebut.
5. Di Firestore, buat dokumen `admins/{UID}` dengan field boolean `enabled` bernilai `true`. Buat dokumen melalui Firebase Console.
6. Tinjau aturan yang sudah ada di project. Jika project sudah dipakai aplikasi lain, gabungkan aturan secara hati-hati sebelum deploy. Berkas `firestore.rules` di sini ditujukan untuk database studio yang terpisah.
7. Setelah login Firebase CLI dengan akun yang berizin, jalankan perintah berikut untuk project ini.

```sh
npx firebase-tools deploy --only firestore:rules --project fazaswara-a1a61
npm run build
npx firebase-tools deploy --only hosting --project fazaswara-a1a61
```

Deploy Hosting mengganti versi situs Hosting pada target default project tersebut. Periksa situs yang sudah ada sebelum menjalankan deploy. Jika memakai hosting lain, atur target Hosting tersendiri terlebih dahulu.

Setelah login admin, tambahkan program Piano dan Gitar lewat dashboard. Pendaftaran akan muncul di dashboard dengan status Baru, Diproses, Selesai, atau Dibatalkan. Pengunjung tidak dapat membaca data pendaftaran melalui aturan yang disertakan.

## Supabase FAZASWARA

1. Buka project `hydfkaxaqylqiugulcct`.
2. Jalankan `supabase/studio_reviews.sql` di SQL Editor.
3. Isi `supabaseConfig.publishableKey` di `firebase-config.js` dengan publishable key atau legacy anon key project tersebut. Jangan gunakan secret key atau service role key di browser.
4. Ulasan tampil setelah kolom `approved` diubah menjadi `true` melalui Table Editor. Formulir ulasan muncul setelah key diisi.

## Kondisi pratinjau

Tanpa konfigurasi Firebase, katalog menampilkan contoh lokal. Pendaftaran hanya menyiapkan pesan untuk disalin dan tidak tersimpan. Login admin memerlukan Firebase yang sudah dikonfigurasi.

Pendaftaran dan ulasan publik memerlukan perlindungan spam sebelum menerima trafik besar, misalnya App Check serta pembatasan permintaan melalui backend terkelola. Belum ada pembayaran otomatis atau penjadwalan otomatis.


## Alur GitHub → Firebase

- Semua kode, kurikulum, dan Firestore Rules disimpan di GitHub.
- Pull request menjalankan build dan pemeriksaan. Push ke `main` menjalankan build dan deploy Firebase Hosting serta Firestore Rules bila identitas deploy sudah dikonfigurasi.
- Domain tetap https://fazaswara-a1a61.web.app/ . Firebase Hosting melayani file web pada domain ini, Authentication dan Firestore menangani akun serta data.
- Tidak ada deployment ke GitHub Pages.

### Konfigurasi CI satu kali

Siapkan identitas Workload Identity Federation yang dibatasi ke repository `faztone/fazaswara` dan branch `main`, beserta service account dengan izin deploy Hosting dan Rules yang disetujui pemilik project. Di GitHub Settings → Secrets and variables → Actions → Variables, isi `FIREBASE_WIF_PROVIDER` dengan nama resource provider dan `FIREBASE_DEPLOY_SERVICE_ACCOUNT` dengan email service account. Tidak perlu menyimpan private key di GitHub.

Sebelum kedua variabel tersedia, workflow hanya membangun dan menguji. Periksa tab Actions untuk status deploy. Workflow dapat dijalankan ulang melalui Run workflow pada branch main.
