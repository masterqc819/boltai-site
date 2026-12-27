/* BoltAi shared session + nav. Root bug fixed: top bar was static
   "Sign in" HTML that renderSession() never touched. Now the nav is
   rendered from the stored session synchronously, then validated
   against GET /api/auth/me. Only 401/403 clears the session;
   network failures keep the cached identity with a note. */
(() => {
  const cfg = window.HYPERCORE_CONFIG || {};
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const isLocal = ["localhost","127.0.0.1"].includes(location.hostname);
  const mock = isLocal && new URLSearchParams(location.search).get("mock");
  let token = localStorage.getItem("hc_token") || "";
  let user = null;
  try { user = JSON.parse(localStorage.getItem("hc_user") || "null"); } catch {}
  if (mock) { // screenshot/test state, localhost only, clearly labeled
    token = "mock-token";
    user = {username:"yannick", displayName:"Yan", email:"yan@example.com", role:"admin",
            createdAt:"2026-12-24T12:00:00Z", lastLoginAt:new Date().toISOString(), id:"usr_mock"};
  }
  const listeners = [];
  const initials = u => (u?.displayName || u?.username || "?").trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
  const profileExtras = () => { try { return JSON.parse(localStorage.getItem("boltai_profile_" + (user?.username||"")) || "{}"); } catch { return {}; } };

  function renderNav(note) {
    document.querySelectorAll("[data-auth-nav]").forEach(box => {
      if (token && user) {
        const ex = profileExtras();
        const name = ex.displayName || user.displayName || user.username;
        const admin = String(user.role||"").toLowerCase() === "admin";
        box.innerHTML = `
          <div class="user-menu">
            <button class="user-btn" type="button" aria-haspopup="menu" aria-expanded="false" title="${esc(note||"Signed in")}">
              <span class="avatar" style="--av:${/^#[0-9a-f]{6}$/i.test(ex.color||"")?ex.color:"#22d3ee"}">${esc(initials({displayName:name,username:user.username}))}</span>
              <span class="user-name">${esc(name)}</span>
              ${admin ? '<span class="role-badge">Admin</span>' : ""}
              <span class="caret" aria-hidden="true">▾</span>
            </button>
            <div class="user-dropdown" role="menu" hidden>
              <div class="user-head"><strong>${esc(name)}</strong><span>@${esc(user.username)} · ${esc(user.role||"user")}</span></div>
              <a role="menuitem" href="profile.html">Profile</a>
              ${admin ? '<a role="menuitem" href="index.html#admin">Admin users</a>' : ""}
              <a role="menuitem" href="cluster-control.html">Cluster Control</a>
              <a role="menuitem" href="#livechat">LiveChat</a>
              <a role="menuitem" href="index.html#downloads">Downloads</a>
              <button role="menuitem" type="button" data-logout>Logout</button>
            </div>
          </div>`;
        const btn = box.querySelector(".user-btn"), dd = box.querySelector(".user-dropdown");
        btn.onclick = e => { e.stopPropagation(); const open = dd.hidden; dd.hidden = !open; btn.setAttribute("aria-expanded", open); };
        dd.addEventListener("keydown", e => { if (e.key === "Escape") { dd.hidden = true; btn.setAttribute("aria-expanded","false"); btn.focus(); } });
        box.querySelector("[data-logout]").onclick = () => BoltAuth.logout();
      } else {
        box.innerHTML = `<a class="btn small ghost" href="index.html#account">Sign in</a><a class="btn small primary" href="index.html#account">Register</a>`;
      }
    });
    if (mock && !document.getElementById("mockBanner")) {
      const b = document.createElement("div"); b.id = "mockBanner"; b.className = "mock-banner";
      b.textContent = "MOCK logged-in state for screenshots (localhost only)";
      document.body.prepend(b);
    }
  }

  async function api(path, opts = {}) {
    const headers = {"content-type":"application/json", ...(opts.headers||{})};
    if (token) headers.authorization = "Bearer " + token;
    const res = await fetch(cfg.workerBase + path, {...opts, headers});
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data?.error?.message || data?.error || ("HTTP " + res.status)); e.status = res.status; throw e; }
    return data;
  }

  async function validate() {
    if (!token || mock) { renderNav(); emit(); return; }
    renderNav(); // cached identity first: no Login flash
    try {
      const data = await api("/api/auth/me");
      user = data.user || data;
      localStorage.setItem("hc_user", JSON.stringify(user));
      renderNav();
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        token = ""; user = null;
        localStorage.removeItem("hc_token"); localStorage.removeItem("hc_user");
        renderNav();
      } else {
        renderNav("Session check failed — showing cached identity");
      }
    }
    emit();
  }
  function emit() { listeners.forEach(f => { try { f({token, user}); } catch {} }); }

  window.BoltAuth = {
    get token() { return token; }, get user() { return user; }, get mock() { return !!mock; },
    api, esc, initials, profileExtras, renderNav,
    onChange(f) { listeners.push(f); },
    setSession(t, u) { token = t; user = u; localStorage.setItem("hc_token", t); localStorage.setItem("hc_user", JSON.stringify(u)); renderNav(); emit(); },
    logout() { // Worker has no logout endpoint: clears this browser only, said plainly in UI
      token = ""; user = null;
      localStorage.removeItem("hc_token"); localStorage.removeItem("hc_user");
      renderNav(); emit();
      if (location.pathname.endsWith("profile.html")) location.href = "index.html#account";
    },
    validate
  };
  // Mobile nav toggle (shared pages)
  const toggle = document.getElementById("navToggle"), nav = document.getElementById("mainNav");
  if (toggle && nav && !toggle.dataset.wired) {
    toggle.dataset.wired = "1";
    toggle.onclick = () => { const open = nav.classList.toggle("open"); toggle.setAttribute("aria-expanded", open); };
    nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); toggle.setAttribute("aria-expanded","false"); } });
  }
  document.addEventListener("click", () => {
    document.querySelectorAll(".user-dropdown").forEach(dd => dd.hidden = true);
    document.querySelectorAll(".user-btn").forEach(b => b.setAttribute("aria-expanded","false"));
  });
  validate();
})();
