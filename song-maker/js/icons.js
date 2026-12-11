// Small line drawings of instruments that have no emoji of their own.
// Each is the inside of a 24x24 SVG, drawn with the current text colour.
window.SM = window.SM || {};

SM.ICONS = {
  organ: '<path d="M3 21h18M5 21V9m3.5 12V5M12 21V3m3.5 18V5M19 21V9"/><path d="M5 9l-1-1M19 9l1-1"/>',
  xylophone: '<rect x="3" y="5" width="3" height="12" rx="1"/><rect x="7.5" y="6" width="3" height="10" rx="1"/><rect x="12" y="7" width="3" height="8" rx="1"/><rect x="16.5" y="8" width="3" height="6" rx="1"/><path d="M14 21l6-5"/><circle cx="20.5" cy="15.5" r="1.5"/>',
  kalimba: '<rect x="3" y="7" width="18" height="14" rx="4"/><path d="M7 3v9M10 3v11M12 3v12M14 3v11M17 3v9"/><circle cx="12" cy="17.5" r="1.5"/>',
  steelpan: '<ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9v6c0 2.2 4 4 9 4s9-1.8 9-4V9"/><circle cx="9" cy="8.5" r="1.2"/><circle cx="14.5" cy="8" r="1.2"/><circle cx="12" cy="10.5" r="1"/>',
  harp: '<path d="M5 21V4c5 0 9 3 13 9l2 3H6"/><path d="M8 7v9M11 8v8M14 10v6M17 13v3"/>',
  flute: '<path d="M2 17L22 7"/><path d="M2 17l1.5 2L23 9l-1-2"/><circle cx="8" cy="13.4" r=".9"/><circle cx="11.5" cy="11.6" r=".9"/><circle cx="15" cy="9.8" r=".9"/><circle cx="18.2" cy="8.2" r=".9"/>',
  clarinet: '<path d="M10 2h4l-.5 2h-3z"/><path d="M10.5 4h3v13h-3z"/><path d="M10.5 17l-2 4h7l-2-4"/><circle cx="12" cy="8" r=".8"/><circle cx="12" cy="11" r=".8"/><circle cx="12" cy="14" r=".8"/>',
  bassoon: '<path d="M10 22V5a2 2 0 0 1 4 0v17z"/><path d="M10 10H7a2 2 0 0 0-2 2v1"/><path d="M14 4l3-2"/><circle cx="12" cy="9" r=".8"/><circle cx="12" cy="13" r=".8"/><circle cx="12" cy="17" r=".8"/>',
  trombone: '<path d="M2 9h16a2 2 0 0 1 0 4H6"/><path d="M6 13v2h14"/><path d="M2 9l-0 0M18 6l4-2v10l-4-2"/><path d="M4 9v4"/>',
  horn: '<circle cx="11" cy="12" r="6"/><circle cx="11" cy="12" r="3"/><path d="M17 12h2l3-4v10l-3-4"/><path d="M5 12H2"/>',
  tuba: '<path d="M9 22V9a3 3 0 0 1 6 0v13z"/><path d="M6 4h12l-3 5H9z"/><path d="M15 13h3M15 16h3"/><path d="M9 18H6"/>',
  cymbal: '<ellipse cx="12" cy="9" rx="9" ry="2.5"/><circle cx="12" cy="8.5" r="1"/><path d="M12 11.5V22M8 22h8"/>',
  hihat: '<ellipse cx="12" cy="6" rx="8" ry="2"/><ellipse cx="12" cy="10" rx="8" ry="2"/><path d="M12 12v10M8 22h8M12 3v1"/>',
  triangle: '<path d="M12 3L3 19h15"/><path d="M12 3l7.5 13"/><path d="M15 21l6-4"/>',
  tambourine: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5.5"/><rect x="10.5" y="2.5" width="3" height="2" rx=".5"/><rect x="10.5" y="19.5" width="3" height="2" rx=".5"/><rect x="2.5" y="10.5" width="2" height="3" rx=".5"/><rect x="19.5" y="10.5" width="2" height="3" rx=".5"/>',
  cowbell: '<path d="M8 4h8l3 15H5z"/><path d="M10 4V2h4v2"/><path d="M5 19h14"/>',
  woodblock: '<rect x="3" y="8" width="18" height="9" rx="2"/><path d="M6 12.5h12"/><path d="M15 3l4 4"/><circle cx="19.5" cy="7.5" r="1.3"/>',
  synth: '<rect x="2" y="7" width="20" height="13" rx="2"/><path d="M6 7v8M10 7v8M14 7v8M18 7v8"/><circle cx="6" cy="4" r="1"/><circle cx="12" cy="4" r="1"/><circle cx="18" cy="4" r="1"/>',
};

// Fill an element with an instrument's picture: an emoji, or "svg:name" for one of the drawings above.
SM.renderIcon = function (el, icon) {
  el.textContent = '';
  if (icon && icon.startsWith('svg:') && SM.ICONS[icon.slice(4)]) {
    el.innerHTML = '<svg class="svg-icon" viewBox="0 0 24 24" aria-hidden="true">' + SM.ICONS[icon.slice(4)] + '</svg>';
  } else {
    el.textContent = icon || '';
  }
};
