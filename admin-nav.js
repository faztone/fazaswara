export const adminPages = {
  overview: { path:'/admin/', title:'Ringkasan', description:'Pantau kegiatan studio dari sini.', icon:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z' },
  approvals: { path:'/admin/persetujuan-murid/', title:'Persetujuan akun', description:'Kelola permohonan akun murid yang menunggu keputusan.', icon:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M16 11l2 2 4-5' },
  bookings: { path:'/admin/pendaftaran-les/', title:'Pendaftaran les', description:'Pantau dan perbarui status permintaan kelas.', icon:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4' },
  courses: { path:'/admin/program/', title:'Program les', description:'Kelola katalog program piano dan gitar.', icon:'M3 6l9-3 9 3v12l-9 3-9-3z M12 9v12 M3 6l9 3 9-3' },
  students: { path:'/admin/murid/', title:'Data murid', description:'Lihat murid terdaftar dan kelola grade awal.', icon:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 7a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-4' },
  learning: { path:'/admin/pembelajaran/', title:'Pembelajaran & ujian', description:'Atur tugas, jadwal, feedback, dan hasil ujian murid.', icon:'M4 4h7a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4z M14 7a3 3 0 0 1 3-3h3v14h-3a3 3 0 0 0-3 3' },
  songs: { path:'/admin/lagu/', title:'Perpustakaan lagu', description:'Kelola referensi lagu berdasarkan instrumen dan grade.', icon:'M9 18V5l11-2v13 M9 8l11-2 M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6' }
};
function pageFromLocation() {
  const path = location.pathname.replace(/\/+$/, '') + '/';
  return Object.keys(adminPages).find(key => adminPages[key].path === path) || 'overview';
}
function displayPage(key) {
  const page = adminPages[key];
  document.querySelectorAll('[data-admin-page]').forEach(section => { section.hidden = section.dataset.adminPage !== key; });
  document.querySelectorAll('#admin-nav [data-admin-route]').forEach(link => {
    if (link.dataset.adminRoute === key) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('#admin-page-title').textContent = page.title;
  document.querySelector('#admin-page-description').textContent = page.description;
  const current = document.querySelector('#admin-menu-current');
  if (current) current.textContent = page.title;
  document.title = page.title + ' · FAZASWARA';
  document.dispatchEvent(new CustomEvent('admin:page', { detail:key }));
}
export function showAdminPage(key) {
  if (!adminPages[key]) return;
  if (location.pathname !== adminPages[key].path) history.pushState({}, '', adminPages[key].path);
  displayPage(key);
  const menu = document.querySelector('#admin-menu');
  if (menu && window.matchMedia('(max-width: 1100px)').matches) menu.open = false;
  window.scrollTo({ top:0, behavior:'instant' });
}
if (typeof document !== 'undefined') {
  const ns = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('#admin-nav [data-admin-route]').forEach(link => {
    const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',adminPages[link.dataset.adminRoute].icon); svg.append(path); link.prepend(svg);
  });
  const menu = document.querySelector('#admin-menu');
  if (menu && window.matchMedia('(max-width: 1100px)').matches) menu.open = false;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-admin-route]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); showAdminPage(link.dataset.adminRoute);
  });
  window.addEventListener('popstate', () => displayPage(pageFromLocation()));
  displayPage(pageFromLocation());
}
