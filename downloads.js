/* Live manifest fill for Android/Windows/Gen1/Changelog pages. */
(() => {
  const cfg = window.HYPERCORE_CONFIG, $ = id => document.getElementById(id);
  const fmt = n => !n ? "—" : n > 1e9 ? (n/1e9).toFixed(2)+" GB" : (n/1e6).toFixed(1)+" MB";
  fetch(cfg.manifestUrl, {cache:"no-store"}).then(r => r.json()).then(m => {
    if ($("dlAndroid") && m.app) { $("dlAndroid").textContent = "Bolt AI v" + m.app.version + " · code " + m.app.versionCode;
      $("dlAndroidMeta").textContent = fmt(m.app.bytes) + " · SHA-256 " + (m.app.sha256||"—");
      if (m.app.apk_url) $("dlAndroidBtn").href = m.app.apk_url; }
    if ($("dlWindows") && m.windows) { $("dlWindows").textContent = "Bolt AI Windows v" + m.windows.version;
      $("dlWindowsMeta").textContent = fmt(m.windows.bytes) + " zip in " + (m.windows.parts?.length||0) + " parts · SHA-256 " + (m.windows.sha256||"—"); }
    if ($("dlGen1") && m.gen1) { $("dlGen1").textContent = "BoltAi Gen1 v" + m.gen1.version;
      $("dlGen1Meta").textContent = "Model " + fmt(m.gen1.model_bytes) + " · mmproj " + fmt(m.gen1.mmproj_bytes) + " · " + (m.gen1.format||"split parts"); }
    if ($("changelogLive")) $("changelogLive").innerHTML = [
      ["Android", "v"+m.app.version+" · code "+m.app.versionCode, fmt(m.app.bytes)],
      ["Windows", "v"+m.windows.version, fmt(m.windows.bytes)+" · "+(m.windows.parts?.length||0)+" parts"],
      ["Gen1", "v"+m.gen1.version, fmt(m.gen1.model_bytes)+" model"]
    ].map(([t,h,p]) => `<article class="card"><span class="tag cyan">${t} live</span><h3>${h}</h3><p>${p}</p></article>`).join("");
  }).catch(() => {
    ["dlAndroid","dlWindows","dlGen1"].forEach(id => { if ($(id)) $(id).textContent = "Manifest unreachable — see Downloads"; });
    if ($("changelogLive")) $("changelogLive").innerHTML = '<article class="card"><h3>Manifest unreachable</h3><p>Last known versions are on the Downloads section.</p></article>';
  });
})();
