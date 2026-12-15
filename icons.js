const paths = {
  music:'M9 18V5l11-2v13 M9 8l11-2 M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  search:'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13 M16 16l5 5',
  arrow:'M5 12h14 M14 7l5 5-5 5',
  chevron:'M9 18l6-6-6-6',
  down:'M6 9l6 6 6-6',
  piano:'M3 5h18v14H3z M8 5v9 M12 5v9 M16 5v9 M6 14v5 M10 14v5 M14 14v5 M18 14v5',
  guitar:'M14 7l5-5 3 3-5 5 M14 7l3 3 M13 9c-2-2-5-2-6 0-1 2 0 3-2 4-3 2-3 5-1 7s5 2 7-1c1-2 2-1 4-2 2-1 2-4 0-6 M8 16a1.5 1.5 0 1 0 0 .1',
  video:'M3 6h13v12H3z M16 10l5-3v10l-5-3',
  home:'M3 10l9-7 9 7 M5 9v12h14V9 M9 21v-8h6v8',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  book:'M3 5h6a4 4 0 0 1 4 4v12a4 4 0 0 0-4-3H3z M13 9a4 4 0 0 1 4-4h4v13h-4a4 4 0 0 0-4 3',
  award:'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10 M8 13l-2 8 6-3 6 3-2-8',
  check:'M4 12l5 5L20 6',
  checklist:'M9 5h11 M9 12h11 M9 19h11 M3 5l1 1 2-2 M3 12l1 1 2-2 M3 19l1 1 2-2',
  chart:'M4 20V4 M4 20h17 M8 15l4-5 4 2 5-7',
  calendar:'M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18',
  file:'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  message:'M4 4h16v12H9l-5 4z M8 8h8 M8 12h6',
  clipboard:'M8 5H5v16h14V5h-3 M9 3h6v4H9z M8 12h8 M8 16h6',
  user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2',
  logout:'M10 4H4v16h6 M14 8l4 4-4 4 M8 12h12',
  menu:'M3 6h18 M3 12h18 M3 18h18',
  close:'M6 6l12 12 M18 6L6 18',
  spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 6v6l4 3'
};
export function icon(name, size = 20) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('width',size); svg.setAttribute('height',size);
  svg.setAttribute('fill','none'); svg.setAttribute('stroke','currentColor');
  svg.setAttribute('stroke-width','1.65'); svg.setAttribute('stroke-linecap','round');
  svg.setAttribute('stroke-linejoin','round'); svg.setAttribute('aria-hidden','true');
  svg.classList.add('ui-icon');
  const path = document.createElementNS(ns,'path');
  path.setAttribute('d',paths[name] || paths.music); svg.append(path); return svg;
}
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => {
    if (!el.querySelector('svg')) el.prepend(icon(el.dataset.icon, Number(el.dataset.size) || 18));
  });
}
