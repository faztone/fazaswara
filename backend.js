import { firebaseConfig } from './firebase-config.js';
export const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.appId);
const connections = new Map();
export function connect(scope = 'student') {
  if (!configured) return Promise.reject(new Error('Konfigurasi Firebase belum diisi.'));
  if (!connections.has(scope)) connections.set(scope, (async () => {
    const base = 'https://www.gstatic.com/firebasejs/13.5.1/';
    const [appSdk, authSdk, dbSdk] = await Promise.all([
      import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')
    ]);
    const app = scope === 'admin' ? appSdk.initializeApp(firebaseConfig, 'fazaswara-admin') : appSdk.initializeApp(firebaseConfig);
    return { auth: authSdk.getAuth(app), db: dbSdk.getFirestore(app), authSdk, dbSdk };
  })().catch(error => { connections.delete(scope); throw error; }));
  return connections.get(scope);
}
export const sampleCourses = [
  { id: 'piano', title: 'Les Piano', instrument: 'Piano', description: 'Belajar dasar piano, membaca notasi, akor, dan memainkan lagu favorit.', level: 'Pemula – Lanjutan', active: true },
  { id: 'gitar', title: 'Les Gitar', instrument: 'Gitar', description: 'Pelajari posisi dasar, akor, strumming, dan cara mengiringi lagu.', level: 'Pemula – Lanjutan', active: true },
  { id: 'technology', title: 'Music Technology', instrument: 'Music Technology', description: 'Belajar DAW, audio digital, rekaman, MIDI, dan alur produksi musik.', level: 'Pemula – Lanjutan', active: true }
];
export function errorText(error) {
  const messages = {
    'permission-denied': 'Akses ditolak. Periksa izin admin dan Firestore Rules.',
    'firestore/permission-denied': 'Akses ditolak. Periksa Firestore Rules.',
    'auth/invalid-credential': 'Email atau kata sandi salah.',
    'auth/wrong-password': 'Email atau kata sandi salah.',
    'auth/user-not-found': 'Akun belum terdaftar. Pilih Daftar murid.',
    'auth/email-already-in-use': 'Email sudah terdaftar. Silakan sign in.',
    'auth/weak-password': 'Gunakan kata sandi minimal 6 karakter.',
    'auth/invalid-email': 'Alamat email tidak valid.',
    'auth/network-request-failed': 'Koneksi gagal. Periksa internet dan coba lagi.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
    'auth/operation-not-allowed': 'Aktifkan Email/Password di Firebase Authentication.'
  };
  return messages[error.code] || error.message || 'Terjadi kesalahan. Coba lagi.';
}
