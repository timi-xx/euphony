/* ------------------------------------------------------------------
   Shared by every page: icons, storage, theme switch, header, footer,
   toasts, accounts and forms.
------------------------------------------------------------------- */
(function () {
  "use strict";
  const CFG = window.EUPHONY;

  /* ---------- Icons (24 x 24) ---------- */
  const line = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    music: '<path d="M9 18V5l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="15" r="2.5"/><path d="M9 9l11-2"/>',
    wave: '<path d="M3 10v4M6.6 7v10M10.2 4v16M13.8 8v8M17.4 5v14M21 10v4"/>',
    user: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-1.5A4.5 4.5 0 0 1 9 15h6a4.500 4.500 0 0 1 4.500 4.500V21"/>',
    search: '<circle cx="10.500" cy="10.500" r="7"/><path d="M21 21l-5.500-5.500"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.500 7.500 2.500 7.500h-17S6 15 6 9"/><path d="M10 20.500a2.200 2.200 0 0 0 4 0"/>',
    shuffle: '<path d="M2 6h3.500c2 0 3.200.8 4.300 2.400l4.400 7.200c1.100 1.600 2.300 2.400 4.300 2.400H22M2 18h3.500c1.600 0 2.700-.5 3.600-1.500M14.900 7.500c.9-1 2-1.500 3.600-1.500H22"/><path d="M19 3l3 3-3 3M19 15l3 3-3 3"/>',
    repeat: '<path d="M17 2l3.500 3.500L17 9"/><path d="M3.500 11.500v-2a4 4 0 0 1 4-4h13M7 22l-3.500-3.500L7 15"/><path d="M20.500 12.500v2a4 4 0 0 1-4 4h-13"/>',
    heart: '<path d="M12 20.500C5 15.800 2.500 12.300 2.500 8.600A5 5 0 0 1 12 6.500a5 5 0 0 1 9.500 2.100c0 3.700-2.500 7.200-9.500 11.900z"/>',
    plus: '<path d="M12 4v16M4 12h16"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>', check: '<path d="M4 12.500l5 5L20 6.500"/>',
    back: '<path d="M20 12H4M11 5l-7 7 7 7"/>', arrow: '<path d="M4 12h16M13 5l7 7-7 7"/>', down: '<path d="M5 9l7 7 7-7"/>',
    sliders: '<path d="M4 4v5M4 13v7M9.300 4v10M9.300 18v2M14.700 4v2M14.700 10v10M20 4v8M20 16v4"/><circle cx="4" cy="11" r="2"/><circle cx="9.300" cy="16" r="2"/><circle cx="14.700" cy="8" r="2"/><circle cx="20" cy="14" r="2"/>',
    handle: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sun: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800"/>',
    moon: '<path d="M20.500 14.500A8.700 8.700 0 0 1 9.500 3.500a8.700 8.700 0 1 0 11 11z"/>',
    mic: '<rect x="8.500" y="2" width="7" height="12.500" rx="3.500"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V22"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    disc: '<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="3.200"/><path d="M12 5.500A6.500 6.500 0 0 1 18.500 12M5.500 12a6.500 6.500 0 0 0 6.500 6.500"/>',
    crown: '<path d="M4.500 16.500L3 7l5 4 4-6.500L16 11l5-4-1.500 9.500zM4.500 20.500h15"/>',
    guitar: '<path d="M19.500 2.500l2 2M20.500 3.500L11 13M12.800 9.300c-1.500-1.200-3.700-1-4.700.4-.6.800-.7 1.500-2 1.700-2.600.500-4 2.600-4 4.900 0 3.100 2.400 5.500 5.500 5.500 2.300 0 4.400-1.400 4.900-4 .2-1.300.900-1.400 1.700-2 1.400-1 1.600-3.200.4-4.700"/><circle cx="8.700" cy="15.200" r="1.800"/>',
    sax: '<path d="M3.500 4.500C5.500 2.800 9 3 9 6.200v9.300a5.200 5.200 0 0 0 10.400 0c0-1.700.600-2.700 2.100-3.500h-7c.900.700 1.200 1.600 1.200 3.100a1.600 1.600 0 0 1-3.200 0V6"/><path d="M5.500 8.500H9M5.500 12H9"/>',
    clef: '<path d="M11 18.200c-1 .1-1.600.8-1.600 1.600 0 1.100 1 1.900 2.400 1.900 1.600 0 2.500-1.100 2.200-2.700L11.300 5.500C11 3.600 12 2.200 13 2.200c1.100 0 1.500 1.400 1.300 2.800-.500 3.200-6.800 5-6.800 9.500 0 2.200 1.900 3.700 4.500 3.700 2.500 0 4.300-1.400 4.300-3.400 0-1.900-1.400-3.200-3.200-3.200-1.700 0-2.900 1.100-2.900 2.500 0 1 .5 1.700 1.300 2"/>',
    trash: '<path d="M3.500 6h17M9 6V3.500h6V6M6 6l1 15h10l1-15M10 10.500v6.500M14 10.500v6.500"/>',
    download: '<path d="M12 3v12.500M6.500 10.500L12 16l5.500-5.500M4 20.500h16"/>', upload: '<path d="M12 16V3.500M6.500 9L12 3.500 17.500 9M4 20.500h16"/>',
    volume: '<path d="M3 9.500v5h4l5.500 4.500V5L7 9.500zM16 9a4.200 4.200 0 0 1 0 6M18.800 6a8.500 8.500 0 0 1 0 12"/>',
    mute: '<path d="M3 9.500v5h4l5.500 4.500V5L7 9.500zM16.500 9.500l5 5M21.500 9.500l-5 5"/>',
    menu: '<path d="M3.500 7h17M3.500 12h17M3.500 17h17"/>',
    mail: '<rect x="2.500" y="4.500" width="19" height="15" rx="2.500"/><path d="M3.500 7l8.500 6 8.500-6"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.200"/><path d="M17 7h.01"/>',
    whatsapp: '<path d="M3 21l1.400-4.600A9 9 0 1 1 7.800 19.700z"/><path d="M8.500 8.500c0 4 3 7 7 7l.8-2-2.300-1.200-1 1c-1.200-.5-2-1.300-2.500-2.500l1-1L10.300 7.500z"/>',
    logout: '<path d="M10 3.500H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h5M9.500 12H21M16 7l5 5-5 5"/>',
    noads: '<circle cx="12" cy="12" r="9.500"/><path d="M5.300 5.300l13.400 13.400"/>',
    headphones: '<path d="M3.500 17v-4.500a8.500 8.500 0 0 1 17 0V17"/><rect x="3.500" y="14" width="4.500" height="7" rx="2"/><rect x="16" y="14" width="4.500" height="7" rx="2"/>',
    queue: '<path d="M3 6h13M3 11.500h13M3 17h7M14 15l6 3.500-6 3.500z"/>', edit: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/>',
    code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>', phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18.500h2"/>'
  };
  const solid = {
    play: '<path d="M7 4.200v15.600a1 1 0 0 0 1.500.9l12.700-7.800a1 1 0 0 0 0-1.800L8.500 3.300A1 1 0 0 0 7 4.200z"/>',
    pause: '<rect x="5.500" y="3.500" width="4.600" height="17" rx="1.600"/><rect x="13.900" y="3.500" width="4.600" height="17" rx="1.600"/>',
    next: '<path d="M4 4.700v14.600a1 1 0 0 0 1.600.8l10-7.300a1 1 0 0 0 0-1.600l-10-7.300a1 1 0 0 0-1.600.8z"/><rect x="17.300" y="3.800" width="3" height="16.400" rx="1.200"/>',
    prev: '<path d="M20 4.700v14.600a1 1 0 0 1-1.600.8l-10-7.300a1 1 0 0 1 0-1.600l10-7.300a1 1 0 0 1 1.600.8z"/><rect x="3.700" y="3.800" width="3" height="16.400" rx="1.200"/>',
    heartFill: line.heart, dots: '<circle cx="12" cy="4.500" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19.500" r="2"/>'
  };
  function icon(name) {
    const s = solid[name];
    return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" ${s ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${s || line[name] || ""}</svg>`;
  }
  const paintIcons = root => root.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); el.removeAttribute("data-icon"); });

  /* ---------- Small helpers ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, fallback) { try { const v = JSON.parse(localStorage.getItem("euphony." + k)); return v === null ? fallback : v; } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem("euphony." + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem("euphony." + k); } catch (e) {} }
  };
  let toastBox;
  function toast(msg) {
    if (!toastBox) { toastBox = document.createElement("div"); toastBox.className = "toasts"; toastBox.setAttribute("role", "status"); document.body.append(toastBox); }
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
    toastBox.replaceChildren(t);
    setTimeout(() => t.remove(), 3200);
  }

  /* ---------- Theme ---------- */
  function setTheme(t) {
    document.documentElement.dataset.theme = t; store.set("theme", t);
    paintThemeButtons(); document.dispatchEvent(new CustomEvent("themechange"));
  }
  const theme = () => document.documentElement.dataset.theme;
  function paintThemeButtons() {
    const dark = theme() === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach(b => {
      b.innerHTML = icon(dark ? "sun" : "moon");
      b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme"); b.title = b.getAttribute("aria-label");
    });
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-theme-toggle]")) setTheme(theme() === "dark" ? "light" : "dark"); });

  /* ---------- Accounts ----------
     Front-end only: accounts live in this browser and passwords are stored
     as salted PBKDF2 hashes. Swap these functions for calls to a real
     server before launch. */
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  async function hash(password, salt) {
    if (!window.crypto || !crypto.subtle) throw new Error("Accounts need a secure page. Open the site over https or from localhost.");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256));
  }
  const users = () => store.get("users", {});
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const auth = {
    current() {
      let id = store.get("session", null);
      if (!id) try { id = sessionStorage.getItem("euphony.session"); } catch (e) {}
      const u = users(); return id && has(u, id) ? { email: id, ...u[id] } : null;
    },
    start(email, keep) {
      if (keep) store.set("session", email); else { store.del("session"); try { sessionStorage.setItem("euphony.session", email); } catch (e) {} }
    },
    async create({ name, email, password, plan }) {
      email = email.trim().toLowerCase(); const all = users();
      if (has(all, email)) throw new Error("That email already has an account. Log in instead.");
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      all[email] = { name: name.trim(), plan, salt, hash: await hash(password, salt), since: Date.now() };
      if (!store.set("users", all)) throw new Error("Your browser is blocking storage, so the account could not be saved.");
      auth.start(email, true);
    },
    async login(email, password, keep) {
      email = email.trim().toLowerCase(); const all = users(), u = has(all, email) ? all[email] : null;
      if (!u || u.hash !== await hash(password, u.salt)) throw new Error("That email and password don't match an account in this browser.");
      auth.start(email, keep);
    },
    async reset(email, password) {
      email = email.trim().toLowerCase(); const all = users();
      if (!has(all, email)) throw new Error("There is no account with that email in this browser.");
      all[email].salt = hex(crypto.getRandomValues(new Uint8Array(16))); all[email].hash = await hash(password, all[email].salt);
      store.set("users", all);
    },
    update(patch) { const c = auth.current(); if (!c) return; const all = users(); Object.assign(all[c.email], patch); store.set("users", all); },
    logout() { store.del("session"); try { sessionStorage.removeItem("euphony.session"); } catch (e) {} }
  };

  /* ---------- Forms: <form data-form="newsletter"> ---------- */
  function say(form, text, bad) { const m = form.querySelector(".form-msg"); if (m) { m.textContent = text; m.classList.toggle("bad", !!bad); } }
  document.addEventListener("submit", async e => {
    const form = e.target.closest("form[data-form]"); if (!form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form)), btn = form.querySelector("[type=submit]");
    if (form.dataset.form === "contact" && !CFG.formEndpoint) { // no form service yet: hand over to the visitor's email app
      location.href = `mailto:${CFG.contact.email}?subject=${encodeURIComponent("Euphony: " + data.topic)}&body=${encodeURIComponent(data.message + "\n\n" + data.name)}`;
      return say(form, "Your email app should open with the message ready to send.");
    }
    data.form = form.dataset.form; btn.disabled = true;
    try {
      if (CFG.formEndpoint) {
        const r = await fetch(CFG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error();
        say(form, form.dataset.done || "Sent. Thank you.");
      } else {
        const box = store.get("outbox", []); box.push({ ...data, at: Date.now() }); store.set("outbox", box.slice(-50));
        say(form, "Demo mode: saved in this browser only. Nothing was sent.");
      }
      form.reset();
    } catch (err) { say(form, "That didn't go through. Check your connection and try again.", true); }
    btn.disabled = false;
  });

  /* ---------- Header and footer ---------- */
  const here = decodeURIComponent(location.pathname.split("/").pop() || "Euphony.html");
  const nav = [["Euphony.html", "Home"], ["About.html", "About"], ["Plans.html", "Plans"], ["Newsletter.html", "Newsletter"], ["Help.html", "Help"]];
  const headerSlot = document.getElementById("site-header");
  if (headerSlot) {
    const me = auth.current();
    headerSlot.innerHTML = `
      <a class="skip" href="#main">Skip to content</a>
      <header class="site-header"><div class="wrap">
        <a class="brand" href="Euphony.html"><img src="assets/img/logo-128.png" alt="" width="40" height="40"><span>Euphony</span></a>
        <nav id="site-nav" aria-label="Main">
          ${nav.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ""}>${t}</a>`).join("")}
          <span class="nav-auth">${me ? `<a class="btn small" href="App.html">Open player</a>` : `<a href="Login.html"${here === "Login.html" ? ' aria-current="page"' : ""}>Login</a><a class="btn small" href="Subscribe.html">Create account</a>`}</span>
        </nav>
        <button class="round" data-theme-toggle type="button"></button>
        <button class="round nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu">${icon("menu")}</button>
      </div></header>`;
    const tog = headerSlot.querySelector(".nav-toggle"), n = headerSlot.querySelector("#site-nav");
    const open = v => { n.classList.toggle("open", v); tog.setAttribute("aria-expanded", v); tog.innerHTML = icon(v ? "close" : "menu"); };
    tog.onclick = () => open(!n.classList.contains("open"));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && n.classList.contains("open")) { open(false); tog.focus(); } });
    document.addEventListener("click", e => { if (!e.target.closest(".site-header")) open(false); });
  }
  const footerSlot = document.getElementById("site-footer");
  if (footerSlot) {
    const col = (h, items) => `<div><h2>${h}</h2><ul>${items.map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join("")}</ul></div>`;
    footerSlot.innerHTML = `<footer class="site-footer"><div class="wrap">
      <div class="foot-brand"><a class="brand" href="Euphony.html"><img src="assets/img/logo-128.png" alt="" width="44" height="44"><span>Euphony</span></a><p>Your personal soundstage.</p>
        <div class="socials">
          <a class="round" href="${CFG.contact.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("whatsapp")}</a>
          <a class="round" href="${CFG.contact.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${icon("instagram")}</a>
          <a class="round" href="mailto:${CFG.contact.email}" aria-label="Email">${icon("mail")}</a></div></div>
      ${col("Euphony plans", [["Subscribe.html?plan=individual", "Individual deluxe"], ["Subscribe.html?plan=student", "Student deluxe"], ["Subscribe.html?plan=family", "Family exclusive"], ["Subscribe.html?plan=trial", "Free trial"]])}
      ${col("Useful links", [["Download.html#android", "Android app"], ["Download.html#ios", "iOS app"], ["App.html", "Stay on site"], ["Help.html", "Help"]])}
      ${col("Company", [["About.html", "About us"], ["About.html#offer", "What we offer"], ["About.html#team", "Owners and developers"], ["Legal.html", "Privacy and terms"]])}
      ${col("Communities", [["Communities.html#artists", "For artists"], ["Communities.html#developers", "Developers"], ["Communities.html#advertising", "Advertising"], ["Communities.html#investors", "Investors"], ["Communities.html#vendors", "Vendors"]])}
    </div><p class="wrap copy">Euphony, copyright &copy; 2025&ndash;${new Date().getFullYear()}</p></footer>`;
  }

  /* Password show / hide buttons */
  document.querySelectorAll(".pw").forEach(box => {
    const i = box.querySelector("input"), b = box.querySelector("button");
    b.onclick = () => { const show = i.type === "password"; i.type = show ? "text" : "password"; b.textContent = show ? "Hide" : "Show"; b.setAttribute("aria-label", (show ? "Hide" : "Show") + " password"); };
  });

  paintIcons(document); paintThemeButtons();
  window.UI = { icon, paintIcons, esc, store, toast, theme, setTheme, paintThemeButtons, auth, say };
})();
