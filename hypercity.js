/* Real HyperCity front door: click-to-play embed (relative real-hypercity/)
   and the Android launcher manifest refresh.
   Manifest guard: the static HTML carries the current verified release
   (Android v1.2.0). A manifest is only applied when its version is >= the
   static fallback version, so a stale manifest can never downgrade the
   page. On any failure the static download stays — no fake values. */
(() => {
  const $ = id => document.getElementById(id);
  const fmtMB = n => (n / 1e6).toFixed(1) + " MB";
  const parseVer = v => {
    const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(v || "").trim());
    return m ? [Number(m[1]), Number(m[2]), Number(m[3] || 0)] : null;
  };
  const verGte = (a, b) => {
    for (let i = 0; i < 3; i++) {
      if (a[i] !== b[i]) return a[i] > b[i];
    }
    return true;
  };

  /* ---- Play embed: iframe is only created on click, page stays fast ---- */
  const stage = $("playStage"), playBtn = $("playEmbedBtn"),
        playStatus = $("playStatus"), fsBtn = $("playFullscreenBtn");
  if (stage && playBtn) {
    playBtn.addEventListener("click", () => {
      playBtn.disabled = true;
      if (playStatus) playStatus.textContent = "Loading Real HyperCity…";
      const frame = document.createElement("iframe");
      frame.src = "real-hypercity/";
      frame.title = "Real HyperCity — play in your browser";
      frame.allow = "fullscreen; autoplay; gamepad";
      frame.setAttribute("allowfullscreen", "");
      frame.loading = "eager";
      frame.addEventListener("load", () => {
        stage.classList.add("playing");
        if (playStatus) playStatus.textContent =
          "Real HyperCity loaded — tap Check In to Plaza inside the game. " +
          "Online world: real players, presence and chat. " +
          "If the frame ever stays blank, use “Open full page” below.";
        if (fsBtn) fsBtn.hidden = false;
      });
      stage.appendChild(frame);
    });
    if (fsBtn) fsBtn.addEventListener("click", () => {
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    });
  }

  /* ---- Android APK: manifest refresh, guarded against stale versions ---- */
  const STATIC_ANDROID = parseVer("1.2.0");
  const apkState = $("apkState"), apkBtn = $("apkDownload"),
        apkMeta = $("apkMeta"), apkSha = $("apkSha");
  if (apkState && apkBtn) {
    fetch("https://masterqc819.github.io/boltai-files/hypercity-android/latest.json", { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(m => {
        const ver = parseVer(m && m.version);
        const url = String((m && (m.apk_url || m.url || m.download_url)) || "");
        if (!ver || !verGte(ver, STATIC_ANDROID)) return; /* stale: keep static v1.2.0 */
        if (!/^https:\/\/masterqc819\.github\.io\/boltai-files\/hypercity-android\/[^"]+\.apk$/.test(url)) return;
        apkBtn.href = url;
        if (apkMeta) apkMeta.textContent =
          "v" + ver.join(".") + (m.bytes > 0 ? " · " + fmtMB(m.bytes) : "") + " · direct APK";
        const sha = String(m.sha256 || "");
        if (apkSha && /^[0-9a-f]{64}$/i.test(sha)) {
          apkSha.textContent = sha.slice(0, 12) + "…" + sha.slice(-4);
          const pill = apkSha.closest(".sha-pill");
          if (pill) { pill.dataset.sha = sha; pill.title = sha; }
        }
      })
      .catch(() => { /* manifest unreachable: static v1.2.0 download stays */ });
  }
})();
