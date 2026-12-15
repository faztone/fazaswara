import { configured, connect, sampleCourses, errorText } from './backend.js';
import { supabaseConfig } from './firebase-config.js';
const $ = s => document.querySelector(s);
const dialog = $('#booking'), form = $('#booking-form');
let courses = configured ? [] : [...sampleCourses], filter = 'Semua';
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function render() {
  const root = $('#courses'), query = $('#search').value.trim().toLowerCase();
  root.replaceChildren();
  const visible = courses.filter(c => c.active && (filter === 'Semua' || c.instrument === filter)
    && (c.title + ' ' + c.instrument + ' ' + c.description).toLowerCase().includes(query));
  visible.forEach(c => {
    const card = make('article', '', 'course-card');
    const art = make('div', '', 'course-image ' + (c.instrument === 'Gitar' ? 'gitar' : 'piano'));
    art.append(make('span', c.instrument, 'chip'));
    const body = make('div', '', 'course-body');
    body.append(make('h3', c.title), make('p', c.description));
    const meta = make('div', '', 'course-meta');
    meta.append(make('span', c.level, 'chip'), make('span', 'Privat', 'chip'));
    const btn = make('button', 'Daftar kelas ↗', 'link-btn');
    btn.type = 'button';
    btn.addEventListener('click', () => openBooking(c.id));
    body.append(meta, btn); card.append(art, body); root.append(card);
  });
  $('#empty').hidden = visible.length > 0;
}
function updateOptions(selected) {
  const select = form.elements.program;
  select.replaceChildren();
  courses.filter(c => c.active).forEach(c => {
    const option = make('option', c.title);
    option.value = c.id;
    select.append(option);
  });
  if (selected) select.value = selected;
}
function locationField() {
  const home = form.elements.metode.value === 'Ke rumah';
  $('#location-label').hidden = !home;
  form.elements.area.required = home;
}
function openBooking(id, mode) {
  form.reset(); updateOptions(id);
  if (mode) form.elements.metode.value = mode;
  locationField(); $('#result').hidden = true;
  if (!form.elements.program.options.length) {
    $('#catalog-status').textContent = 'Belum ada program aktif untuk didaftarkan.';
    location.hash = '#program'; return;
  }
  dialog.showModal();
}
document.querySelectorAll('[data-book], [data-mode]').forEach(btn =>
  btn.addEventListener('click', () => openBooking(null, btn.dataset.mode)));
$('.close').addEventListener('click', () => dialog.close());
form.elements.metode.addEventListener('change', locationField);
form.addEventListener('input', () => { $('#result').hidden = true; });
document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
  filter = btn.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('selected', b === btn));
  render();
}));
$('#search').addEventListener('input', render);
form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('[type=submit]');
  const data = new FormData(form);
  const course = courses.find(c => c.id === data.get('program') && c.active);
  if (!course) {
    $('#result').hidden = false;
    $('#result-text').textContent = 'Program belum tersedia. Muat ulang halaman dan coba lagi.';
    return;
  }
  const booking = { courseId: course.id, nama: data.get('nama').trim(), kontak: data.get('kontak').trim(),
    metode: data.get('metode'), area: data.get('metode') === 'Ke rumah' ? data.get('area').trim() : '',
    catatan: data.get('catatan').trim() };
  if (!booking.nama || !booking.kontak || (booking.metode === 'Ke rumah' && !booking.area)) return;
  if (!/^[+0-9 ()-]{8,20}$/.test(booking.kontak) || booking.kontak.replace(/\D/g, '').length < 8) {
    $('#result').hidden = false;
    $('#result-text').textContent = 'Masukkan nomor WhatsApp yang valid, misalnya 081234567890.';
    return;
  }
  submit.disabled = true;
  $('#result').hidden = false;
  $('#message').hidden = true; $('#copy').hidden = true; $('#whatsapp').hidden = true;
  const status = $('#result-text');
  try {
    if (configured) {
      status.textContent = 'Mengirim pendaftaran…';
      const { db, dbSdk: s } = await connect();
      await s.addDoc(s.collection(db, 'bookings'), { ...booking, status: 'new', createdAt: s.serverTimestamp() });
      status.textContent = 'Pendaftaran berhasil dikirim. Admin akan menghubungi kamu.';
      submit.hidden = true;
    } else {
      status.textContent = 'Mode pratinjau. Pesan belum dikirim ke database.';
      $('#message').value = ['Pendaftaran Faza Music Studio', 'Nama: ' + booking.nama, 'WhatsApp: ' + booking.kontak,
        'Program: ' + course.title, 'Metode: ' + booking.metode, 'Area: ' + booking.area, 'Catatan: ' + booking.catatan].join('\n');
      $('#message').hidden = false; $('#copy').hidden = false;
    }
  } catch (error) { status.textContent = errorText(error); }
  finally { submit.disabled = false; }
});
dialog.addEventListener('close', () => { form.querySelector('[type=submit]').hidden = false; });
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#message').value); $('#result-text').textContent = 'Pesan disalin.'; }
  catch { $('#message').focus(); $('#message').select(); }
});
render();
if (configured) {
  $('#catalog-status').textContent = 'Memuat katalog…';
  connect().then(async ({ db, dbSdk: s }) => {
    s.onSnapshot(s.collection(db, 'courses'), snapshot => {
      courses = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
      $('#catalog-status').textContent = courses.some(c => c.active) ? '' : 'Belum ada program aktif. Admin perlu menambahkan program di dashboard.';
      render();
    }, error => { courses = []; render(); $('#catalog-status').textContent = errorText(error); });
  }).catch(error => { courses = []; render(); $('#catalog-status').textContent = errorText(error); });
} else $('#catalog-status').textContent = 'Pratinjau katalog · Firebase belum terhubung.';

if (supabaseConfig.publishableKey) {
  const endpoint = supabaseConfig.url + '/rest/v1/studio_reviews';
  const headers = { apikey: supabaseConfig.publishableKey, 'Content-Type': 'application/json' };
  const list = $('#review-list'), status = $('#review-status');
  $('#ulasan').hidden = false;
  fetch(endpoint + '?select=name,rating,text&order=created_at.desc&limit=30', { headers })
    .then(async r => {
      if (!r.ok) throw new Error('Gagal memuat ulasan.');
      const rows = await r.json();
      if (!rows.length) list.textContent = 'Belum ada ulasan yang disetujui.';
      rows.forEach(row => {
        const item = make('div', '', 'record'), info = make('div');
        info.append(make('strong', row.name + ' · ' + row.rating + '/5'), make('p', row.text));
        item.append(info); list.append(item);
      });
    }).catch(e => { list.textContent = e.message; });
  $('#review-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form), button = form.querySelector('button');
    button.disabled = true;
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({ name: data.get('name').trim(), rating: Number(data.get('rating')), text: data.get('text').trim() }) });
      if (!r.ok) throw new Error('Ulasan gagal dikirim. Periksa konfigurasi Supabase.');
      form.reset(); status.textContent = 'Ulasan dikirim untuk moderasi.';
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; }
  });
}

// Search from the hero uses the same catalog filters.
const heroSearch = $('#hero-search');
function goToCatalog(query = '', category = 'Semua') {
  $('#search').value = query;
  filter = category;
  document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('selected', b.dataset.filter === category));
  render();
  document.querySelector('#program').scrollIntoView({ behavior: 'smooth' });
}
$('#hero-search-go').addEventListener('click', () => goToCatalog(heroSearch.value.trim()));
heroSearch.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); goToCatalog(heroSearch.value.trim()); }
});
document.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', () => goToCatalog('', b.dataset.quick)));
