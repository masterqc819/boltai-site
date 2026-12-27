/* HyperCity Launcher live manifest fill (same manifest the launcher updater uses).
   Static HTML carries the current verified release as fallback. A manifest
   is only applied when its version is >= the static version printed on the
   page, so a stale manifest can never downgrade a download card. Anything
   the manifest returns is validated before it touches a link or label. */
(() => {
  const $ = id => document.getElementById(id);
  if (!$("launcherDownload")) return;
  const fmt = n => !n ? "—" : (n / 1e6).toFixed(1) + " MB";
  const parseVer = v => {
    const m = /^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(v || "").trim());
    return m ? [Number(m[1]), Number(m[2]), Number(m[3] || 0)] : null;
  };
  const verGte = (a, b) => {
    for (let i = 0; i < 3; i++) {
      if (a[i] !== b[i]) return a[i] > b[i];
    }
    return true;
  };
  const staticEl = document.querySelector("[data-launcher-version]");
  const staticVer = parseVer(staticEl && staticEl.textContent) || [0, 0, 0];

  fetch("https://masterqc819.github.io/boltai-files/hypercity-launcher/latest.json", { cache: "no-store" })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(m => {
      const ver = parseVer(m && m.version);
      if (!ver || !verGte(ver, staticVer)) return; /* stale manifest: keep static release */
      const version = ver.join(".");
      const ghOk = u => /^https:\/\/github\.com\/masterqc819\/boltai-files\/releases\/download\//.test(String(u || ""));
      const useInstaller = ghOk(m.installer_url) && /^[0-9a-f]{64}$/i.test(String(m.installer_sha256 || ""));
      const dlUrl = useInstaller ? m.installer_url : m.zip_url;
      const dlSha = useInstaller ? m.installer_sha256 : m.sha256;
      const dlBytes = useInstaller ? m.installer_bytes : m.bytes;
      const shaOk = /^[0-9a-f]{64}$/i.test(String(dlSha || ""));
      if (!ghOk(dlUrl) || !shaOk) return; /* incomplete manifest: keep static release */
      document.querySelectorAll("[data-launcher-version]").forEach(el => el.textContent = "v" + version);
      if (dlBytes > 0) document.querySelectorAll("[data-launcher-size]").forEach(el => el.textContent = fmt(dlBytes) + (useInstaller ? " · installer" : " · single zip"));
      document.querySelectorAll("[data-launcher-download]").forEach(el => { el.href = dlUrl; if (useInstaller) el.textContent = "Download PC installer"; });
      document.querySelectorAll("[data-launcher-release]").forEach(el =>
        el.href = "https://github.com/masterqc819/boltai-files/releases/tag/hypercity-launcher-v" + version);
      document.querySelectorAll("[data-launcher-sha]").forEach(el => {
        el.textContent = dlSha.slice(0, 12) + "…" + dlSha.slice(-5);
        const pill = el.closest(".sha-pill");
        if (pill) { pill.dataset.sha = dlSha; pill.title = dlSha; }
      });
      const notes = $("launcherNotes");
      if (notes && m.notes) notes.textContent = String(m.notes).split("\n")[0].slice(0, 200);
    }).catch(() => { /* static fallback stays */ });
})();
