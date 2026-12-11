/* Shared icon set for the Barry website and dashboard. */
(() => {
  const I = {
    home: '<path d="M3 10.5 10 4l7 6.5V17a1 1 0 0 1-1 1h-3.5v-5h-5v5H4a1 1 0 0 1-1-1z"/>',
    feed: '<path d="M4 15a1 1 0 1 0 0 .01M4 9a7 7 0 0 1 7 7M4 4a12 12 0 0 1 12 12"/>',
    trail: '<circle cx="5" cy="5" r="1.6"/><circle cx="5" cy="15" r="1.6"/><path d="M5 6.6v6.8M9 5h7M9 10h7M9 15h7"/>',
    people: '<circle cx="7.5" cy="7" r="2.6"/><path d="M2.8 16.5c.6-2.6 2.4-4 4.7-4s4.1 1.4 4.7 4"/><circle cx="14" cy="7.8" r="2"/><path d="M13.6 12.3c1.9 0 3.3 1.2 3.7 3.4"/>',
    plug: '<path d="M7 3v4M13 3v4M5 7h10v3a5 5 0 0 1-10 0zM10 15v3"/>',
    gear: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M4.9 15.1l1.4-1.4M13.7 6.3l1.4-1.4"/>',
    help: '<circle cx="10" cy="10" r="7"/><path d="M8 8a2 2 0 1 1 2.9 1.8c-.6.3-.9.8-.9 1.4v.3M10 14h.01"/>',
    logout: '<path d="M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M12 6.5 15.5 10 12 13.5M15.5 10H8"/>',
    coins: '<ellipse cx="10" cy="5.5" rx="6" ry="2.5"/><path d="M4 5.5v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5.5M4 10v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V10"/>',
    share: '<circle cx="14.5" cy="5" r="2"/><circle cx="5.5" cy="10" r="2"/><circle cx="14.5" cy="15" r="2"/><path d="m7.3 9 5.4-3M7.3 11l5.4 3"/>',
    chevron: '<path d="m7.5 5 5 5-5 5"/>',
    down: '<path d="m5 7.5 5 5 5-5"/>',
    updown: '<path d="m7 8 3-3 3 3M7 12l3 3 3-3"/>',
    arrow: '<path d="M4 10h12M11 5l5 5-5 5"/>',
    back: '<path d="M16 10H4M9 5l-5 5 5 5"/>',
    out: '<path d="M7 13 14 6M8 6h6v6"/>',
    check: '<path d="m4.5 10.5 3.5 3.5 7.5-8"/>',
    x: '<path d="m5 5 10 10M15 5 5 15"/>',
    plus: '<path d="M10 4.5v11M4.5 10h11"/>',
    download: '<path d="M10 3v10M5.5 8.5 10 13l4.5-4.5M4 16.5h12"/>',
    upload: '<path d="M10 13V3M5.5 7.5 10 3l4.5 4.5M4 16.5h12"/>',
    cube: '<path d="M10 2.8 16.5 6.4v7.2L10 17.2 3.5 13.6V6.4zM3.5 6.4 10 10l6.5-3.6M10 10v7.2"/>',
    file: '<path d="M5 2.8h6.5L15 6.3v10.9H5zM11.5 2.8v3.5H15"/>',
    folder: '<path d="M2.8 5.5a1 1 0 0 1 1-1h4l1.7 1.8h6.7a1 1 0 0 1 1 1v8.2a1 1 0 0 1-1 1H3.8a1 1 0 0 1-1-1z"/>',
    map: '<path d="M2.8 5 7.5 3l5 2 4.7-2v12l-4.7 2-5-2-4.7 2zM7.5 3v12M12.5 5v12"/>',
    doc: '<path d="M5 2.8h10v14.4H5zM8 7h4M8 10h4M8 13h2.5"/>',
    shield: '<path d="M10 2.8 16 5v5c0 3.6-2.6 6.2-6 7.2-3.4-1-6-3.6-6-7.2V5z"/><path d="m7.4 10 1.8 1.8 3.5-3.6"/>',
    fields: '<path d="M3 5h14M3 10h14M3 15h9"/><circle cx="15.5" cy="15" r="1.5"/>',
    alert: '<path d="M10 3 17.5 16h-15z"/><path d="M10 8.5v3.5M10 14.2v.1"/>',
    book: '<path d="M3.5 4.5c2.5-1 4.5-1 6.5.5 2-1.5 4-1.5 6.5-.5v11c-2.5-1-4.5-1-6.5.5-2-1.5-4-1.5-6.5-.5zM10 5v11"/>',
    clock: '<circle cx="10" cy="10" r="6.8"/><path d="M10 6.5V10l2.4 1.6"/>',
    ticket: '<path d="M3 6.5h14v2a1.5 1.5 0 0 0 0 3v2H3v-2a1.5 1.5 0 0 0 0-3z"/><path d="M8 6.5v7" stroke-dasharray="1.5 1.5"/>',
    hourglass: '<path d="M6 3h8M6 17h8M6.5 3c0 4 7 4 7 7s-7 3-7 7M13.5 3c0 4-7 4-7 7s7 3 7 7"/>',
    play: '<path d="M7.5 5.5v9l7-4.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5v10M13 5v10"/>',
    person: '<circle cx="10" cy="7" r="3"/><path d="M4.5 17c.7-3 2.8-4.6 5.5-4.6s4.8 1.6 5.5 4.6"/>',
    branch: '<circle cx="5.5" cy="4.5" r="1.7"/><circle cx="5.5" cy="15.5" r="1.7"/><circle cx="14.5" cy="9" r="1.7"/><path d="M5.5 6.2v7.6M5.5 11c0-1.6 1.2-2 3-2h4.3"/>',
    eyeoff: '<path d="M3 3l14 14M8.3 8.4a2.4 2.4 0 0 0 3.3 3.3M5.6 5.8C4.2 6.8 3.1 8.2 2.5 10c1.4 3.9 4.4 6 7.5 6 1.4 0 2.8-.4 4-1.2M11 4.1c3 .4 5.4 2.6 6.5 5.9-.4 1.1-.9 2-1.6 2.9"/>',
    scale: '<path d="M10 3v14M6 17h8M4 6h12M4 6l-2 5h4zM16 6l-2 5h4z"/>',
    spark: '<path d="M10 2.5v4M10 13.5v4M2.5 10h4M13.5 10h4M4.7 4.7l2.8 2.8M12.5 12.5l2.8 2.8M15.3 4.7l-2.8 2.8M7.5 12.5l-2.8 2.8"/>',
    agent: '<rect x="4" y="6" width="12" height="9" rx="2.5"/><path d="M10 3v3M7.5 10.5v.5M12.5 10.5v.5M2.5 10v2M17.5 10v2"/>',
    flag: '<circle cx="10" cy="10" r="7.2" fill="currentColor" stroke="none"/><path d="M10 6.2v4.6M10 13.4v.2" stroke="#fff" stroke-width="2"/>',
    capture: '<circle cx="10" cy="10" r="7.2" fill="currentColor" stroke="none"/><path d="M6.8 10.2 9 12.4l4.4-4.6" stroke="#fff" stroke-width="1.8"/>',
    blueprint: '<rect x="3" y="3" width="14" height="14" rx="4"/><path d="M10 6.5v7M7 8.5h6M7 11.5h6"/>',
    lock: '<circle cx="10" cy="10" r="7.2" fill="currentColor" stroke="none"/><rect x="7.2" y="9.4" width="5.6" height="4.2" rx="1" stroke="#fff" stroke-width="1.4"/><path d="M8.3 9.4V8.2a1.7 1.7 0 0 1 3.4 0v1.2" stroke="#fff" stroke-width="1.4"/>'
  };
  const icon = (n, size = 18, extra = "") =>
    `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${I[n] || ""}</svg>`;

  // Barry module glyphs: soft rounded tile, one inner mark per module
  const T = '<rect x="2.5" y="2.5" width="28" height="28" rx="9"/>';
  const MOD = {
    blueprint: T + '<path d="M16.5 9.5v14M11.5 13h10M11.5 20h10"/>',
    process: T + '<path d="M10.5 23v-7M16.5 23V10M22.5 23v-4"/>',
    environment: T + '<path d="M16.5 9.5 22 12.7v6.6l-5.5 3.2-5.5-3.2v-6.6zM11 12.7l5.5 3.2 5.5-3.2M16.5 15.9v6.6"/>',
    agents: T + '<path d="m16.5 10.5 6 6-6 6-6-6z" fill="currentColor" stroke="none"/>',
    observe: T + '<circle cx="16.5" cy="16.5" r="5"/><circle cx="16.5" cy="16.5" r="1.6" fill="currentColor"/>',
    aop: T + '<path d="M11 11.5h11M11 16.5h11M11 21.5h6"/>',
    run: T + '<path d="M13.5 11v11l8.5-5.5z" fill="currentColor" stroke="none"/>',
    security: T + '<path d="M16.5 9.5 22 11.6v4.6c0 3.4-2.4 5.8-5.5 6.8-3.1-1-5.5-3.4-5.5-6.8v-4.6z"/>',
    frame: T
  };
  const mod = (n, cls = "bicon") => `<svg class="${cls}" viewBox="0 0 33 33" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${MOD[n]}</svg>`;

  window.BARRY_ICONS = { icon, mod };
})();
