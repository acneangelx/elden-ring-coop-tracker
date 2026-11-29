/* Crisp monochrome SVG icon registry for Elden Ring Live Tracker (zero emojis). */
(function () {
  "use strict";

  window.CAT_SVG = {
    grace:
      '<path d="M12 2.5c.8 3.2 2.1 5.1 5 6.2-2.9 1.1-4.2 3-5 6.3-.8-3.3-2.1-5.2-5-6.3 2.9-1.1 4.2-3 5-6.2Z" fill="currentColor" fill-opacity="0.22"/>' +
      '<path d="M12 16v5"/><path d="M7 20.5c1.5-1.1 3.2-1.5 5-1.5s3.5.4 5 1.5"/>' +
      '<circle cx="12" cy="8.7" r="1.2" fill="currentColor" stroke="none"/>',
    boss:
      '<path d="M5.5 11.5a6.5 6.5 0 0 1 13 0c0 2.5-1.3 4.3-2.8 5.2V19a1.5 1.5 0 0 1-1.5 1.5h-4.4A1.5 1.5 0 0 1 8.3 19v-2.3C6.8 15.8 5.5 14 5.5 11.5Z"/>' +
      '<circle cx="9.6" cy="11.5" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="14.4" cy="11.5" r="1.2" fill="currentColor" stroke="none"/>' +
      '<path d="M10.5 16.5v3.5M13.5 16.5v3.5M12 14l-.9 1.5h1.8L12 14Z"/>',
    loc_dungeon:
      '<path d="M3.5 20.5h17"/><path d="M5 20.5v-8a7 7 0 0 1 14 0v8"/>' +
      '<path d="M8.5 20.5v-7.2a3.5 3.5 0 0 1 7 0v7.2" fill="currentColor" fill-opacity="0.2"/>' +
      '<path d="M12 5.5v2M7 8l1.2 1.2M17 8l-1.2 1.2"/>',
    loc_ruins:
      '<path d="M4 20.5h16"/><path d="M6.5 20.5V7.5M10 20.5V10.5M14.5 20.5V6M18 20.5V12"/>' +
      '<path d="M5.5 7.5h6M13.5 6h5.5"/><path d="M8 10.5h8.5"/>',
    loc_church:
      '<path d="M12 2.5v4.5M9.5 4.8h5"/><path d="M12 7 5.5 12v8.5h13V12L12 7Z"/>' +
      '<path d="M10 20.5v-4.5a2 2 0 0 1 4 0v4.5"/><circle cx="12" cy="11.3" r="1" fill="currentColor" stroke="none"/>',
    loc_evergaol:
      '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5" stroke-dasharray="3 2.2"/>' +
      '<circle cx="12" cy="12" r="1.8" fill="currentColor"/>',
    loc_poi:
      '<path d="M5 20.5v-9h14v9"/><path d="M5 11.5V6h2.8v2.2h2.7V6h3v2.2h2.7V6H19v5.5"/>' +
      '<path d="M9.8 20.5v-4.3a2.2 2.2 0 0 1 4.4 0v4.3"/><path d="M3.5 20.5h17"/>',
    npc:
      '<circle cx="12" cy="7.5" r="3.4"/><path d="M5.5 20.5a6.5 6.5 0 0 1 13 0"/>' +
      '<path d="M8.5 7c1-2.5 6-2.5 7 0"/>',
    merchant:
      '<path d="M12 4v16"/><path d="M6 7h12"/><path d="M6 7 3.8 12.5a2.4 2.4 0 0 0 4.4 0L6 7Z"/>' +
      '<path d="M18 7l-2.2 5.5a2.4 2.4 0 0 0 4.4 0L18 7Z"/><path d="M8 20h8"/>',
    weapon:
      '<path d="M19.5 4.5 17 9.8l-7.2 7.2-2.8-2.8 7.2-7.2L19.5 4.5Z"/>' +
      '<path d="m6.2 13.4 4.4 4.4"/><path d="m8.2 15.8-3.7 3.7"/>',
    shield:
      '<path d="M12 3.2 5 6.2v5.4c0 4.6 2.9 7.8 7 9.4 4.1-1.6 7-4.8 7-9.4V6.2l-7-3Z"/>' +
      '<path d="M12 7v10M8.2 10.5h7.6"/>',
    armor:
      '<path d="M6.5 11a5.5 5.5 0 0 1 11 0v4.8c0 1.4-.9 2.6-2.2 3L12 20l-3.3-1.2a3.2 3.2 0 0 1-2.2-3V11Z"/>' +
      '<path d="M7.5 11.5h9M12 5.5v13"/>',
    talisman:
      '<circle cx="12" cy="5.5" r="2"/><path d="M12 7.5v2"/><path d="m12 9.5 5.5 5-5.5 6-5.5-6 5.5-5Z"/>' +
      '<circle cx="12" cy="14.7" r="1.4" fill="currentColor" stroke="none"/>',
    ash:
      '<path d="M6 5.5 17.5 17M5 17l3.5-3.5M18 5.5l-4.5 4.5"/><path d="m14.5 17 4-4"/>' +
      '<path d="m5.5 9.5 4-4"/><circle cx="12" cy="11.5" r="2.2" fill="currentColor" fill-opacity="0.22"/>',
    sorcery:
      '<path d="m12 3 5.5 5.8-5.5 12.2L6.5 8.8 12 3Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M6.5 8.8h11M12 3v18"/>',
    incantation:
      '<circle cx="12" cy="12" r="4.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>' +
      '<path d="m5.6 5.6 2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    spirit:
      '<path d="M8 10a4 4 0 0 1 8 0v4.5l2 2.5H6l2-2.5V10Z"/><path d="M12 4.5V6"/>' +
      '<circle cx="12" cy="19" r="1.3" fill="currentColor" stroke="none"/>',
    ammo:
      '<path d="M5 19 19 5"/><path d="M14 5h5v5"/><path d="m4.5 15.5 3 3-3.5.5.5-3.5Z"/>' +
      '<path d="M8.5 12.5 6 12M11.5 15.5 12 18"/>',
    golden:
      '<path d="M12 20v-7"/><path d="M12 13c0-4-3.5-6.5-7-6.5 0 4 2.8 6.5 7 6.5Z" fill="currentColor" fill-opacity="0.2"/>' +
      '<path d="M12 12c0-4.2 3.5-7 7-7 0 4.2-2.8 7-7 7Z" fill="currentColor" fill-opacity="0.2"/>' +
      '<circle cx="12" cy="6.2" r="1.1" fill="currentColor" stroke="none"/>',
    tear:
      '<path d="M12 3.5c3.5 4.8 5.5 8 5.5 11a5.5 5.5 0 0 1-11 0c0-3 2-6.2 5.5-11Z" fill="currentColor" fill-opacity="0.2"/>' +
      '<path d="M9.8 14.5a2.4 2.4 0 0 0 2.2 2.3"/>',
    scadutree:
      '<path d="M12 3.5 16.5 8 15 14l-3 6.5L9 14 7.5 8 12 3.5Z" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M12 3.5v17M7.5 8l4.5 2.5L16.5 8"/>',
    revered:
      '<path d="M7.5 11.5a4.5 4.5 0 0 1 9 0V17H7.5v-5.5Z"/><path d="M5 20h14"/><path d="M8.5 8C7 6.5 6.5 5 7 3.5M15.5 8c1.5-1.5 2-3 1.5-4.5"/>',
    crystal:
      '<circle cx="12" cy="14" r="5.8" fill="currentColor" fill-opacity="0.18"/>' +
      '<path d="M9.5 4.5h5M10.5 4.5v4.2M13.5 4.5v4.2"/><path d="M8.5 14.5h7"/>',
    greatrune:
      '<circle cx="12" cy="12" r="7.5"/><path d="M12 3v18"/><path d="M6.8 9.2a7.5 7.5 0 0 0 10.4 0"/>',
    larval:
      '<path d="M15.5 4.5a7.5 7.5 0 1 0 3 13.5 6.2 6.2 0 0 1-3-13.5Z" fill="currentColor" fill-opacity="0.2"/>' +
      '<circle cx="12.5" cy="10.5" r="1" fill="currentColor" stroke="none"/>',
    memory:
      '<path d="M7.5 5.5 12 3.5l4.5 2v13L12 20.5l-4.5-2v-13Z"/>' +
      '<circle cx="12" cy="11.5" r="2.2"/><path d="M10.2 15.5h3.6"/>',
    whetblade:
      '<path d="M5 19.5h14v-3H5v3Z"/><path d="m17.5 4.5-8 8 2 2 8-8-2-2Z"/><path d="m7.5 14.5 2-2"/>',
    region:
      '<path d="M12 21s6-5.6 6-10.5a6 6 0 1 0-12 0C6 15.4 12 21 12 21Z"/>' +
      '<circle cx="12" cy="10.5" r="2.1"/>',
  };

  window.UI_SVG = {
    gear:
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z"/>',
    export:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8 12 3 7 8"/><path d="M12 3v12"/>',
    import:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    link:
      '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2"/>',
    trash:
      '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>',
    compass:
      '<circle cx="12" cy="12" r="8.5"/><polygon points="15.8,8.2 13.7,13.7 8.2,15.8 10.3,10.3"/>',
    grace: window.CAT_SVG.grace,
    refresh:
      '<path d="M20 11a8 8 0 0 0-14.5-3.2L3 10"/><path d="M3 4v6h6"/><path d="M4 13a8 8 0 0 0 14.5 3.2L21 14"/><path d="M21 20v-6h-6"/>',
    search:
      '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m20 20-4.2-4.2"/>',
    pin:
      '<path d="M12 21s6-5.6 6-10.5a6 6 0 1 0-12 0C6 15.4 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2"/>',
    scroll:
      '<path d="M7 4h11a2 2 0 0 1 2 2v11a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M9 9h7M9 13h7M9 17h4"/>',
    map:
      '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>',
    menu:
      '<path d="M4 7h16M4 12h16M4 17h16"/>',
    check:
      '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    circle:
      '<circle cx="12" cy="12" r="6.5"/>',
    warn:
      '<path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 10v4"/><circle cx="12" cy="16.5" r=".7" fill="currentColor" stroke="none"/>',
    flag:
      '<path d="M5 21V4"/><path d="M5 5h12l-2.2 3.5L17 12H5"/>',
    gift:
      '<rect x="3.5" y="9" width="17" height="4" rx="1"/><path d="M5 13v7.5h14V13"/><path d="M12 9v11.5"/><path d="M12 9H8.5a2 2 0 1 1 0-4c2.2 0 3.5 4 3.5 4Zm0 0h3.5a2 2 0 1 0 0-4C13.3 5 12 9 12 9Z"/>',
    coins:
      '<circle cx="9.5" cy="13.5" r="5.5"/><path d="M13 6.5a5.5 5.5 0 0 1 6.5 6.5"/>',
    skull: window.CAT_SVG.boss,
    cycle:
      '<path d="M17 2.5 20.5 6 17 9.5"/><path d="M4 12v-2a4 4 0 0 1 4-4h12.5"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20 12v2a4 4 0 0 1-4 4H3.5"/>',
    clock:
      '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
    eye:
      '<path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    bolt:
      '<path d="M13 2.5 4.5 13.5h6.8L10 21.5l9.5-11.5h-6.8L13 2.5Z"/>',
    moon:
      '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
    shield: window.CAT_SVG.shield,
    sword: window.CAT_SVG.weapon,
    chat:
      '<path d="M4 5.5h16v11H8.5L4 20V5.5Z"/>',
    castle: window.CAT_SVG.loc_poi,
    up:
      '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
    star:
      '<polygon points="12,3.2 14.6,8.8 20.8,9.5 16.2,13.7 17.5,19.8 12,16.7 6.5,19.8 7.8,13.7 3.2,9.5 9.4,8.8"/>',
    box:
      '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z"/><path d="m4 8.5 8 4.5 8-4.5M12 13v7"/>',
    backpack:
      '<path d="M9 6.5V5a3 3 0 0 1 6 0v1.5"/><path d="M5.5 10.5a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19v-8.5Z"/><path d="M8.5 13.5h7"/>',
    peace:
      '<path d="M12 20V9"/><path d="M12 11.5c0-4 3.5-6.5 7-6.5 0 4-3 6.5-7 6.5Z"/><path d="M12 14c0-3.2-3-5.5-6.5-5.5 0 3.2 2.5 5.5 6.5 5.5Z"/>',
    npc: window.CAT_SVG.npc,
    scadutree: window.CAT_SVG.scadutree,
    spirit: window.CAT_SVG.spirit,
    hourglass:
      '<path d="M6.5 4h11M6.5 20h11M7.5 4c0 4.5 4.5 5.5 4.5 8s-4.5 3.5-4.5 8M16.5 4c0 4.5-4.5 5.5-4.5 8s4.5 3.5 4.5 8"/>',
    dmg_physical: window.CAT_SVG.weapon,
    dmg_strike:
      '<path d="m14.5 5.5 4 4-3 3-4-4 3-3Z"/><path d="m13.5 10.5-8 8"/>',
    dmg_slash:
      '<path d="M4 18.5C9.5 17 15 11.5 18.5 4"/><path d="m14.5 14.5 4.5 4.5"/>',
    dmg_pierce:
      '<path d="M4 20 19.5 4.5"/><path d="M13 4.5h6.5V11"/>',
    dmg_magic: window.CAT_SVG.sorcery,
    dmg_fire:
      '<path d="M12 3.2c2.8 3.2 5.2 5.7 5.2 9.2a5.2 5.2 0 1 1-10.4 0c0-2.1 1-4 2.5-5.6.2 1.8 1.2 2.7 2.2 2.8-.8-2.2-.2-4.6.5-6.4Z"/>',
    dmg_lightning:
      '<path d="M13 2.5 5.5 13h5.8L9.8 21.5 18.5 11h-5.8L13 2.5Z"/>',
    dmg_holy: window.CAT_SVG.incantation,
    dmg_bleed: window.CAT_SVG.tear,
    dmg_frostbite:
      '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5 4.2 16.5"/>',
    dmg_poison:
      '<path d="M9.5 4h5M10.5 4v4.5L6.5 17a2.2 2.2 0 0 0 2 3h7a2.2 2.2 0 0 0 2-3L13.5 8.5V4"/>',
    dmg_rot:
      '<circle cx="12" cy="12" r="2.4"/><path d="M12 3.5c2 2.5 2 5 0 6.5M12 20.5c-2-2.5-2-5 0-6.5M3.5 12c2.5-2 5-2 6.5 0M20.5 12c-2.5 2-5 2-6.5 0"/>',
    dmg_madness:
      '<circle cx="12" cy="12" r="7.5"/><path d="M12 7v5M9 12a3 3 0 0 1 6 0"/>',
    dmg_sleep:
      '<path d="M18 14.5A6.8 6.8 0 0 1 9.5 6a7 7 0 1 0 8.5 8.5Z"/><path d="M15.5 5.5h3l-3 3h3"/>',
    dmg_death: window.CAT_SVG.boss,
  };

  window.catSvg = function (id, size) {
    var s = size || 14;
    var body = window.CAT_SVG[id] || window.CAT_SVG.region || "";
    return '<svg class="ui-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  };

  window.uiSvg = function (name, size) {
    var s = size || 13;
    var body = window.UI_SVG[name] || window.CAT_SVG[name] || "";
    return '<svg class="ui-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  };
})();
