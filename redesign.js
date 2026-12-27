/* CoreClips v4 enhancements — progressive, no backend/auth changes. */
(() => {
  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const q = document.getElementById("dlSearch");
  if (q) q.addEventListener("input", () => {
    const v = q.value.toLowerCase();
    $$("[data-search]").forEach(c => c.style.display = c.dataset.search.includes(v) ? "" : "none");
  });
  const a = document.getElementById("dashAccount");
  if (a && window.BoltAuth) {
    const render = () => {
      const u = BoltAuth.user;
      a.innerHTML = u
        ? `<strong>${BoltAuth.esc(u.displayName || u.username)}</strong><p>@${BoltAuth.esc(u.username)} · ${BoltAuth.esc(u.role || "user")}</p>`
        : `<p>Not signed in.</p><a class="btn primary" href="index.html#account">Sign in</a>`;
      const t = document.getElementById("dashTitle");
      if (t && u) t.textContent = "Welcome, " + (u.displayName || u.username);
    };
    BoltAuth.onChange(render); render();
  }
  const markActive = (links) => links.forEach(link => {
    const raw = (link.getAttribute("href") || "").toLowerCase();
    const href = raw.split("#")[0];
    const hash = raw.includes("#") ? "#" + raw.split("#")[1] : "";
    const onPage = href && href === page;
    const active = onPage && (hash ? location.hash.toLowerCase() === hash : !location.hash);
    link.classList.toggle("active", !!active);
    if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
  });
  markActive($$(".nav a"));
  if (!$(".mobile-dock")) {
    const dock = document.createElement("nav");
    dock.className = "mobile-dock";
    dock.setAttribute("aria-label", "Quick navigation");
    dock.innerHTML = [
      ["index.html", "⌂", "Home", ""],
      ["downloads.html", "⬇", "Downloads", ""],
      ["#livechat", "◍", "LiveChat", "dock-live"],
      ["hypercity.html", "◈", "HyperCity", ""],
      ["index.html#account", "◎", "Account", ""]
    ].map(([href, ico, label, cls]) =>
      `<a href="${href}"${cls ? ` class="${cls}"` : ""}><span class="dock-ico" aria-hidden="true">${ico}</span>${label}</a>`).join("");
    document.body.appendChild(dock);
    const dockLinks = $$("a", dock);
    markActive(dockLinks);
    addEventListener("hashchange", () => markActive(dockLinks));
    // LiveChat tab: when already on the homepage, open the chat in place —
    // smooth-scroll to it and focus the message box when signed in.
    const liveTab = $(".dock-live", dock);
    if (liveTab) liveTab.addEventListener("click", (e) => {
      e.preventDefault();
      if (window.BoltLiveChat) {
        BoltLiveChat.toggle();
        liveTab.classList.toggle("active", BoltLiveChat.isOpen);
        if (BoltLiveChat.isOpen) liveTab.setAttribute("aria-current", "page"); else liveTab.removeAttribute("aria-current");
      }
    });
  }
  // SHA pills copy on every page (was index-only, dead elsewhere).
  document.addEventListener("click", async e => {
    const pill = e.target.closest(".sha-pill");
    if (!pill || !pill.dataset.sha) return;
    const label = pill.querySelector(".sha-copy");
    let ok = false;
    try { await navigator.clipboard.writeText(pill.dataset.sha); ok = true; }
    catch {
      const ta = document.createElement("textarea");
      ta.value = pill.dataset.sha; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch {}
      ta.remove();
    }
    if (label) { const old = label.textContent; label.textContent = ok ? "Copied" : "Copy failed"; setTimeout(() => label.textContent = old, 1600); }
  });
  const bar = document.createElement("div");
  bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const top = document.createElement("button");
  top.className = "to-top"; top.type = "button";
  top.setAttribute("aria-label", "Back to top"); top.textContent = "↑";
  top.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  document.body.appendChild(top);
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
      top.classList.toggle("show", scrollY > 700);
      ticking = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add("in"));
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    $$(".card,.glass,.eco-map a").forEach(card => {
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
      }, { passive: true });
    });
  }
  $$("img").forEach((img, i) => {
    img.decoding = "async";
    if (i > 1 && !img.hasAttribute("loading")) img.loading = "lazy";
  });
  $$('a[target="_blank"]').forEach(link => {
    const rel = new Set((link.getAttribute("rel") || "").split(/\s+/).filter(Boolean));
    rel.add("noopener"); rel.add("noreferrer");
    link.setAttribute("rel", [...rel].join(" "));
  });
  const nav = document.getElementById("mainNav"), toggle = document.getElementById("navToggle");
  if (nav && toggle) {
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.focus();
      }
    });
    document.addEventListener("click", e => {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false");
      }
    });
  }
})();
