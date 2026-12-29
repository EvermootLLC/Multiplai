// A single line icon vocabulary for keyboard, mouse and touch.
const paths={
 road:'M9 3L3 21M15 3l6 18M12 4v2m0 4v3m0 5v3',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 pause:'M8 5v14M16 5v14',
 fly:'M7 18h11m-9 0 1-3m5 3-1-3M3 7l2 4h3c1-5 9-5 12 0q3 4-1 4H9l-4-4M13 4v3M6 4h14',
 leave:'M3 3h10v4M3 3v18h10v-4M10 12h11m-4-4 4 4-4 4',
 follow:'M4 19h5a3.5 3.5 0 0 0 0-7h-.5a3.5 3.5 0 0 1 0-7H19m-4-3 4 3-4 3',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',
 coin:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M9 12l3-4 3 4-3 4z',
 stations:'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
 talk:'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M7 11h.2 M12 11h.2 M17 11h.2',
 gear:'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11 M13 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 stats:'M4 19V9m5 10V4m6 15v-7m5 7V7',
 car:'M3 16v-5l2-1 2-6h10l2 6 2 1v5z M5 10h14 M5 16v3h2v-3 M17 16v3h2v-3 M7 13h1m8 0h1',
 jobs:'M3 7h18v13H3z M9 7V4h6v3 M3 11l9 3 9-3 M12 12v4',
 shop:'M5 12v9h14v-9M4 4h16l2 6a3 3 0 0 1-5 1 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-1z M10 21v-6h4v6',
 people:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M2 20c0-8 16-8 16 0 M17 5q6 3 0 6 M19 14q3 1 3 6',
 tools:'M4 4l3 1 2 4-2 2-4-2z M8 10l11 11 2-2-11-11 M13 10l3-3 1-3 4-1-1 4-3 1-3 3 M9 14l-6 5 2 2 6-6',
 house:'M2 11L12 3l10 8 M5 9v12h14V9 M10 21v-7h4v7',
 bin:'M3 6h18M9 6V3h6v3 M6 6l1 15h10l1-15M10 10v7m4-7v7',
 jump:'M5 11l7-7 7 7 M12 4v13 M4 20h16',
 run:'M18 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M5 11l3-3 6 1 3 4 4-1 M14 9l-4 6 5 1v6 M10 15l-3 4H2',
 camera:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 close:'M6 6l12 12M6 18L18 6',
 compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 8l-2.6 5.4L8 16l2.6-5.4z',
 check:'M4 12l5 5L20 6'
}
export const icon=k=>'<svg class="qIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
export const loaf='<svg class="loaf" viewBox="0 0 80 64" aria-hidden="true"><ellipse cx="40" cy="53" rx="31" ry="6" fill="#061d27" opacity=".5"/><g transform="rotate(-17 40 34)"><rect x="10" y="24" width="60" height="27" rx="12" fill="#a44324"/><path d="M8 35Q8 11 39 11t33 24q-2 10-31 10T8 35" fill="#ef9141"/><path d="M10 30Q13 10 40 10t30 20q-12 8-31 8t-29-8" fill="#ffc359"/><path d="M24 14q-4 7 4 14m10-16q-3 8 6 16m8-14q0 6 7 12" stroke="#d07427" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M22 15q-2 6 5 13m9-16q-2 8 6 16m8-14q0 6 7 12" stroke="#fff0b8" stroke-width="4" fill="none" stroke-linecap="round"/></g><path d="M9 4v12M3 10h12m54 30v12m-6-6h12" stroke="#fff7bc" stroke-width="3"/></svg>'
