/* Live Seamless Co-op (.co2) Sync Engine */
(function () {
  const PREFS_KEY = "er-coop-sync-prefs-v1";
  let prefs = { file: "", slot: 0, enabled: true };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
    if (saved && typeof saved === "object") prefs = { ...prefs, ...saved };
  } catch (e) {}

  function saveCoopPrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  let autoFound = {};          // marker id -> true (graces + bosses + items + locations from .co2)
  let autoQuests = {};         // questId -> { npc_status, direct:{}, inferred:{}, current_step }
  let autoNpcs = null;         // marker id -> { id, name, stage, status, quest_id }
  let latestState = null;
  let prevGraces = null;
  let prevBosses = null;
  let prevItems = null;
  let prevLocations = null;
  let prevQuestSteps = null;
  let prevNpcs = null;
  let sse = null;
  let ramSse = null;
  let playerMarker = null;
  let playerMarkerMode = null; // "co2" | "ram"
  let arrowSvgEl = null;
  let liveRamState = null;     // { live, status, pid, pos: { px, py, master, angle, runes, level } }
  let followMode = false;
  let lastCo2FollowKey = null;
  let lastFollowX = null;
  let lastFollowY = null;
  let animCur = { px: null, py: null, angle: 0, master: null };
  let animTarget = { px: null, py: null, angle: 0, master: null };
  let animRaf = null;

  const markerById = {};
  if (typeof MARKERS !== "undefined") {
    MARKERS.forEach(m => { markerById[m.id] = m; });
  }

  window.COOP_AUTO = {
    isMarkerFound: id => !!autoFound[id],
    isStepDone: (qid, n) => {
      const q = autoQuests[qid];
      if (!q) return false;
      const k = String(n);
      return !!(q.direct?.[k] || q.inferred?.[k]);
    },
    getStepReason: (qid, n) => {
      const q = autoQuests[qid];
      if (!q) return null;
      const k = String(n);
      if (q.direct?.[k]) return { kind: "direct", text: q.direct[k] };
      if (q.inferred?.[k]) return { kind: "inferred", text: q.inferred[k] };
      return null;
    },
    getNpcStatus: qid => autoQuests[qid]?.npc_status || "unknown",
    hasDynamicNpcs: () => autoNpcs !== null,
    getActiveNpc: id => (autoNpcs ? (autoNpcs[id] || null) : null),
  };

  function svg(k, s) {
    return window.uiSvg ? window.uiSvg(k, s || 12) : "";
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function showToast(html, onClick) {
    const wrap = document.getElementById("coopToasts");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "coop-toast";
    el.innerHTML = html;
    if (onClick) el.onclick = () => { onClick(); el.remove(); };
    wrap.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 6500);
  }

  function getActivePlayerPos() {
    if (liveRamState && liveRamState.live && liveRamState.pos) {
      return { ...liveRamState.pos, source: "ram" };
    }
    if (latestState && latestState.player_pos) {
      return { ...latestState.player_pos, source: "co2" };
    }
    return null;
  }

  function renderFollowBtn() {
    const btn = document.getElementById("coopLocate");
    if (!btn) return;
    btn.classList.toggle("active", followMode);
    btn.innerHTML = `${svg("compass", 12)} ${followMode ? "Слежение: ВКЛ" : "Слежение"}`;
  }

  function setFollowMode(on, centerNow) {
    followMode = !!on;
    renderFollowBtn();
    if (followMode && centerNow) {
      recenterOnPlayer(true);
    }
  }

  function recenterOnPlayer(userTriggered) {
    const p = getActivePlayerPos();
    if (!p) {
      if (userTriggered) showToast(`<span>${svg("compass", 12)} Позиция персонажа пока недоступна</span>`);
      return;
    }
    if (p.in_dungeon || p.px == null || p.py == null) {
      if (userTriggered) {
        const dname = p.dungeon_name ? `<b>${p.dungeon_name}</b> (<code>${p.map_code}</code>)` : `<code>${p.map_code || "?"}</code>`;
        showToast(`<span>${svg("compass", 12)} Персонаж сейчас в подземелье: ${dname} — слежение продолжится автоматически при выходе.</span>`);
      }
      return;
    }
    if (p.master && p.master !== activeBase) switchBase(p.master);
    if (p.source === "ram") {
      renderRamMarkerAt(animCur.px ?? p.px, animCur.py ?? p.py, animCur.angle ?? (p.angle || 0), p.master);
      const px = animCur.px ?? p.px, py = animCur.py ?? p.py;
      lastFollowX = px;
      lastFollowY = py;
      map.panTo(xy(px, py), { animate: true, duration: 0.35 });
    } else {
      updatePlayerMarker();
      lastFollowX = p.px;
      lastFollowY = p.py;
      map.panTo(xy(p.px, p.py), { animate: true, duration: 0.35 });
    }
  }

  function renderRamMarkerAt(px, py, angle, master) {
    if (typeof map === "undefined" || px == null || py == null) return;
    if (master !== activeBase) {
      if (playerMarker) { map.removeLayer(playerMarker); playerMarker = null; arrowSvgEl = null; playerMarkerMode = null; }
      return;
    }
    if (!playerMarker || playerMarkerMode !== "ram") {
      if (playerMarker) map.removeLayer(playerMarker);
      playerMarker = L.marker(xy(px, py), {
        icon: L.divIcon({
          html: `<div class="player-arrow" title="Игрок (Live RAM)"><svg viewBox="0 0 24 24"><path d="M12 2L19 20L12 16L5 20Z" fill="#e2c588" stroke="#0b0b0c" stroke-width="1.8" stroke-linejoin="round"/></svg></div>`,
          className: "",
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
        zIndexOffset: 9600,
      }).addTo(map);
      playerMarkerMode = "ram";
      arrowSvgEl = playerMarker.getElement()?.querySelector("svg") || null;
      playerMarker.bindPopup(() => {
        const ch = latestState?.character;
        const pos = liveRamState?.pos;
        const curX = animCur.px ?? pos?.px ?? 0;
        const curY = animCur.py ?? pos?.py ?? 0;
        const curA = animCur.angle ?? pos?.angle ?? 0;
        const runesTxt = (pos?.runes != null) ? ` &middot; ${svg("coins", 11)} ${Number(pos.runes).toLocaleString("ru-RU")}` : "";
        return (
          `<div class="pop-cat">Live RAM (60 FPS)</div>` +
          `<div class="pop-t">${esc(ch?.name || "Персонаж")} (Ур. ${pos?.level ?? ch?.level ?? "?"})</div>` +
          `<div class="pop-d">Слой: ${pos?.master || activeBase} &middot; px:${Math.round(curX)}, py:${Math.round(curY)} &middot; Угол ${Math.round(curA)}&deg;${runesTxt}</div>`
        );
      });
    } else {
      playerMarker.setLatLng(xy(px, py));
      if (!arrowSvgEl) arrowSvgEl = playerMarker.getElement()?.querySelector("svg") || null;
    }
    if (arrowSvgEl) {
      arrowSvgEl.style.transform = `rotate(${angle.toFixed(1)}deg)`;
    }
  }

  function stepRamAnim() {
    animRaf = null;
    if (!liveRamState || !liveRamState.live || animTarget.px == null || animTarget.py == null) return;
    if (animCur.px == null || animCur.master !== animTarget.master) {
      animCur.px = animTarget.px;
      animCur.py = animTarget.py;
      animCur.angle = animTarget.angle;
      animCur.master = animTarget.master;
    } else {
      animCur.px += (animTarget.px - animCur.px) * 0.34;
      animCur.py += (animTarget.py - animCur.py) * 0.34;
      const diff = ((animTarget.angle - animCur.angle + 540) % 360) - 180;
      animCur.angle = (animCur.angle + diff * 0.38 + 360) % 360;
    }

    const dx = animTarget.px - animCur.px;
    const dy = animTarget.py - animCur.py;
    const da = Math.abs(((animTarget.angle - animCur.angle + 540) % 360) - 180);
    const done = Math.hypot(dx, dy) < 0.08 && da < 0.35;
    if (done) {
      animCur.px = animTarget.px;
      animCur.py = animTarget.py;
      animCur.angle = animTarget.angle;
    }

    if (followMode && animCur.master && animCur.master !== activeBase) {
      switchBase(animCur.master);
    }
    renderRamMarkerAt(animCur.px, animCur.py, animCur.angle, animCur.master);
    if (followMode && animCur.master === activeBase) {
      if (lastFollowX == null || Math.hypot(animCur.px - lastFollowX, animCur.py - lastFollowY) >= 1.2) {
        lastFollowX = animCur.px;
        lastFollowY = animCur.py;
        map.setView(xy(animCur.px, animCur.py), map.getZoom(), { animate: false });
      }
    }
    if (!done) {
      animRaf = requestAnimationFrame(stepRamAnim);
    }
  }

  function updatePlayerMarker() {
    if (typeof map === "undefined") return;
    if (liveRamState && liveRamState.live && liveRamState.pos) {
      renderRamMarkerAt(
        animCur.px ?? liveRamState.pos.px,
        animCur.py ?? liveRamState.pos.py,
        animCur.angle ?? (liveRamState.pos.angle || 0),
        liveRamState.pos.master
      );
      return;
    }
    if (playerMarker) {
      map.removeLayer(playerMarker);
      playerMarker = null;
      arrowSvgEl = null;
      playerMarkerMode = null;
    }
    const p = latestState?.player_pos;
    if (!p || p.in_dungeon || p.px == null || p.py == null) return;
    if (p.master !== activeBase) return;
    playerMarker = L.marker(xy(p.px, p.py), {
      icon: L.divIcon({
        html: `<div class="player-beacon" title="Вы здесь">${svg("star", 11)}</div>`,
        className: "",
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
      zIndexOffset: 9500,
    }).addTo(map);
    playerMarkerMode = "co2";
    const ch = latestState.character;
    const area = p.area_name ? `${p.area_name} · ` : "";
    playerMarker.bindPopup(
      `<div class="pop-cat">Позиция в .co2</div>` +
      `<div class="pop-t">${esc(ch?.name || "Персонаж")} (Ур. ${ch?.level ?? "?"})</div>` +
      `<div class="pop-d">${area}Карта: ${p.map_code} · px:${p.px}, py:${p.py}</div>`
    );
  }

  function flyToMarker(id) {
    const m = markerById[id];
    if (!m) return;
    if (m.master !== activeBase) switchBase(m.master);
    if (!catState[m.cat]) {
      catState[m.cat] = true;
      const row = document.querySelector(`.cat[data-cat="${m.cat}"]`);
      if (row) row.classList.remove("off");
      rebuildCluster();
    }
    const ref = markerRefs.find(r => r.data.id === id);
    if (ref) {
      map.flyTo(ref.marker.getLatLng(), Math.max(map.getZoom(), NZ - 1), { duration: 0.45 });
      setTimeout(() => ref.marker.openPopup(), 320);
    }
  }

  function renderWorldTags() {
    const worldEl = document.getElementById("coopWorld");
    if (!worldEl || !latestState || !latestState.ok) return;
    const ws = latestState.world_state || {};
    const ch = latestState.character || {};
    const sb = ch.scadutree_blessing || 0;
    const rb = ch.revered_blessing || 0;
    const tags = [
      { on: ws.radahn_defeated, label: `${svg("star", 10)} Радан повержен` },
      { on: ws.study_hall_inverted, label: `${svg("hourglass", 10)} Башня перевёрнута` },
      { on: ws.erdtree_burning, label: `${svg("grace", 10)} Древо горит` },
      { on: ws.frenzied_flame, label: `${svg("eye", 10)} Яростное пламя` },
    ].filter(t => t.on);
    if (sb > 0 || rb > 0 || (typeof activeBase !== "undefined" && activeBase === "M10")) {
      tags.unshift({ on: true, label: `${svg("scadutree", 10)} Древо +${sb} &middot; ${svg("spirit", 10)} Прах +${rb}` });
    }
    worldEl.innerHTML = tags.map(t => `<span class="coop-tag on">${t.label}</span>`).join("");
  }

  function renderStatusTitle() {
    const title = document.getElementById("coopStatusText");
    if (!title || !latestState || !latestState.ok) return;
    const ch = latestState.character || {};
    const ramBadge = (liveRamState && liveRamState.live)
      ? `<span class="coop-ram-tag">${svg("bolt", 10)} RAM</span>`
      : "";
    title.innerHTML = `Live: ${esc(ch.name || "Герой")} (Ур. ${ch.level ?? "?"})${ramBadge}`;
  }

  function applyState(st) {
    latestState = st;
    const dot = document.getElementById("coopDot");
    const title = document.getElementById("coopStatusText");
    const meta = document.getElementById("coopMeta");

    if (!st || !st.ok) {
      if (dot) dot.className = "coop-dot err";
      if (title) title.textContent = st?.error || "Ошибка чтения .co2";
      return;
    }

    if (dot) dot.className = "coop-dot live";
    const ch = st.character || {};
    const nowStr = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    renderStatusTitle();
    if (meta) {
      const itemsDone = st.counts.items ?? 0;
      const locsDone = st.counts.locations ?? 0;
      meta.innerHTML =
        `<span title="Благодати: ${st.counts.graces}/${st.counts.graces_total} · Боссы: ${st.counts.bosses}/${st.counts.bosses_total} · Предметы: ${itemsDone}/${st.counts.items_total ?? 0} · Локации: ${locsDone}/${st.counts.locations_total ?? 0}">` +
        `${svg("grace", 11)} <b>${st.counts.graces}</b>/${st.counts.graces_total} &middot; ${svg("skull", 11)} <b>${st.counts.bosses}</b>/${st.counts.bosses_total} &middot; ${svg("backpack", 11)} <b>${itemsDone}</b>` +
        `</span>` +
        `<span>${svg("clock", 11)} ${nowStr}</span>`;
    }
    const charEl = document.getElementById("coopCharStats");
    if (charEl) {
      const liveR = (liveRamState && liveRamState.live && liveRamState.pos && liveRamState.pos.runes != null)
        ? liveRamState.pos.runes
        : (ch.runes ?? 0);
      const runesFmt = Number(liveR).toLocaleString("ru-RU");
      const deathsFmt = Number(ch.deaths ?? 0).toLocaleString("ru-RU");
      const ngLabel = (ch.ng_plus && ch.ng_plus > 0) ? `NG+${ch.ng_plus}` : "NG";
      charEl.innerHTML =
        `<span title="Текущие руны">${svg("coins", 11)} <b id="coopRunesVal">${runesFmt}</b></span>` +
        `<span title="Всего смертей персонажа">${svg("skull", 11)} <b>${deathsFmt}</b></span>` +
        `<span title="Цикл прохождения">${svg("cycle", 11)} <b>${ngLabel}</b></span>`;
    }

    renderWorldTags();

    // Populate character slots
    const slotSel = document.getElementById("coopSlotSel");
    if (slotSel && Array.isArray(st.slots)) {
      const sig = st.slots.map(s => `${s.slot}:${s.name}:${s.level}`).join("|");
      if (slotSel.dataset.sig !== sig) {
        slotSel.dataset.sig = sig;
        slotSel.innerHTML = st.slots.map(s =>
          `<option value="${s.slot}" ${s.slot === st.slot ? "selected" : ""}>Слот ${s.slot + 1}: ${s.name} (Ур. ${s.level})</option>`
        ).join("");
      } else {
        slotSel.value = String(st.slot);
      }
    }

    // Detect diffs for toast notifications (skip very first load)
    const nextGraces = new Set(st.graces || []);
    const nextBosses = new Set(st.bosses || []);
    const nextItems = new Set(st.items || []);
    const nextLocations = new Set(st.locations || []);

    if (prevGraces !== null) {
      for (const gid of nextGraces) {
        if (!prevGraces.has(gid)) {
          const m = markerById[gid];
          showToast(
            `<span>${svg("grace", 12)} Открыта благодать: <b>${m ? m.name : gid}</b></span><small>Показать</small>`,
            () => flyToMarker(gid)
          );
        }
      }
    }
    if (prevBosses !== null) {
      for (const bid of nextBosses) {
        if (!prevBosses.has(bid)) {
          const m = markerById[bid];
          showToast(
            `<span>${svg("skull", 12)} Босс повержен: <b>${m ? m.name : bid}</b></span><small>Показать</small>`,
            () => flyToMarker(bid)
          );
        }
      }
    }
    if (prevLocations !== null) {
      for (const lid of nextLocations) {
        if (!prevLocations.has(lid)) {
          const m = markerById[lid];
          showToast(
            `<span>${svg("castle", 12)} Локация открыта: <b>${m ? m.name : lid}</b></span><small>Показать</small>`,
            () => flyToMarker(lid)
          );
        }
      }
    }
    if (prevItems !== null) {
      const addedItems = [];
      for (const iid of nextItems) {
        if (!prevItems.has(iid)) addedItems.push(iid);
      }
      if (addedItems.length > 3) {
        const lastId = addedItems[addedItems.length - 1];
        showToast(
          `<span>${svg("backpack", 12)} Получено предметов: <b>${addedItems.length}</b></span><small>Показать</small>`,
          () => flyToMarker(lastId)
        );
      } else {
        for (const iid of addedItems) {
          const m = markerById[iid];
          showToast(
            `<span>${svg("backpack", 12)} Получен предмет: <b>${m ? m.name : iid}</b></span><small>Показать</small>`,
            () => flyToMarker(iid)
          );
        }
      }
    }
    if (prevQuestSteps !== null && st.quests) {
      for (const [qid, qval] of Object.entries(st.quests)) {
        const oldSet = prevQuestSteps[qid] || new Set();
        const newDone = Object.keys(qval.direct || {});
        for (const sn of newDone) {
          if (!oldSet.has(sn)) {
            const qObj = (typeof QL !== "undefined") ? QL.find(x => x.id === qid) : null;
            const qName = qObj ? qObj.name : qid;
            showToast(
              `<span>${svg("scroll", 12)} Квест <b>${qName}</b>: шаг ${sn}</span><small>Открыть</small>`,
              () => { if (qObj && typeof openQuestPanel === "function") openQuestPanel(qObj); }
            );
          }
        }
      }
    }

    const nextNpcsById = {};
    if (st.npcs && st.npcs.active) {
      for (const [mid, nval] of Object.entries(st.npcs.active)) {
        nextNpcsById[nval.id] = { marker_id: mid, ...nval };
      }
      if (prevNpcs !== null) {
        for (const [nid, ninfo] of Object.entries(nextNpcsById)) {
          const prev = prevNpcs[nid];
          if (!prev) {
            showToast(
              `<span>${svg("chat", 12)} Встречен НПС: <b>${ninfo.name}</b></span><small>Показать</small>`,
              () => flyToMarker(ninfo.marker_id)
            );
          } else if (prev.marker_id !== ninfo.marker_id) {
            showToast(
              `<span>${svg("compass", 12)} <b>${ninfo.name}</b> переместился: ${ninfo.stage}</span><small>Показать</small>`,
              () => flyToMarker(ninfo.marker_id)
            );
          }
        }
      }
    }

    prevGraces = nextGraces;
    prevBosses = nextBosses;
    prevItems = nextItems;
    prevLocations = nextLocations;
    prevNpcs = nextNpcsById;
    prevQuestSteps = {};
    if (st.quests) {
      for (const [qid, qval] of Object.entries(st.quests)) {
        prevQuestSteps[qid] = new Set(Object.keys(qval.direct || {}));
      }
    }

    // Apply autoFound, autoQuests & autoNpcs to map UI
    const nextAuto = {};
    for (const gid of nextGraces) nextAuto[gid] = true;
    for (const bid of nextBosses) nextAuto[bid] = true;
    for (const iid of nextItems) nextAuto[iid] = true;
    for (const lid of nextLocations) nextAuto[lid] = true;
    autoFound = nextAuto;
    autoQuests = st.quests || {};
    autoNpcs = st.npcs ? (st.npcs.active || {}) : null;

    if (typeof markerRefs !== "undefined") {
      markerRefs.forEach(r => {
        if (!r.isRegion) {
          const on = (typeof window.isMarkerFound === "function")
            ? window.isMarkerFound(r.data.id)
            : !!(found[r.data.id] || autoFound[r.data.id]);
          r.marker.setIcon(divIcon(r.cat, on, r.data));
        }
      });
    }
    if (typeof refreshCounts === "function") refreshCounts();
    if (typeof rebuildCluster === "function") rebuildCluster();
    if (typeof QL !== "undefined") {
      QL.forEach(q => {
        if (typeof updateQuestRow === "function") updateQuestRow(q);
      });
      if (typeof refreshQuestList === "function") refreshQuestList();
      if (typeof renderActiveQuests === "function") renderActiveQuests();
      if (typeof panelQuest !== "undefined" && panelQuest && typeof fillPanel === "function") {
        fillPanel(panelQuest);
      }
    }
    if (typeof renderRegionPanel === "function") renderRegionPanel();
    updatePlayerMarker();
    if (followMode && !(liveRamState && liveRamState.live) && st.player_pos && !st.player_pos.in_dungeon && st.player_pos.px != null) {
      const co2Key = `${st.player_pos.master}:${st.player_pos.px}:${st.player_pos.py}`;
      if (co2Key !== lastCo2FollowKey) {
        lastCo2FollowKey = co2Key;
        recenterOnPlayer(false);
      }
    }
  }

  async function loadSavesList() {
    try {
      const res = await fetch("/api/saves");
      const data = await res.json();
      const sel = document.getElementById("coopFileSel");
      if (!sel || !Array.isArray(data.saves)) return;
      if (!data.saves.length) {
        sel.innerHTML = `<option value="">Сохранения .co2 не найдены</option>`;
        return;
      }
      if (!prefs.file || !data.saves.some(s => s.path === prefs.file)) {
        prefs.file = data.saves[0].path;
        saveCoopPrefs();
      }
      const steamIds = new Set(data.saves.map(s => (s.name || "").split("/")[0]).filter(Boolean));
      const multiAcc = steamIds.size > 1;
      sel.innerHTML = data.saves.map(s => {
        const parts = (s.name || "").split("/");
        const steam = parts.length > 1 ? parts[0] : "";
        const fname = parts[parts.length - 1] || s.name;
        const accSuffix = (multiAcc && steam) ? ` · …${steam.slice(-4)}` : "";
        const bkp = s.is_backup ? " [резерв]" : "";
        return `<option value="${s.path}" title="${s.name}" ${s.path === prefs.file ? "selected" : ""}>${fname}${accSuffix}${bkp}</option>`;
      }).join("");
      const curSave = data.saves.find(s => s.path === prefs.file);
      sel.title = curSave ? curSave.name : "Файл сохранения (.co2 / .sl2)";
    } catch (e) {}
  }

  function connectSSE() {
    if (sse) {
      sse.close();
      sse = null;
    }
    if (!prefs.enabled) {
      const dot = document.getElementById("coopDot");
      const txt = document.getElementById("coopStatusText");
      if (dot) dot.className = "coop-dot";
      if (txt) txt.textContent = "Автообновление на паузе";
      return;
    }
    const q = new URLSearchParams({
      file: prefs.file || "",
      slot: String(prefs.slot || 0),
    });
    sse = new EventSource(`/api/events?${q.toString()}`);
    sse.addEventListener("state", ev => {
      try {
        const st = JSON.parse(ev.data);
        applyState(st);
      } catch (e) {}
    });
    sse.onerror = () => {
      const dot = document.getElementById("coopDot");
      if (dot) dot.className = "coop-dot err";
    };
  }

  function applyLiveRam(msg) {
    liveRamState = msg;
    renderStatusTitle();
    if (msg && msg.live && msg.pos) {
      if (msg.pos.runes != null) {
        const rEl = document.getElementById("coopRunesVal");
        if (rEl) rEl.textContent = Number(msg.pos.runes).toLocaleString("ru-RU");
      }
      animTarget.px = msg.pos.px;
      animTarget.py = msg.pos.py;
      animTarget.angle = msg.pos.angle || 0;
      animTarget.master = msg.pos.master || "M00";
      if (!animRaf) animRaf = requestAnimationFrame(stepRamAnim);
    } else {
      if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
      animTarget.px = null; animTarget.py = null; animTarget.master = null;
      animCur.px = null; animCur.py = null; animCur.master = null;
      updatePlayerMarker();
    }
  }

  function connectLivePos() {
    if (ramSse) { ramSse.close(); ramSse = null; }
    try {
      ramSse = new EventSource("/api/live-pos");
      ramSse.addEventListener("live", ev => {
        try { applyLiveRam(JSON.parse(ev.data)); } catch (e) {}
      });
    } catch (e) {}
  }

  async function refreshNow() {
    const q = new URLSearchParams({
      file: prefs.file || "",
      slot: String(prefs.slot || 0),
      force: "1",
    });
    try {
      const res = await fetch(`/api/state?${q.toString()}`);
      const st = await res.json();
      applyState(st);
    } catch (e) {}
  }

  async function checkAppUpdate() {
    try {
      const box = document.getElementById("coopBox");
      if (!box) return;
      const res = await fetch("/api/update-check");
      const data = await res.json();
      if (!data || !data.update_available) return;
      let chip = document.getElementById("coopUpdateChip");
      if (!chip) {
        chip = document.createElement("div");
        chip.id = "coopUpdateChip";
        chip.className = "coop-update";
        box.appendChild(chip);
      }
      chip.innerHTML =
        `<a href="${data.release_url}" target="_blank" rel="noopener">${svg("up", 11)} Доступна версия v${data.latest} (сейчас v${data.current})</a>` +
        `<button type="button" class="coop-update-x" title="Скрыть">&times;</button>`;
      const xbtn = chip.querySelector(".coop-update-x");
      if (xbtn) xbtn.onclick = () => chip.remove();
    } catch (e) {}
  }

  function initUI() {
    const box = document.getElementById("coopBox");
    if (!box) return;

    const toggleBtn = document.getElementById("coopToggleBtn");
    const fileSel = document.getElementById("coopFileSel");
    const slotSel = document.getElementById("coopSlotSel");
    const syncNowBtn = document.getElementById("coopSyncNow");
    const locateBtn = document.getElementById("coopLocate");
    const gracesOnlyBtn = document.getElementById("coopGracesOnly");

    function renderToggle() {
      toggleBtn.classList.toggle("on", prefs.enabled);
      toggleBtn.textContent = prefs.enabled ? "Авто: ВКЛ" : "Авто: ВЫКЛ";
    }
    renderToggle();

    toggleBtn.onclick = () => {
      prefs.enabled = !prefs.enabled;
      saveCoopPrefs();
      renderToggle();
      connectSSE();
    };
    fileSel.onchange = () => {
      prefs.file = fileSel.value;
      prefs.slot = 0;
      fileSel.title = fileSel.options[fileSel.selectedIndex]?.title || fileSel.value;
      prevGraces = null; prevBosses = null; prevItems = null; prevLocations = null; prevQuestSteps = null; prevNpcs = null;
      saveCoopPrefs();
      connectSSE();
    };
    slotSel.onchange = () => {
      prefs.slot = parseInt(slotSel.value, 10) || 0;
      prevGraces = null; prevBosses = null; prevItems = null; prevLocations = null; prevQuestSteps = null; prevNpcs = null;
      saveCoopPrefs();
      connectSSE();
    };
    syncNowBtn.onclick = () => refreshNow();
    renderFollowBtn();
    locateBtn.onclick = () => setFollowMode(!followMode, true);
    if (typeof map !== "undefined") {
      map.on("dragstart", () => {
        if (followMode) setFollowMode(false, false);
      });
    }
    gracesOnlyBtn.onclick = () => {
      const onlyGraces = gracesOnlyBtn.classList.toggle("active");
      CATEGORIES.forEach(c => {
        const keep = onlyGraces ? (c.id === "grace" || c.id === "region") : (c.id !== "ammo");
        catState[c.id] = keep;
        const row = document.querySelector(`.cat[data-cat="${c.id}"]`);
        if (row) row.classList.toggle("off", !keep);
      });
      rebuildCluster();
    };

    // Re-draw player marker & DLC blessing pill whenever base map changes
    window._onBaseSwitch = () => { updatePlayerMarker(); renderWorldTags(); };

    loadSavesList().then(() => connectSSE());
    connectLivePos();
    checkAppUpdate();
  }

  window.addEventListener("DOMContentLoaded", initUI);
})();
