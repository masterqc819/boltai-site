(() => {
  const cfg = window.HYPERCORE_CONFIG;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmtBytes = n => !n ? "—" : n > 1e9 ? (n/1e9).toFixed(2)+" GB" : (n/1e6).toFixed(1)+" MB";
  const fmtDate = v => { const d = new Date(v); return isNaN(d) ? "—" : d.toLocaleString([], {dateStyle:"medium", timeStyle:"short"}); };
  let token = BoltAuth.token, user = BoltAuth.user;
  BoltAuth.onChange(st => { token = st.token; user = st.user; renderSession(); });

  async function api(path, opts = {}) {
    const headers = {"content-type":"application/json", ...(opts.headers || {})};
    if (token) headers.authorization = "Bearer " + token;
    const res = await fetch(cfg.workerBase + path, {...opts, headers});
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e=new Error(data?.error?.message || data?.error || ("HTTP " + res.status)); e.status=res.status; if((res.status===401||res.status===403)&&token) BoltAuth.logout(); throw e; }
    return data;
  }

  async function loadManifest() {
    try {
      const res = await fetch(cfg.manifestUrl, {cache:"no-store"});
      if (!res.ok) throw new Error("HTTP " + res.status);
      const m = await res.json();
      const app = m.app || {}, gen1 = m.gen1 || {};
      $("androidVersion").textContent = app.version ? "v" + app.version + " · code " + app.versionCode : "—";
      $("androidSize").textContent = fmtBytes(app.bytes);
      $("androidSha").textContent = app.sha256 || "—";
      if (app.apk_url) { $("androidDownload").href = app.apk_url; $("heroDownload").href = app.apk_url; }
      $("androidStatus").textContent = "Manifest live";
      $("statVersion").textContent = app.version ? "v" + app.version : "Live";
      $("gen1Version").textContent = gen1.version ? "v" + gen1.version : "—";
      $("gen1Size").textContent = fmtBytes(gen1.model_bytes);
      $("gen1Sha").textContent = gen1.model_sha256 || "—";
      $("gen1Status").textContent = gen1.format ? gen1.format + " parts" : "Manifest live";
    } catch (e) {
      $("androidStatus").textContent = "Showing last known · live check failed";
      $("gen1Status").textContent = "Showing last known";
    }
    $("windowsVersion").textContent = cfg.windows.version;
    if (cfg.windows.url) $("windowsDownload").href = cfg.windows.url;
    $("windowsNote").textContent = cfg.windows.note + " SmartScreen: More info → Run anyway.";
  }

  function renderSession() {
    const signed = !!(token && user);
    $("chatIdentity").textContent = signed ? "Posting as " + user.username : "Guest · sign in to post";
    $("chatInput").disabled = !signed;
    $("chatSend").disabled = !signed;
    $("chatInput").placeholder = signed ? "Message LiveChat…" : "Sign in to message…";
    $("logoutBtn").classList.toggle("hidden", !signed);
    $("authTabs").classList.toggle("hidden", signed);
    $("authForm").classList.toggle("hidden", signed);
    const sp=$("signedPanel"); sp.classList.toggle("hidden", !signed);
    if (signed) { const admin=String(user.role||"").toLowerCase()==="admin";
      sp.innerHTML=`<div class="signed-box"><h3>Signed in as ${esc(user.username)}</h3><p class="fine">Role: <strong>${esc(user.role||"user")}</strong>${user.email?` · ${esc(user.email)}`:""}</p><div class="signed-actions"><a class="btn primary" href="profile.html">Profile</a>${admin?'<a class="btn ghost" href="#admin">Admin users</a>':""}<a class="btn ghost" href="#livechat">LiveChat</a></div></div>`;
    } else sp.innerHTML="";
    $("accountCard").innerHTML = signed
      ? `<h3>Signed in</h3><div class="account-row"><span>Username</span><strong>${esc(user.username)}</strong></div><div class="account-row"><span>Role</span><strong>${esc(user.role || "user")}</strong></div>${user.email ? `<div class="account-row"><span>Email</span><strong>${esc(user.email)}</strong></div>` : ""}<p class="fine">Same account works in Bolt AI Android and Windows.</p>`
      : `<h3>Not signed in</h3><p>Downloads are public. Sign in for LiveChat posting and, if your server role is admin, the registered-users panel.</p>`;
    const admin = signed && String(user.role || "").toLowerCase() === "admin";
    $("admin").classList.toggle("hidden", !admin);
    if (admin) loadAdmin();
  }

  async function refreshMe() { await BoltAuth.validate(); token = BoltAuth.token; user = BoltAuth.user; renderSession(); }

  let authMode = "login";
  function setAuthMode(mode) {
    authMode = mode;
    $("tabLogin").classList.toggle("active", mode === "login");
    $("tabRegister").classList.toggle("active", mode === "register");
    $("tabLogin").setAttribute("aria-selected", mode === "login"); $("tabRegister").setAttribute("aria-selected", mode === "register");
    $("tabLogin").tabIndex = mode === "login" ? 0 : -1; $("tabRegister").tabIndex = mode === "register" ? 0 : -1;
    $("authForm").setAttribute("aria-labelledby", mode === "login" ? "tabLogin" : "tabRegister");
    $("authSubmit").textContent = mode === "login" ? "Sign in" : "Create account";
    $("authPassword").autocomplete = mode === "login" ? "current-password" : "new-password";
    $("authEmailWrap").classList.toggle("hidden", mode !== "register");
    $("authNameWrap").classList.toggle("hidden", mode !== "register");
  }
  $("tabLogin").onclick = () => setAuthMode("login");
  $("tabRegister").onclick = () => setAuthMode("register");
  $("authForm").onsubmit = async e => {
    e.preventDefault();
    const username = $("authUsername").value.trim();
    const password = $("authPassword").value;
    $("authStatus").textContent = authMode === "login" ? "Signing in…" : "Creating account…";
    try {
      const data = await api("/api/auth/" + authMode, {method:"POST", body:JSON.stringify(authMode === "register" ? {username, password, email:$("authEmail").value.trim(), displayName:$("authDisplayName").value.trim()} : {username, password})});
      token = data.token || data.access_token || "";
      user = data.user || {username, role:"user"};
      if (!token) throw new Error("Server did not return a session token");
      BoltAuth.setSession(token, user);
      $("authPassword").value = "";
      $("authStatus").textContent = "Signed in as " + user.username + ".";
      await refreshMe(); loadChat();
    } catch (err) { $("authStatus").textContent = err.message; }
  };
  $("logoutBtn").onclick = async () => {
    BoltAuth.logout(); token = ""; user = null; // no server logout endpoint; clears this browser
    renderSession(); loadChat();
  };

  async function loadChat() {
    try {
      const data = await api("/api/livechat?limit=100");
      const messages = Array.isArray(data.messages) ? data.messages : [];
      $("chatMessages").innerHTML = messages.length ? messages.map(m => `
        <div class="msg ${user && m.name === user.username ? "mine" : ""}">
          <div class="msg-head"><span>${esc(m.name || "guest")}</span><time>${esc(fmtDate(m.createdAt))}</time></div>
          <p>${esc(m.text || "")}</p>
        </div>`).join("") : `<p class="muted">No messages yet. Start the room.</p>`;
      $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
      const recent = [...new Map(messages.slice(-40).reverse().map(m => [m.name, m])).values()].slice(0, 8);
      $("recentSenders").innerHTML = recent.length
        ? recent.map(m => `<span class="chip">${esc(m.name || "guest")}</span>`).join("")
        : `<span class="muted">No recent senders</span>`;
      $("chatStatus").textContent = "Connected to Worker · " + messages.length + " messages · refreshes every 8 seconds";
    } catch (e) {
      $("chatStatus").textContent = String(e.message).includes("KV list() limit")
        ? "LiveChat paused: free Worker KV daily list limit hit. Messages are not faked — it resumes when the limit resets."
        : "LiveChat unavailable: " + e.message;
    }
  }
  $("chatForm").onsubmit = async e => {
    e.preventDefault();
    const text = $("chatInput").value.trim();
    if (!text || !user) return;
    $("chatSend").disabled = true;
    try {
      await api("/api/livechat", {method:"POST", body:JSON.stringify({text, name:user.username, username:user.username})});
      $("chatInput").value = "";
      await loadChat();
    } catch (err) { $("chatStatus").textContent = "Send failed: " + err.message; }
    finally { $("chatSend").disabled = !user; }
  };

  const safeUser = u => ({
    username: u.username || u.name || u.user || "—",
    email: u.email || "—",
    role: u.role || u.plan || "user",
    created: u.createdAt || u.created_at || u.registeredAt || u.registered_at || u.created,
    seen: u.lastSeenAt || u.last_seen_at || u.lastLoginAt || u.last_login_at || u.updatedAt || u.updated_at
  });
  let adminUsers = [];
  function renderAdmin() {
    const q = $("adminSearch").value.trim().toLowerCase();
    const rows = adminUsers.map(safeUser)
      .filter(u => !q || JSON.stringify(u).toLowerCase().includes(q))
      .sort((a,b) => new Date(b.created || 0) - new Date(a.created || 0));
    $("adminUsers").innerHTML = rows.length ? rows.map(u => `<tr>
      <td><strong>${esc(u.username)}</strong></td><td>${esc(u.email)}</td>
      <td class="${String(u.role).toLowerCase() === "admin" ? "role-admin" : "role-user"}">${esc(u.role)}</td>
      <td>${esc(fmtDate(u.created))}</td><td>${esc(fmtDate(u.seen))}</td></tr>`).join("")
      : `<tr><td colspan="5" class="muted">No users match.</td></tr>`;
  }
  async function loadAdmin() {
    $("adminStatus").textContent = "Loading registered users…";
    try {
      const [usersData, statsData] = await Promise.all([
        api("/api/users"),
        api("/api/admin/stats").catch(e => ({error:e.message}))
      ]);
      adminUsers = Array.isArray(usersData) ? usersData : (usersData.users || usersData.data || []);
      const stats = statsData.stats || statsData || {};
      const cards = [
        ["Registered users", adminUsers.length],
        ["Admins", adminUsers.map(safeUser).filter(u => String(u.role).toLowerCase() === "admin").length],
        ["Server stats", stats.error ? "Unavailable" : (stats.users ?? stats.totalUsers ?? stats.userCount ?? "Live")]
      ];
      $("adminStats").innerHTML = cards.map(([k,v]) => `<div class="card"><p class="eyebrow">${esc(k)}</p><h3>${esc(v)}</h3></div>`).join("");
      renderAdmin();
      $("adminStatus").textContent = "Loaded from Worker with admin role. Sensitive fields are filtered out before rendering.";
    } catch (e) {
      $("adminStatus").textContent = "Admin load failed: " + e.message;
    }
  }
  $("adminSearch").oninput = renderAdmin;
  $("adminRefresh").onclick = loadAdmin;

  loadManifest();
  renderSession(); // cached identity immediately, no Login flash
  refreshMe();
  loadChat();
  setInterval(loadChat, 8000);
})();

/* BoltAi amazing upgrade: nav, reveal, live status */
(() => {
  const cfg = window.HYPERCORE_CONFIG, $ = id => document.getElementById(id);
  const toggle = $("navToggle"), nav = $("mainNav");
  if (toggle && nav) {
    toggle.onclick = () => { const open = nav.classList.toggle("open"); toggle.setAttribute("aria-expanded", open); };
    nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); toggle.setAttribute("aria-expanded","false"); } });
  }
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove("pre"); e.target.classList.add("in"); io.unobserve(e.target); } }), {threshold:0,rootMargin:"0px 0px -5% 0px"}) : null;
  document.querySelectorAll(".reveal").forEach(el => { const r=el.getBoundingClientRect(); if (r.top >= innerHeight && io) { el.classList.add("pre"); io.observe(el); } else el.classList.add("in"); });
  (async () => {
    try {
      const r = await fetch(cfg.workerBase + "/health", {cache:"no-store"});
      const h = await r.json().catch(() => ({}));
      $("statusWorker").textContent = r.ok ? "Online · v" + (h.version || "live") : "HTTP " + r.status;
    } catch { $("statusWorker").textContent = "Unreachable from here"; }
    try {
      const r = await fetch(cfg.manifestUrl, {cache:"no-store"}); const m = await r.json();
      if (m.app) $("statusAndroid").textContent = "v" + m.app.version + " · code " + m.app.versionCode;
      if (m.gen1) $("statusGen1").textContent = "v" + m.gen1.version;
      if (m.windows) { $("statusWindows").textContent = "v" + m.windows.version;
        $("windowsVersion").textContent = m.windows.version;
        $("windowsNote").textContent = "Single zip download, SHA-256 verified by the app updater. SmartScreen: More info → Run anyway.";
        $("windowsDownload").href = m.windows.zip_url || ("https://github.com/masterqc819/boltai-files/releases/tag/boltai-windows-v" + m.windows.version); }
      $("statusChat").textContent = "Same room as apps";
    } catch { $("statusChat").textContent = "Last known values shown"; }
  })();
})();
/* Anchor landing: reveal target instantly, no blank sections */
(() => {
  const go = () => {
    if (!location.hash) return;
    const el = document.querySelector(location.hash);
    if (!el) return;
    document.querySelectorAll(".reveal").forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 1.2) { s.classList.remove("pre"); s.classList.add("in"); } });
    el.classList.remove("pre"); el.classList.add("in"); el.scrollIntoView({block:"start",behavior:"instant"});
  };
  addEventListener("hashchange", () => setTimeout(go, 60));
  setTimeout(go, 120); setTimeout(go, 900);
})();

setTimeout(()=>document.documentElement.classList.add('smooth'),1500);
/* ?shot=<section> instant landing for screenshots/deep links */
(() => { const s = new URLSearchParams(location.search).get("shot"); if (!s) return;
  const jump = () => { const el = document.getElementById(s); if (!el) return;
    document.querySelectorAll(".reveal").forEach(x => { x.classList.remove("pre"); x.classList.add("in"); });
    window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 76); };
  setTimeout(jump, 300); setTimeout(jump, 1500); })();
