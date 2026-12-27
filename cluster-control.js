/* Cluster Control: owner-only remote panel. Commands queue on the Worker;
   the phone/PC node executes only after local approval in Bolt AI.
   No RPC port is ever contacted from this page. */
(() => {
  const root = document.getElementById("ccRoot");
  if (!root) return;
  const esc = s => window.BoltAuth?.esc ? BoltAuth.esc(s) : String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let timer = null, selected = "";

  function guest() {
    root.innerHTML = `<div class="card"><h2>Sign in to control your Cluster</h2>
      <p>Only nodes registered to <strong>your</strong> BoltAi account appear here. Nobody else — admin included — can command your phone or PC.</p>
      <div class="cta-row"><a class="btn primary" href="index.html#account">Sign in</a>
      <a class="btn ghost" href="cluster.html">How Cluster works</a></div></div>`;
  }

  async function send(nodeId, type, payload) {
    const btns = root.querySelectorAll("button"); btns.forEach(b => b.disabled = true);
    try {
      await BoltAuth.api(`/api/cluster/nodes/${encodeURIComponent(nodeId)}/commands`,
        { method: "POST", body: JSON.stringify({ type, payload }) });
      note(`Queued “${type}” — approve it on the device. It expires in 5 minutes.`);
    } catch (e) { note(e.message, true); }
    await refresh();
  }
  function note(msg, bad) {
    const n = document.getElementById("ccNote");
    if (n) { n.textContent = msg; n.className = "cc-note" + (bad ? " bad" : ""); }
  }

  function nodeCard(n) {
    const dot = n.online ? "on" : "off";
    const seen = n.lastSeenMs ? new Date(n.lastSeenMs).toLocaleTimeString() : "—";
    return `<article class="card cc-node" data-node="${esc(n.id)}">
      <div class="card-top"><h3><span class="cc-dot ${dot}" aria-hidden="true"></span>${esc(n.name)}</h3>
      <span class="status">${n.online ? "Online" : "Offline"} · ${esc(n.platform)} · seen ${esc(seen)}</span></div>
      <p>${n.clusterRunning ? "Cluster running" : "Cluster stopped"}${n.model ? " · Model: " + esc(n.model) : ""}${n.appVersion ? " · Bolt AI " + esc(n.appVersion) : ""}</p>
      ${n.status ? `<p class="muted">${esc(n.status)}</p>` : ""}
      <div class="cc-actions">
        <button class="btn primary" data-cmd="start" ${n.online ? "" : "disabled"}>Start Cluster</button>
        <button class="btn ghost" data-cmd="stop" ${n.online ? "" : "disabled"}>Stop</button>
      </div>
      <label class="cc-field">Load model
        <span><input data-model placeholder="Model name" maxlength="200">
        <button class="btn ghost" data-cmd="model" ${n.online ? "" : "disabled"}>Load</button></span></label>
      <label class="cc-field">Send task
        <span><input data-task placeholder="Ask your Cluster…" maxlength="4000">
        <button class="btn ghost" data-cmd="task" ${n.online ? "" : "disabled"}>Send</button></span></label>
      <p class="muted cc-approve">Every command waits for approval on the device itself.</p>
      <div class="cc-history" data-history></div>
    </article>`;
  }

  async function history(nodeId, box) {
    try {
      const { commands } = await BoltAuth.api(`/api/cluster/nodes/${encodeURIComponent(nodeId)}/commands`);
      if (!commands?.length) { box.innerHTML = ""; return; }
      box.innerHTML = "<h4>Recent commands</h4>" + commands.slice(0, 8).map(c =>
        `<p class="cc-cmd"><span class="tag cyan">${esc(c.type)}</span> ${esc(c.status)}` +
        `${c.result?.detail ? " — " + esc(c.result.detail) : ""}` +
        ` <span class="muted">${new Date(c.createdMs).toLocaleTimeString()}</span></p>`).join("");
    } catch { box.innerHTML = ""; }
  }

  async function refresh() {
    if (!BoltAuth.token) { guest(); return; }
    try {
      const { nodes } = await BoltAuth.api("/api/cluster/nodes");
      if (!nodes?.length) {
        root.innerHTML = `<div class="card"><h2>No nodes yet</h2>
          <p>Open Bolt AI on your phone or PC, sign in with this same account, and open Cluster once. Your node registers itself here — no port to open, ever.</p>
          <p class="muted">This page refreshes automatically.</p></div><p id="ccNote" class="cc-note" role="status"></p>`;
        return;
      }
      const keep = {};
      root.querySelectorAll("[data-node]").forEach(el => {
        keep[el.dataset.node] = { model: el.querySelector("[data-model]")?.value || "", task: el.querySelector("[data-task]")?.value || "" };
      });
      root.innerHTML = `<p id="ccNote" class="cc-note" role="status"></p><div class="grid two">` +
        nodes.map(nodeCard).join("") + "</div>";
      root.querySelectorAll("[data-node]").forEach(el => {
        const id = el.dataset.node;
        if (keep[id]) { el.querySelector("[data-model]").value = keep[id].model; el.querySelector("[data-task]").value = keep[id].task; }
        el.querySelectorAll("[data-cmd]").forEach(b => b.onclick = () => {
          const type = b.dataset.cmd;
          const payload = type === "model" ? { model: el.querySelector("[data-model]").value.trim() }
            : type === "task" ? { task: el.querySelector("[data-task]").value.trim() } : {};
          if ((type === "model" && !payload.model) || (type === "task" && !payload.task)) { note("Type something first.", true); return; }
          if (type === "stop" && !confirm("Stop Cluster on this device? It still needs approval there.")) return;
          send(id, type, payload);
        });
        history(id, el.querySelector("[data-history]"));
      });
    } catch (e) {
      root.innerHTML = `<div class="card"><h2>Cluster Control not reachable yet</h2>
        <p>${esc(e.message)}</p><p class="muted">If this says “not found”, the Worker update is still deploying. Retrying automatically…</p></div>`;
    }
  }

  function start() { refresh(); clearInterval(timer); timer = setInterval(() => {
    if (!document.hidden && !root.contains(document.activeElement?.closest?.("input"))) refresh();
  }, 10000); }
  if (window.BoltAuth) { BoltAuth.onChange(start); }
  start();
})();
