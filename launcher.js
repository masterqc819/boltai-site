/* HyperCity Launcher live manifest fill (same manifest the launcher updater uses). */
(() => {
  const $ = id => document.getElementById(id);
  if (!$("launcherDownload")) return;
  const fmt = n => !n ? "—" : (n / 1e6).toFixed(1) + " MB";
  fetch("https://masterqc819.github.io/boltai-files/hypercity-launcher/latest.json", { cache: "no-store" })
    .then(r => r.json()).then(m => {
      if (!m || !m.zip_url) return;
      document.querySelectorAll("[data-launcher-version]").forEach(el => el.textContent = "v" + m.version);
      document.querySelectorAll("[data-launcher-size]").forEach(el => el.textContent = fmt(m.bytes) + " · single zip");
      document.querySelectorAll("[data-launcher-download]").forEach(el => el.href = m.zip_url);
      document.querySelectorAll("[data-launcher-sha]").forEach(el => {
        el.textContent = (m.sha256 || "").slice(0, 12) + "…" + (m.sha256 || "").slice(-6);
        const pill = el.closest(".sha-pill");
        if (pill && m.sha256) { pill.dataset.sha = m.sha256; pill.title = m.sha256; }
      });
      const notes = $("launcherNotes");
      if (notes && m.notes) notes.textContent = m.notes.split("\n")[0];
    }).catch(() => { /* static fallback stays */ });
})();
