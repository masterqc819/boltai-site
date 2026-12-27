/* Live manifest fill for Android/Windows/Gen1/Changelog/Downloads pages.
   One manifest (latest.json) drives every id variant used across pages,
   so no page keeps showing a stale static version when it loads. */
(() => {
  const cfg = window.HYPERCORE_CONFIG, $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => !n ? "—" : n > 1e9 ? (n/1e9).toFixed(2)+" GB" : (n/1e6).toFixed(1)+" MB";
  /* Only ever point a download button at Yan's own GitHub releases. */
  const safeUrl = u => /^https:\/\/github\.com\/masterqc819\/boltai-files\/releases\//.test(String(u || "")) ? u : null;
  const setText = (id, v) => { if ($(id)) $(id).textContent = v; };
  const setHref = (id, u) => { const s = safeUrl(u); if ($(id) && s) $(id).href = s; };

  fetch(cfg.manifestUrl, {cache:"no-store"})
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(m => {
      if (m.app) {
        setText("dlAndroid", "Bolt AI v" + m.app.version + " · code " + m.app.versionCode);
        setText("dlAndroidMeta", fmt(m.app.bytes) + " · SHA-256 " + (m.app.sha256 || "—"));
        setText("androidVersion", "v" + m.app.version + " · code " + m.app.versionCode);
        setText("androidSha", m.app.sha256 || "—");
        setHref("dlAndroidBtn", m.app.apk_url);
        setHref("androidDownload", m.app.apk_url);
      }
      if (m.windows) {
        setText("dlWindows", "Bolt AI Windows v" + m.windows.version);
        setText("dlWindowsMeta", fmt(m.windows.bytes) + " single zip · SHA-256 " + (m.windows.sha256 || "—"));
        setText("windowsVersion", "v" + m.windows.version);
        setText("windowsNote", "Single zip, " + fmt(m.windows.bytes) + ", unsigned. SmartScreen: More info → Run anyway.");
        setHref("dlWindowsBtn", m.windows.zip_url);
        setHref("windowsDownload", m.windows.zip_url);
      }
      if (m.gen1) {
        setText("dlGen1", "BoltAi Gen1 v" + m.gen1.version);
        setText("dlGen1Meta", "Model " + fmt(m.gen1.model_bytes) + " · mmproj " + fmt(m.gen1.mmproj_bytes) + " · " + (m.gen1.format || "split parts"));
        setText("gen1Version", "BoltAi Gen1 v" + m.gen1.version);
        setText("gen1Sha", m.gen1.model_sha256 || "—");
      }
      if ($("changelogLive") && m.app && m.windows && m.gen1) $("changelogLive").innerHTML = [
        ["Android", "v"+m.app.version+" · code "+m.app.versionCode, fmt(m.app.bytes)],
        ["Windows", "v"+m.windows.version, fmt(m.windows.bytes)+" · single zip"],
        ["Gen1", "v"+m.gen1.version, fmt(m.gen1.model_bytes)+" model"]
      ].map(([t,h,p]) => `<article class="card"><span class="tag cyan">${esc(t)} live</span><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("");
    }).catch(() => {
      ["dlAndroid","dlWindows","dlGen1"].forEach(id => setText(id, "Manifest unreachable — showing last known below"));
      if ($("changelogLive")) $("changelogLive").innerHTML = '<article class="card"><h3>Manifest unreachable</h3><p>Last known versions are on the Downloads page.</p></article>';
    });
})();
