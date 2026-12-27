/* HyperCity front door: click-to-play embed, live stats, patch notes, Android
   manifest check. Every live value comes from the real endpoint; on any
   failure the honest fallback already in the HTML stays — no fake numbers. */
(() => {
  const GAME_URL = "https://masterqc819.github.io/hypercity-pixi/";
  const $ = id => document.getElementById(id);
  const fmtMB = n => (n / 1e6).toFixed(1) + " MB";

  /* ---- Play embed: iframe is only created on click, page stays fast ---- */
  const stage = $("playStage"), playBtn = $("playEmbedBtn"),
        playStatus = $("playStatus"), fsBtn = $("playFullscreenBtn");
  if (stage && playBtn) {
    playBtn.addEventListener("click", () => {
      playBtn.disabled = true;
      if (playStatus) playStatus.textContent = "Loading HyperCity from masterqc819.github.io…";
      const frame = document.createElement("iframe");
      frame.src = GAME_URL;
      frame.title = "HyperCity — play in your browser";
      frame.allow = "fullscreen; autoplay; gamepad";
      frame.setAttribute("allowfullscreen", "");
      frame.loading = "eager";
      frame.addEventListener("load", () => {
        stage.classList.add("playing");
        if (playStatus) playStatus.textContent =
          "HyperCity loaded. Register, log in, or hit Offline demo inside the game. " +
          "If the frame ever stays blank, use “Open full page” below.";
        if (fsBtn) fsBtn.hidden = false;
      });
      stage.appendChild(frame);
    });
    if (fsBtn) fsBtn.addEventListener("click", () => {
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    });
  }

  /* ---- Live stats: players / rooms / events from the game server ---- */
  const statsState = $("statsState"), statsGrid = $("statsGrid"),
        eventsList = $("eventsList"), retryBtn = $("statsRetryBtn");
  const pickNum = (obj, keys) => {
    for (const k of keys) {
      const v = obj && obj[k];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) return v;
      if (Array.isArray(v)) return v.length;
    }
    return null;
  };
  function statsUnavailable() {
    if (statsGrid) statsGrid.hidden = true;
    if (eventsList) { eventsList.hidden = true; eventsList.textContent = ""; }
    if (statsState) statsState.textContent =
      "Live stats unavailable right now — the game server did not answer the stats request. " +
      "The game itself is still playable above; no numbers are shown rather than guessed ones.";
    if (retryBtn) retryBtn.hidden = false;
  }
  function loadStats() {
    if (!statsState) return;
    if (retryBtn) retryBtn.hidden = true;
    statsState.textContent = "Checking the game server…";
    fetch("https://hypercity-server.yannicklaflamme25.workers.dev/stats", { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(s => {
        if (!s || typeof s !== "object" || s.ok === false) throw new Error("bad payload");
        const players = pickNum(s, ["playersOnline", "onlinePlayers", "players", "online", "connected"]);
        const rooms = pickNum(s, ["activeRooms", "roomsActive", "rooms", "publicRooms"]);
        const events = Array.isArray(s.events) ? s.events
                     : Array.isArray(s.upcomingEvents) ? s.upcomingEvents : null;
        const eventCount = events ? events.length
                     : pickNum(s, ["eventsCount", "eventCount", "activeEvents"]);
        if (players === null && rooms === null && eventCount === null) throw new Error("no fields");
        const set = (id, v) => { const el = $(id); if (el) el.textContent = v === null ? "—" : String(v); };
        set("statPlayers", players); set("statRooms", rooms); set("statEvents", eventCount);
        if (statsGrid) statsGrid.hidden = false;
        statsState.textContent = "Live from the HyperCity server just now.";
        if (eventsList) {
          eventsList.textContent = "";
          const named = (events || []).filter(e => e && (e.title || e.name)).slice(0, 5);
          named.forEach(e => {
            const li = document.createElement("li");
            const when = e.startsAt || e.start || e.when || "";
            li.textContent = String(e.title || e.name) + (when ? " — " + String(when) : "");
            eventsList.appendChild(li);
          });
          eventsList.hidden = named.length === 0;
        }
      })
      .catch(statsUnavailable);
  }
  if (retryBtn) retryBtn.addEventListener("click", loadStats);
  loadStats();

  /* ---- Patch notes: client version.json + launcher manifest, automatic ---- */
  fetch(GAME_URL + "version.json", { cache: "no-store" })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(v => {
      if (!v || !/^\d+\.\d+\.\d+$/.test(String(v.version || ""))) return;
      const label = String(v.label || ("v" + v.version)).slice(0, 80);
      document.querySelectorAll("[data-client-version]").forEach(el => el.textContent = label);
      const ver = $("patchClientVersion"), notes = $("patchClientNotes");
      if (ver) ver.textContent = label + " (client " + v.version + ")";
      /* keep the descriptive fallback when version.json notes are just the
         auto-update boilerplate, not real patch notes */
      if (notes && v.notes && !/auto-update checks/i.test(String(v.notes)))
        notes.textContent = String(v.notes).slice(0, 400);
    }).catch(() => { /* static v17 fallback stays */ });

  fetch("https://masterqc819.github.io/boltai-files/hypercity-launcher/latest.json", { cache: "no-store" })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(m => {
      if (!m || !/^\d+\.\d+\.\d+$/.test(String(m.version || ""))) return;
      const ver = $("patchLauncherVersion"), notes = $("patchLauncherNotes");
      if (ver) ver.textContent = "HyperCity Launcher v" + m.version + " (Windows)";
      if (notes && m.notes) notes.textContent = String(m.notes).slice(0, 600);
    }).catch(() => { /* static 1.8.0 fallback stays; launcher.js fills the card */ });

  /* ---- Android APK: real manifest or an honest "not published yet" ---- */
  const apkState = $("apkState"), apkBtn = $("apkDownload"), apkMeta = $("apkMeta");
  if (apkState) {
    fetch("https://masterqc819.github.io/boltai-files/hypercity-android/latest.json", { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(m => {
        const url = String((m && (m.apk_url || m.url || m.download_url)) || "");
        if (!m || !/^\d+\.\d+(\.\d+)?$/.test(String(m.version || "")) ||
            !/^https:\/\//.test(url)) throw new Error("bad manifest");
        apkState.textContent = "Android APK published — same server account as browser and PC.";
        if (apkMeta) apkMeta.textContent =
          "v" + m.version + (m.bytes > 0 ? " · " + fmtMB(m.bytes) : "") + " · direct APK";
        if (apkBtn) { apkBtn.href = url; apkBtn.hidden = false; }
        const tag = $("apkTag"); if (tag) tag.textContent = "Android · Live";
      })
      .catch(() => {
        /* manifest unreachable: keep the static v1.0.1 download already in
           the HTML rather than claiming nothing is published */
      });
  }
})();
