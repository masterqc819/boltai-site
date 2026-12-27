/* Status page: Worker health, manifest versions, LiveChat, relay. Honest states. */
(async () => {
  const cfg = window.HYPERCORE_CONFIG, grid = document.getElementById("statusGrid");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const card = (tag, h, p) => `<article class="card"><span class="tag cyan">${esc(tag)}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></article>`;
  const cards = [];
  try { const r = await fetch(cfg.workerBase + "/api/health", {cache:"no-store"}); const h = await r.json().catch(()=>({}));
    cards.push(card("Worker", r.ok ? "Online" : "HTTP " + r.status, "Version " + (h.version||"—") + " · storage " + (h.storage||"—"))); }
  catch { cards.push(card("Worker", "Unreachable", "Health check failed from this browser.")); }
  try { const m = await (await fetch(cfg.manifestUrl, {cache:"no-store"})).json();
    cards.push(card("Android live", "v" + m.app.version + " · code " + m.app.versionCode, "Auto-update manifest on GitHub Pages."));
    cards.push(card("Windows live", "v" + m.windows.version, "Single zip, SHA-256 verified."));
    cards.push(card("Gen1 live", "v" + m.gen1.version, "Split model parts, verified in-app.")); }
  catch { cards.push(card("Manifest", "Unreachable", "GitHub Pages manifest did not load.")); }
  try { const r = await fetch(cfg.workerBase + "/api/clustermap", {cache:"no-store"}); const d = await r.json().catch(()=>({}));
    cards.push(card("Cluster relay", d.relay === "durable-object" ? "Live" : (d.relay||"Unknown"), "Remote invite rooms on the Worker Durable Object.")); }
  catch { cards.push(card("Cluster relay", "Unreachable", "Cluster map endpoint did not answer.")); }
  try { const r = await fetch(cfg.workerBase + "/api/livechat?limit=1", {cache:"no-store"}); const d = await r.json().catch(()=>({}));
    if (r.ok) cards.push(card("LiveChat", "Online", "Same room as Android and Windows."));
    else if (JSON.stringify(d).includes("KV list() limit")) cards.push(card("LiveChat", "KV daily limit hit", "Free Worker KV list limit reached for today. Messages are not faked; posting/reading resumes when the limit resets or listing moves off KV."));
    else cards.push(card("LiveChat", "HTTP " + r.status, "LiveChat endpoint returned an error.")); }
  catch { cards.push(card("LiveChat", "Unreachable", "LiveChat check failed from this browser.")); }
  cards.push(card("Website", location.protocol === "https:" ? "HTTPS" : "HTTP for now", "coreclips.xyz on GitHub Pages with HTTPS."));
  grid.innerHTML = cards.join("");
  document.getElementById("statusChecked").textContent = "Checked " + new Date().toLocaleString() + " from this browser.";
})();
