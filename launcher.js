/* HyperCity Launcher live manifest fill (same manifest the launcher updater uses).
   Static HTML carries the last verified release as fallback; anything the
   manifest returns is validated before it touches a link or label. */
(() => {
  const $ = id => document.getElementById(id);
  if (!$("launcherDownload")) return;
  const fmt = n => !n ? "—" : (n / 1e6).toFixed(1) + " MB";
  fetch("https://masterqc819.github.io/boltai-files/hypercity-launcher/latest.json", { cache: "no-store" })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(m => {
      if (!m || !/^\d+\.\d+\.\d+$/.test(String(m.version || ""))) return;
      const ghOk = u => /^https:\/\/github\.com\/masterqc819\/boltai-files\/releases\/download\//.test(String(u || ""));
      const useInstaller = ghOk(m.installer_url) && /^[0-9a-f]{64}$/i.test(String(m.installer_sha256 || ""));
      const dlUrl = useInstaller ? m.installer_url : m.zip_url;
      const dlSha = useInstaller ? m.installer_sha256 : m.sha256;
      const dlBytes = useInstaller ? m.installer_bytes : m.bytes;
      const shaOk = /^[0-9a-f]{64}$/i.test(String(dlSha || ""));
      document.querySelectorAll("[data-launcher-version]").forEach(el => el.textContent = "v" + m.version);
      if (dlBytes > 0) document.querySelectorAll("[data-launcher-size]").forEach(el => el.textContent = fmt(dlBytes) + (useInstaller ? " · installer" : " · single zip"));
      if (ghOk(dlUrl)) document.querySelectorAll("[data-launcher-download]").forEach(el => { el.href = dlUrl; if (useInstaller) el.textContent = "Download Launcher installer"; });
      document.querySelectorAll("[data-launcher-release]").forEach(el =>
        el.href = "https://github.com/masterqc819/boltai-files/releases/tag/hypercity-launcher-v" + m.version);
      if (shaOk) document.querySelectorAll("[data-launcher-sha]").forEach(el => {
        el.textContent = dlSha.slice(0, 12) + "…" + dlSha.slice(-6);
        const pill = el.closest(".sha-pill");
        if (pill) { pill.dataset.sha = dlSha; pill.title = dlSha; }
      });
      const notes = $("launcherNotes");
      if (notes && m.notes) notes.textContent = String(m.notes).split("\n")[0];
    }).catch(() => { /* static fallback stays */ });
})();
