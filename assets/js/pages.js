/* Behaviour for the website pages: plans, hero demo, accounts, help search. */
(function () {
  "use strict";
  const { icon, esc, auth, say } = UI, CFG = window.EUPHONY, $ = s => document.querySelector(s);
  const money = n => CFG.currency + n.toFixed(2);

  /* ---------- Plans: <div data-plans></div>, prices from config.js ---------- */
  const slot = $("[data-plans]");
  if (slot) {
    const paint = yearly => slot.innerHTML = CFG.plans.map(p => `<article class="plan${p.featured ? " featured" : ""}"><div><h3>${p.name}</h3><p>${p.blurb}</p></div>
      <div class="price">${money(yearly ? p.yearly : p.monthly)}<small> / ${yearly ? "year" : "month"}</small></div>
      <ul><li>${icon("check")}${p.accounts}</li>${p.perks.map(x => `<li>${icon("check")}${x}</li>`).join("")}</ul>
      <a class="btn" href="Subscribe.html?plan=${p.id}">Choose ${p.name.split(" ")[0]}</a></article>`).join("");
    paint(false);
    document.querySelectorAll("[name=billing]").forEach(r => r.onchange = () => paint(r.value === "yearly"));
  }
  document.querySelectorAll("[data-trial-days]").forEach(e => e.textContent = CFG.trialDays);

  /* ---------- Hero: a real, playing demo ---------- */
  const demo = $("#demo");
  if (demo) {
    const E = new Engine(), t = CATALOGUE.tracks.find(x => x.id === "timeless"), b = demo.querySelector("button"), c = demo.querySelector("canvas"), g = c.getContext("2d"), img = demo.querySelector("img");
    const art = () => img.src = CATALOGUE.art(t.art); art(); document.addEventListener("themechange", art);
    E.load(t, 7);
    const size = () => { c.width = c.clientWidth * 2; c.height = c.clientHeight * 2; frame(); };
    const N = 44;
    function frame() {
      g.clearRect(0, 0, c.width, c.height); const l = E.levels(N), w = c.width / N, done = E.time / E.duration, css = getComputedStyle(demo);
      for (let i = 0; i < N; i++) { const rest = .16 + .5 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .53)), h = Math.max(6, (E.playing ? Math.max(.1, l[i]) : rest) * c.height); g.fillStyle = css.getPropertyValue(i / N <= done ? "--accent" : "--line"); g.beginPath(); g.roundRect(i * w + w * .22, (c.height - h) / 2, w * .56, h, w * .28); g.fill(); }
    }
    let raf; const loop = () => { frame(); if (E.playing) raf = requestAnimationFrame(loop); };
    E.addEventListener("state", () => { b.innerHTML = icon(E.playing ? "pause" : "play"); b.setAttribute("aria-label", E.playing ? "Pause demo" : "Play demo of Timeless"); cancelAnimationFrame(raf); loop(); });
    E.addEventListener("ended", () => E.load(t, 0));
    b.onclick = () => E.toggle(); document.addEventListener("themechange", frame); addEventListener("resize", size); size();
  }

  /* ---------- Accounts ---------- */
  const busy = (f, on) => f.querySelector("[type=submit]").disabled = on;
  const login = $("#login-form");
  if (login) login.addEventListener("submit", async e => {
    e.preventDefault(); busy(login, true); const d = new FormData(login);
    try { await auth.login(d.get("email"), d.get("password"), d.get("keep")); location.href = "App.html"; } catch (err) { say(login, err.message, true); busy(login, false); }
  });
  const signup = $("#signup-form");
  if (signup) {
    const sel = signup.plan, want = new URLSearchParams(location.search).get("plan");
    sel.innerHTML = `<option value="trial">Free trial (${CFG.trialDays} days)</option>` + CFG.plans.map(p => `<option value="${p.id}">${p.name}, ${money(p.monthly)} a month</option>`).join("");
    if ([...sel.options].some(o => o.value === want)) sel.value = want;
  }
  const matching = f => { const d = new FormData(f); if (d.get("password") !== d.get("confirm")) { say(f, "The two passwords don't match.", true); f.confirm.focus(); return null; } return d; };
  if (signup) signup.addEventListener("submit", async e => {
    e.preventDefault(); const d = matching(signup); if (!d) return; busy(signup, true);
    try { await auth.create(Object.fromEntries(d)); location.href = "App.html"; } catch (err) { say(signup, err.message, true); busy(signup, false); }
  });
  const reset = $("#reset-form");
  if (reset) reset.addEventListener("submit", async e => {
    e.preventDefault(); const d = matching(reset); if (!d) return; busy(reset, true);
    try { await auth.reset(d.get("email"), d.get("password")); reset.reset(); say(reset, "Password changed. You can log in now."); } catch (err) { say(reset, err.message, true); }
    busy(reset, false);
  });

  /* ---------- Help search ---------- */
  const q = $("#faq-search");
  if (q) q.addEventListener("input", () => {
    const v = q.value.toLowerCase().trim(); let n = 0;
    document.querySelectorAll(".faq details").forEach(d => { const ok = d.textContent.toLowerCase().includes(v); d.hidden = !ok; n += ok; });
    $("#faq-none").hidden = n > 0;
  });
})();
