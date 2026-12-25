/* Profile page. Server truth from GET /api/auth/me. Worker audit
   (backup-current/worker.js): no profile-update, password-change,
   delete-account or logout endpoint exists. Extras are local-only
   and labeled; unavailable actions are explained, never faked. */
(() => {
  const root = document.getElementById("profileRoot");
  const esc = BoltAuth.esc;
  const fmtDate = v => { const d = new Date(v); return isNaN(d) ? "—" : d.toLocaleString([], {dateStyle:"medium", timeStyle:"short"}); };
  const fmt = n => !n ? "—" : n > 1e9 ? (n/1e9).toFixed(2)+" GB" : (n/1e6).toFixed(1)+" MB";

  async function render() {
    const user = BoltAuth.user;
    if (!BoltAuth.token || !user) {
      root.innerHTML = `<div class="card"><h3>Sign in to see your profile</h3>
        <p>Your BoltAi account works on web, Android and Windows.</p>
        <div class="cta-row"><a class="btn primary" href="index.html#account">Sign in</a><a class="btn ghost" href="index.html#account">Register</a></div></div>`;
      return;
    }
    const ex = BoltAuth.profileExtras();
    const name = ex.displayName || user.displayName || user.username;
    const admin = String(user.role||"").toLowerCase() === "admin";
    root.innerHTML = `
    ${BoltAuth.mock ? '<p class="mock-banner">MOCK profile state for screenshots — not a real session.</p>' : ""}
    <div class="profile-grid">
      <section class="card profile-card">
        <div class="profile-head">
          <span class="avatar big" style="--av:${esc(ex.color||"#22d3ee")}">${esc(BoltAuth.initials({displayName:name,username:user.username}))}</span>
          <div><h2>${esc(name)}</h2><p class="muted">@${esc(user.username)} ${admin ? '<span class="role-badge">Admin</span>' : '<span class="tag cyan">Member</span>'}</p>
          <p>${esc(ex.bio || "No bio yet — add one below (saved on this device).")}</p></div>
        </div>
        <div class="account-row"><span>Username</span><strong>${esc(user.username)}</strong></div>
        <div class="account-row"><span>Server display name</span><strong>${esc(user.displayName||"—")}</strong></div>
        <div class="account-row"><span>Email</span><strong>${esc(user.email||"Not set")}</strong></div>
        <div class="account-row"><span>Role (server)</span><strong>${esc(user.role||"user")}</strong></div>
        <div class="account-row"><span>Member since</span><strong>${esc(fmtDate(user.createdAt))}</strong></div>
        <div class="account-row"><span>Last login</span><strong>${esc(fmtDate(user.lastLoginAt))}</strong></div>
        <div class="account-row"><span>LiveChat identity</span><strong>${esc(user.displayName||user.username)}</strong></div>
        <p class="fine">Account fields above come from the Worker <code>/api/auth/me</code> and match the apps.</p>
      </section>
      <section class="card">
        <h3>Edit profile extras</h3>
        <p class="fine">The Worker has no profile-update API yet, so display name override, bio and avatar color are <strong>saved on this device only</strong> and labeled as such. They do not sync to the apps yet.</p>
        <form id="extrasForm">
          <label>Display name (local)<input id="exName" maxlength="40" value="${esc(ex.displayName||"")}" placeholder="${esc(user.displayName||user.username)}"></label>
          <label>Bio (local)<input id="exBio" maxlength="140" value="${esc(ex.bio||"")}" placeholder="Made in Québec…"></label>
          <label>Avatar color
            <span class="swatches">${["#22d3ee","#7c3aed","#34d399","#f59e0b","#ec4899","#2563eb"].map(c =>
              `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Avatar color ${c}"></button>`).join("")}</span>
          </label>
          <button class="btn primary full" type="submit">Save on this device</button>
          <p class="fine" id="extrasStatus"></p>
        </form>
      </section>
      <section class="card"><h3>My downloads</h3><div id="myDownloads"><p class="muted">Loading live versions…</p></div></section>
      <section class="card"><h3>Devices &amp; Cluster</h3><div id="myCluster"><p class="muted">Checking Cluster relay…</p></div>
        <p class="fine">There is no per-user device registry on the Worker yet, so this shows live relay state, not invented devices. Your nodes appear in the apps' Cluster screens.</p></section>
      <section class="card"><h3>Sessions</h3><div id="mySessions"><p class="muted">Loading sessions…</p></div>
        <button class="btn ghost full" id="profileLogout" type="button">Logout on this browser</button>
        <p class="fine">The Worker has no logout endpoint yet: logout clears the token stored in this browser. Other devices stay signed in.</p></section>
      <section class="card danger-zone"><h3>Password &amp; account</h3>
        <p><strong>Change password:</strong> not available yet — the Worker has no password-change endpoint, so there is no fake form here. Ask the admin if you are locked out.</p>
        <p><strong>Delete account:</strong> not available yet — no delete endpoint exists on the Worker. Nothing on this page pretends otherwise.</p>
        ${admin ? '<a class="btn ghost" href="index.html#admin">Open Admin users</a>' : ""}
      </section>
    </div>`;
    let color = ex.color || "#22d3ee";
    root.querySelectorAll(".swatch").forEach(b => b.onclick = () => { color = b.dataset.color; });
    document.getElementById("extrasForm").onsubmit = e => {
      e.preventDefault();
      const data = {displayName: document.getElementById("exName").value.trim(),
                    bio: document.getElementById("exBio").value.trim(), color};
      localStorage.setItem("boltai_profile_" + user.username, JSON.stringify(data));
      BoltAuth.renderNav(); render();
    };
    document.getElementById("profileLogout").onclick = () => BoltAuth.logout();
    // downloads
    try {
      const m = await (await fetch(window.HYPERCORE_CONFIG.manifestUrl, {cache:"no-store"})).json();
      document.getElementById("myDownloads").innerHTML = [
        ["Android", "v"+m.app.version+" · code "+m.app.versionCode+" · "+fmt(m.app.bytes), m.app.apk_url],
        ["Windows", "v"+m.windows.version+" · "+fmt(m.windows.bytes)+" · "+(m.windows.parts?.length||0)+" parts", "index.html#downloads"],
        ["Gen1", "v"+m.gen1.version+" · "+fmt(m.gen1.model_bytes), "gen1.html"]
      ].map(([t,p,h]) => `<div class="account-row"><span>${t}<br><small class="muted">${esc(p)}</small></span><a class="btn small ghost" href="${esc(h)}">Get</a></div>`).join("");
    } catch { document.getElementById("myDownloads").innerHTML = '<p class="muted">Manifest unreachable — see Downloads.</p>'; }
    // cluster
    try {
      const d = await (await fetch(window.HYPERCORE_CONFIG.workerBase + "/api/clustermap", {cache:"no-store"})).json();
      document.getElementById("myCluster").innerHTML =
        `<div class="account-row"><span>Relay</span><strong>${d.relay==="durable-object" ? "Live" : esc(d.relay||"Unknown")}</strong></div>
         <div class="account-row"><span>Directory nodes</span><strong>${(d.nodes||[]).length}</strong></div>
         <a class="btn small ghost" href="cluster.html">How Cluster works</a>`;
    } catch { document.getElementById("myCluster").innerHTML = '<p class="muted">Cluster endpoint unreachable.</p>'; }
    // sessions (auth; KV list limit may bite — honest)
    const sess = document.getElementById("mySessions");
    if (BoltAuth.mock) { sess.innerHTML = '<div class="account-row"><span>Active sessions</span><strong>1 (mock)</strong></div>'; return; }
    try {
      const d = await BoltAuth.api("/api/sessions");
      const list = d.sessions || [];
      sess.innerHTML = `<div class="account-row"><span>Active sessions (all users, server count)</span><strong>${list.length}</strong></div>
        <p class="fine">Session IDs are not shown. This endpoint lists server sessions; per-user session management is not built yet.</p>`;
    } catch (e) {
      sess.innerHTML = `<p class="muted">Sessions unavailable: ${esc(e.message)}${String(e.message).includes("KV list") ? " — free KV daily limit, honest state." : ""}</p>`;
    }
  }
  BoltAuth.onChange(render);
  render();
})();
