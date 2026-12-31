/* ------------------------------------------------------------------
   Euphony player. Screens are chosen by the part of the address after
   "#/", so music keeps playing while you move around.
------------------------------------------------------------------- */
(function () {
  "use strict";
  const { icon, esc, store, toast, auth } = UI, CAT = window.CATALOGUE;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const view = $("#view"), bar = $("#bar"), sheet = $("#sheet");
  const E = window.player = new Engine();

  /* ---------- State, saved in this browser ---------- */
  const S = Object.assign({
    liked: ["timeless", "dreamer", "neon-tide"], playlists: [], recent: ["mood/chill", "mood/workout", "mood/late", "mood/feel"],
    vault: ["timeless", "dreamer", "unfold", "blue-hour", "first-snow", "night-bus", "pulse-width", "overpass", "rockstar"],
    queue: ["timeless", "dreamer", "unfold", "golden-hour", "rockstar", "neon-tide"], at: 0, pos: 0,
    shuffle: false, repeat: "off", vol: .8, eq: [0, 0, 0, 0, 0], listened: 0, plays: 0, seen: []
  }, store.get("player", {}));
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 200); };
  const flush = () => { S.pos = E.time; store.set("player", S); };
  addEventListener("pagehide", flush);

  /* ---------- Listener's own files (kept in IndexedDB) ---------- */
  const mine = new Map();
  const db = new Promise(ok => { try { const r = indexedDB.open("euphony", 1); r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const files = async (mode, fn) => { const d = await db; if (!d) throw new Error("no storage"); return new Promise((ok, no) => { const tx = d.transaction("files", mode), q = fn(tx.objectStore("files")); tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
  const addMine = f => mine.set(f.id, { id: f.id, title: f.title, artist: f.artist, album: "On this device", genre: "", dur: f.dur, art: "assets/covers/vinyl.svg", moods: [], blob: f.blob, own: true });
  function lengthOf(blob) { return new Promise((ok, no) => { const a = new Audio(), u = URL.createObjectURL(blob); const end = f => { URL.revokeObjectURL(u); f(); }; a.onloadedmetadata = () => end(() => ok(isFinite(a.duration) ? a.duration : 0)); a.onerror = () => end(() => no(new Error("unreadable"))); a.src = u; }); }
  $("#files").onchange = async e => {
    let n = 0; const bad = [];
    for (const f of [...e.target.files]) {
      try {
        const dur = await lengthOf(f), name = f.name.replace(/\.[^.]+$/, ""), [a, ...b] = name.split(" - ");
        const rec = { id: "own-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: b.length ? b.join(" - ") : name, artist: b.length ? a : "My files", dur, blob: f };
        await files("readwrite", s => s.put(rec)); addMine(rec); n++;
      } catch (err) { bad.push(f.name); }
    }
    e.target.value = ""; toast(bad.length ? `Couldn't add ${bad[0]}${bad.length > 1 ? ` and ${bad.length - 1} more` : ""}. The file may be an unsupported format, or storage is full.` : `Added ${n} ${n === 1 ? "song" : "songs"} to your vault`); draw(true);
  };

  /* ---------- Lookups ---------- */
  const byId = new Map(CAT.tracks.map(t => [t.id, t]));
  const track = id => byId.get(id) || mine.get(id);
  const pic = t => CAT.art(t.art);
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const span = ids => { const m = Math.round(ids.reduce((a, i) => a + (track(i)?.dur || 0), 0) / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
  const count = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const vaultIds = () => [...mine.keys(), ...S.vault];
  const ids = ts => ts.map(t => t.id);
  const artists = [...new Set(CAT.tracks.map(t => t.artist))], albums = [...new Set(CAT.tracks.map(t => t.album))].filter(a => a !== "Trending");

  /* A collection is anything that can be opened as a list: "mood/chill", "playlist/abc" ... */
  function coll(key) {
    const [type, id] = key.split("/"); let x;
    if (type === "mood" && (x = CAT.moods.find(m => m.id === id))) return { key, name: x.name, sub: "Mood mix", art: x.art, ids: ids(CAT.tracks.filter(t => t.moods.includes(id))) };
    if (type === "deck" && (x = CAT.decks.find(m => m.id === id))) return { key, name: x.name, sub: x.by, art: x.art, ids: x.ids };
    if (type === "genre" && (x = CAT.genres.find(m => m.id === id))) { const l = CAT.tracks.filter(t => t.genre === id); return { key, name: x.name, sub: "Genre", art: l[l.length - 1].art, ids: ids(l) }; }
    if (type === "artist" && (x = artists.find(a => slug(a) === id))) { const l = CAT.tracks.filter(t => t.artist === x); return { key, name: x, sub: "Artist", art: l[0].art, ids: ids(l) }; }
    if (type === "album" && (x = albums.find(a => slug(a) === id))) { const l = CAT.tracks.filter(t => t.album === x); return { key, name: x, sub: l[0].artist, art: l[l.length - 1].art, ids: ids(l) }; }
    if (key === "playlist/liked") return { key, name: "My Favourites", sub: "Playlist", art: "assets/covers/heart.svg", ids: S.liked.filter(track) };
    if (type === "playlist" && (x = S.playlists.find(p => p.id === id))) { const l = x.ids.filter(track); return { key, name: x.name, sub: "Playlist", art: l.length ? track(l[0]).art : "assets/covers/bands.svg", ids: l, own: true }; }
    if (key === "chart/top") return { key, name: "Trending Now", sub: "Chart", art: "assets/covers/signal.svg", ids: CAT.trending };
    return null;
  }

  /* ---------- Playback ---------- */
  const now = () => track(S.queue[S.at]);
  let url;
  function cue(at = 0, go = true) {
    const t = now(); if (!t) return;
    if (url) { URL.revokeObjectURL(url); url = null; }
    if (t.blob) url = URL.createObjectURL(t.blob);
    E.load(t, at, t.blob ? url : t.src);
    if (go) { S.plays++; E.play(); }
    save(); drawBar(); mark(); if (route().name === "player") draw(true);
    document.title = `${t.title} by ${t.artist} | Euphony`;
    if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: [{ src: new URL(pic(t), location.href).href }] });
  }
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function playList(list, start = 0, key) {
    list = list.filter(track); if (!list.length) return toast("There is nothing in this list yet");
    if (S.shuffle) { const first = list[start ?? 0]; list = [first, ...mix(list.filter((_, i) => i !== (start ?? 0)))]; start = 0; }
    S.queue = [...list]; S.at = start; if (key) S.recent = [key, ...S.recent.filter(k => k !== key)].slice(0, 12); cue();
  }
  function next(auto) {
    if (auto && S.repeat === "one") return cue();
    if (S.at < S.queue.length - 1) S.at++; else { S.at = 0; if (auto && S.repeat === "off") { cue(0, false); return; } }
    cue(0, auto || E.playing || true);
  }
  function prev() { if (E.time > 4 || S.at === 0) E.seek(0); else { S.at--; cue(); } }
  function setShuffle(v) { S.shuffle = v; if (v) S.queue = [...S.queue.slice(0, S.at + 1), ...mix(S.queue.slice(S.at + 1))]; save(); drawBar(); if (route().name === "player") draw(true); toast(v ? "Shuffle on" : "Shuffle off"); }
  function setRepeat(m) { S.repeat = m; save(); drawBar(); if (route().name === "player") draw(true); toast({ off: "Repeat off", all: "Repeating the queue", one: "Repeating this song" }[m]); }
  function setVol(v) { S.vol = Math.max(0, Math.min(1, v)); E.setVolume(S.vol); save(); const i = $("#vol"); if (i) { i.value = S.vol; fill(i); } const b = $("[data-do=mute]", bar); if (b) b.innerHTML = icon(S.vol ? "volume" : "mute"); }
  function like(id) { const on = !S.liked.includes(id); S.liked = on ? [id, ...S.liked] : S.liked.filter(x => x !== id); save(); toast(on ? "Added to My Favourites" : "Removed from My Favourites"); drawBar(); draw(true); }
  function enqueue(id, soon) { soon ? S.queue.splice(S.at + 1, 0, id) : S.queue.push(id); save(); toast(soon ? "Playing next" : "Added to queue"); if (route().name === "player") draw(true); }

  E.addEventListener("ended", () => next(true));
  E.addEventListener("error", () => toast("That file couldn't be played"));
  E.addEventListener("state", () => { paintPlay(); paintTime(); });
  E.setVolume(S.vol); S.eq.forEach((g, i) => E.setEq(i, g));
  if ("mediaSession" in navigator) for (const [k, f] of [["play", () => E.play()], ["pause", () => E.pause()], ["nexttrack", () => next()], ["previoustrack", prev], ["seekto", d => E.seek(d.seekTime)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch (e) {}

  /* ---------- Reusable pieces ---------- */
  const heart = id => { const on = S.liked.includes(id); return `<button class="ib${on ? " on" : ""}" data-do="like" data-id="${id}" aria-pressed="${on}" aria-label="Favourite">${icon(on ? "heartFill" : "heart")}</button>`; };
  const row = (id, i, key, rank) => { const t = track(id); return t ? `<li class="row" data-track="${id}">${rank ? `<span class="rank-n">${i + 1}</span>` : ""}
    <button class="hit" data-do="play" data-key="${key}" data-i="${i}" aria-label="Play ${esc(t.title)} by ${esc(t.artist)}"><img src="${pic(t)}" alt="" loading="lazy"><span class="two"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button>
    <time>${mmss(t.dur)}</time><button class="ib" data-do="menu" data-id="${id}" data-key="${key}" aria-label="More for ${esc(t.title)}">${icon("dots")}</button></li>` : ""; };
  const crow = key => { const c = coll(key); return c ? `<li class="row"><a class="hit" href="#/${key}"><img src="${CAT.art(c.art)}" alt="" loading="lazy"><span class="two"><b>${esc(c.name)}</b><small>${count(c.ids.length, "song")} &bull; ${span(c.ids)}</small></span></a><button class="ib" data-do="cmenu" data-key="${key}" aria-label="More for ${esc(c.name)}">${icon("dots")}</button></li>` : ""; };
  const head = (t, link, label = "See all") => `<div class="bar-h"><h2>${t}</h2>${link ? `<a class="link" href="#/${link}" aria-label="${label}: ${t}">${label}</a>` : ""}</div>`;
  const top = (title, { back, extra = "" } = {}) => `<div class="top">${back ? `<button class="round" data-do="back" aria-label="Back">${icon("back")}</button>` : ""}<h1 tabindex="-1">${title}</h1>${extra}<a class="round" href="#/search" aria-label="Search">${icon("search")}</a></div>`;
  const chips = (list, on, base) => `<div class="chips">${list.map(([k, t]) => `<button class="chip" data-do="chip" data-to="${base}/${k}" aria-pressed="${k === on}">${t}</button>`).join("")}</div>`;
  const genreGrid = () => `<div class="genres">${CAT.genres.map(g => `<a class="genre${g.teal ? " teal" : ""}" href="#/genre/${g.id}">${icon(g.icon)}${g.name}</a>`).join("")}</div>`;
  const moodGrid = l => `<div class="mixes${l.length < 4 ? " few" : ""}">${l.map(m => `<a class="mood" href="#/mood/${m.id}"><img src="${m.art}" alt=""><span>${m.name}</span></a>`).join("")}</div>`;

  const NOTICES = [
    { id: "welcome", icon: "music", t: "Welcome to Euphony", b: "Pick a mood in Explore, or ask Lumi for one.", to: "explore" },
    { id: "vault", icon: "upload", t: "Bring your own music", b: "Add songs from this device to your Offline Vault and play them here.", to: "vault" },
    { id: "eq", icon: "sliders", t: "Shape the sound", b: "The equaliser is in the top corner of the player.", to: "player" }];

  /* ---------- Screens ---------- */
  const screens = {
    home() {
      const t = track("rockstar"), unseen = NOTICES.some(n => !S.seen.includes(n.id));
      return `<div class="top"><div class="id"><img src="assets/img/logo-128.png" alt=""><div><h1 tabindex="-1">Euphony</h1><p>Your personal soundstage</p></div></div>
        <a class="round" href="#/search" aria-label="Search">${icon("search")}</a><a class="round${unseen ? " dot" : ""}" href="#/notifications" aria-label="Notifications${unseen ? ", unread" : ""}">${icon("bell")}</a></div>
        ${head("Featured for you", "chart/top")}
        <div class="home-grid"><article class="featured"><img src="${CAT.art("@timeless")}" alt=""><span class="rank">#1</span><h3>${esc(t.title)}</h3><p>${esc(t.artist)}</p>
          <div><button class="btn" data-do="play" data-key="chart/top" data-i="0">${icon("play")}Listen now</button><button class="ib" data-do="shuffle-play" data-key="chart/top" aria-label="Shuffle Trending Now">${icon("shuffle")}</button></div></article>
        <div class="tiles"><a class="tile" href="#/vault"><span>${icon("wave")}${icon("arrow")}</span><div><b>Offline Vault</b><small>${count(vaultIds().length, "local track")}</small></div></a>
          <a class="tile" href="#/lumi"><span>${icon("disc")}${icon("arrow")}</span><div><b>Lumi AI DJ</b><small>Voice command mode</small></div></a></div></div>
        ${head("Curated Decks", "decks")}${deckGrid()}
        ${head("Late Night", "mood/late")}<ul class="rows">${coll("mood/late").ids.slice(0, 4).map((i, n) => row(i, n, "mood/late")).join("")}</ul>`;
    },
    decks: () => top("Curated Decks", { back: 1 }) + deckGrid(),
    explore(tab = "all") {
      const show = k => tab === "all" || tab === k;
      return top("Explore") + chips([["all", "All"], ["mood", "Mood"], ["genre", "Genre"], ["charts", "Charts"]], tab, "explore")
        + (show("genre") ? head("Genres", tab === "all" && "explore/genre") + genreGrid() : "")
        + (show("mood") ? head("Mood Mixes", tab === "all" && "explore/mood") + moodGrid(tab === "all" ? CAT.moods.slice(0, 3) : CAT.moods) : "")
        + (show("charts") ? head("Trending Now", tab === "all" && "explore/charts") + `<ul class="rows">${CAT.trending.slice(0, tab === "all" ? 4 : 99).map((i, n) => row(i, n, "chart/top", 1)).join("")}</ul>` : "");
    },
    library(tab = "playlists") {
      const c = chips([["playlists", "Playlists"], ["albums", "Albums"], ["artists", "Artists"], ["songs", "Songs"]], tab, "library");
      const make = `<button class="create" data-do="new-list"><span class="pic">${icon("plus")}</span><span><b>Create Playlist</b><small>Build your perfect mix</small></span></button>`;
      const body = {
        playlists: () => make + head("Recently Played") + `<ul class="rows">${S.recent.filter(coll).slice(0, 4).map(crow).join("")}</ul>` + head("Your Playlists") + `<ul class="rows">${crow("playlist/liked")}${S.playlists.map(p => crow("playlist/" + p.id)).join("")}</ul>`,
        albums: () => `<ul class="rows">${albums.map(a => crow("album/" + slug(a))).join("")}</ul>`,
        artists: () => `<ul class="rows">${artists.map(a => crow("artist/" + slug(a))).join("")}</ul>`,
        songs: () => `<ul class="rows">${CAT.tracks.map((t, i) => row(t.id, i, "all/songs")).join("")}</ul>`
      };
      return top("Your Library") + c + (body[tab] || body.playlists)();
    },
    list(key) {
      const c = coll(key); if (!c) return screens.missing();
      return `<div class="top"><button class="round" data-do="back" aria-label="Back">${icon("back")}</button><span style="margin:auto"></span>${c.own ? `<button class="round" data-do="cmenu" data-key="${key}" aria-label="Playlist options">${icon("dots")}</button>` : ""}</div>
        <div class="cover-head"><img src="${CAT.art(c.art)}" alt=""><div><h1 tabindex="-1">${esc(c.name)}</h1><p>${esc(c.sub)} &bull; ${count(c.ids.length, "song")} &bull; ${span(c.ids)}</p>
        <div class="actions"><button class="btn" data-do="play" data-key="${key}" data-i="0"${c.ids.length ? "" : " disabled"}>${icon("play")}Play</button><button class="btn ghost" data-do="shuffle-play" data-key="${key}"${c.ids.length ? "" : " disabled"}>${icon("shuffle")}Shuffle</button></div></div></div>
        ${c.ids.length ? `<ul class="rows">${c.ids.map((i, n) => row(i, n, key)).join("")}</ul>` : `<div class="empty">Nothing here yet. Open the menu beside any song and choose <strong>${key === "playlist/liked" ? "Add to favourites" : "Add to playlist"}</strong>.<br><a class="btn" href="#/explore">Find songs</a></div>`}`;
    },
    vault() {
      const l = vaultIds();
      return top("Offline Vault", { back: 1 }) + `<button class="create" data-do="add-files"><span class="pic">${icon("upload")}</span><span><b>Add songs from this device</b><small>MP3, M4A, WAV or OGG. They stay in this browser and are never uploaded.</small></span></button>
        ${head(count(l.length, "local track"))}<ul class="rows">${l.map((i, n) => row(i, n, "vault/all")).join("")}</ul>${l.length ? "" : `<p class="empty">Your vault is empty.</p>`}`;
    },
    lumi() {
      const talk = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
      return `<div class="lumi"><div>${top("Lumi AI DJ", { back: 1 })}</div><div class="log" id="log" role="log"></div>
        <div><div class="chips">${["Play something chill", "What's playing?", "Skip this", "Play Timeless", "Surprise me"].map(c => `<button class="chip" data-do="ask">${c}</button>`).join("")}</div>
        <form class="lumi-in" id="ask"><label class="sr" for="say">Message Lumi</label><input id="say" autocomplete="off" placeholder="Ask for a song, a mood or a command">
        ${talk ? `<button type="button" class="round" data-do="mic" aria-label="Speak to Lumi">${icon("mic")}</button>` : ""}<button class="round" aria-label="Send">${icon("send")}</button></form>
        ${talk ? `<p class="note">Voice uses your browser's speech service, which may send audio to its provider.</p>` : `<p class="note">This browser has no speech recognition, so type to Lumi instead.</p>`}</div></div>`;
    },
    search: () => `<div class="top"><button class="round" data-do="back" aria-label="Back">${icon("back")}</button><h1 class="sr" tabindex="-1">Search</h1><div class="search-in">${icon("search")}<input id="q" type="search" placeholder="Songs, artists, moods" aria-label="Search songs, artists and moods" value="${esc(lastQ)}"></div></div><div id="hits" aria-live="polite">${results(lastQ)}</div>`,
    notifications() {
      const h = top("Notifications", { back: 1 }) + NOTICES.map(n => `<div class="notice">${icon(n.icon)}<div><h2 style="font-size:1.1rem">${n.t}</h2><p>${n.b}</p><a class="link" href="#/${n.to}">Open</a></div></div>`).join("");
      S.seen = NOTICES.map(n => n.id); save(); return h;
    },
    player() {
      const t = now(); if (!t) return screens.missing();
      const up = S.queue.slice(S.at + 1), n = allQueue ? up.length : 3;
      return `<div class="player"><div class="top"><button class="round" data-do="back" aria-label="Close player">${icon("down")}</button><span style="margin:auto"></span><button class="round" data-do="eq" aria-label="Equaliser">${icon("sliders")}</button></div>
        <div class="player-grid"><div><div class="art"><img src="${pic(t)}" alt="Cover art for ${esc(t.title)}"><canvas id="viz" aria-hidden="true"></canvas></div>
          <div class="title-row"><div><h1 tabindex="-1">${esc(t.title)}</h1><p>${t.own ? esc(t.artist) : `<a href="#/artist/${slug(t.artist)}">${esc(t.artist)}</a>`}</p></div>${heart(t.id)}</div>
          <input type="range" class="seek" min="0" max="${E.duration}" step="1" value="0" aria-label="Seek"><div class="times"><span class="t-now">0:00</span><span class="t-end">${mmss(E.duration)}</span></div>
          <div class="transport big">${controls()}</div>${t.src || t.own ? "" : `<p class="note">Demo audio, composed live by Euphony.</p>`}</div>
        <section class="queue"><div class="bar-h"><h2>UP NEXT (Queue)</h2>${up.length > 3 ? `<button class="link" data-do="all-queue">${allQueue ? "Show less" : "View all"}</button>` : ""}</div>
          <ul class="rows" id="queue">${up.slice(0, n).map((id, i) => { const q = track(id), at = S.at + 1 + i; return q ? `<li class="row" data-at="${at}"><button class="hit" data-do="jump" data-i="${at}" aria-label="Play ${esc(q.title)}"><img src="${pic(q)}" alt=""><span class="two"><b>${esc(q.title)}</b><small>${esc(q.artist)}</small></span></button><time>${mmss(q.dur)}</time><button class="ib grip" data-at="${at}" aria-label="Move ${esc(q.title)}. Use the up and down arrow keys.">${icon("handle")}</button></li>` : ""; }).join("") || `<li class="empty" style="padding:8px">Nothing queued after this song.</li>`}</ul>
          <div class="row current"><span class="hit"><img src="${pic(t)}" alt=""><span class="two"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></span><button class="play" data-do="toggle"></button></div></section></div></div>`;
    },
    profile() {
      const u = auth.current(), p = u && (EUPHONY.plans.find(x => x.id === u.plan)?.name || (u.plan === "trial" ? "Free trial" : "Free")), hrs = S.listened / 60;
      return `<div class="top"><h1 tabindex="-1">Profile</h1></div>
        <div class="me"><div class="avatar" aria-hidden="true">${u ? esc((u.name || u.email)[0].toUpperCase()) : icon("user")}</div><div><h2>${u ? esc(u.name || "Listener") : "Guest listener"}</h2><p>${u ? `${esc(u.email)}<br>${p}` : "Create an account to put your name on your library."}</p></div>
        ${u ? `<button class="btn ghost small" data-do="rename-me">Edit name</button><a class="btn small" href="Plans.html">See plans</a>` : `<a class="btn ghost small" href="Login.html">Login</a><a class="btn small" href="Subscribe.html">Create account</a>`}</div>
        <dl class="stats">${[["Minutes listened", Math.floor(hrs)], ["Songs played", S.plays], ["Favourites", S.liked.length], ["Playlists", S.playlists.length]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
        ${head("Settings")}
        <div class="set"><div><b>Theme</b><small>Lavender by day, neon by night</small></div><button class="round" data-theme-toggle></button></div>
        <div class="set"><div><b>Equaliser</b><small>Five bands and presets</small></div><button class="btn ghost small" data-do="eq">Adjust</button></div>
        <div class="set"><div><b>Volume</b></div><input type="range" class="vol2" min="0" max="1" step=".01" value="${S.vol}" aria-label="Volume" style="max-width:190px"></div>
        <div class="set"><div><b>Notifications</b></div><a class="btn ghost small" href="#/notifications">Open</a></div>
        <div class="set"><div><b>Help and contact</b></div><a class="btn ghost small" href="Help.html">Open</a></div>
        <div class="set"><div><b>Euphony website</b></div><a class="btn ghost small" href="Euphony.html">Visit</a></div>
        ${u ? `<div class="set"><div><b>Log out</b><small>Your library stays in this browser</small></div><button class="btn ghost small" data-do="logout">Log out</button></div>` : ""}`;
    },
    missing: () => top("Not found", { back: 1 }) + `<p class="empty">This page or playlist no longer exists.<br><a class="btn" href="#/home">Go home</a></p>`
  };
  const deckGrid = () => `<div class="decks">${CAT.decks.map(d => `<article class="deck"><a href="#/deck/${d.id}"><img src="${d.art}" alt=""><b>${d.name}</b><small>${d.by}</small><small>${count(d.ids.length, "track")}</small></a><button class="play" data-do="play" data-key="deck/${d.id}" data-i="0" aria-label="Play ${d.name}">${icon("play")}</button></article>`).join("")}</div>`;
  let lastQ = "", allQueue = false;
  function find(q) { q = q.toLowerCase().trim(); return [...mine.values(), ...CAT.tracks].filter(t => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q)); }
  function results(q) {
    if (!q.trim()) return head("Browse genres") + genreGrid() + head("Mood Mixes") + moodGrid(CAT.moods);
    const l = find(q), low = q.toLowerCase().trim();
    const keys = [...CAT.moods.map(m => "mood/" + m.id), ...CAT.genres.map(m => "genre/" + m.id), ...CAT.decks.map(m => "deck/" + m.id), ...artists.map(a => "artist/" + slug(a)), ...S.playlists.map(p => "playlist/" + p.id)].filter(k => coll(k).name.toLowerCase().includes(low));
    if (!l.length && !keys.length) return `<p class="empty">No matches for "${esc(q)}". Check the spelling, or try a mood such as "chill".</p>`;
    return (l.length ? head("Songs") + `<ul class="rows">${l.map((t, i) => row(t.id, i, "search/now")).join("")}</ul>` : "") + (keys.length ? head("Mixes, artists and playlists") + `<ul class="rows">${keys.map(crow).join("")}</ul>` : "");
  }
  const listFor = key => key === "vault/all" ? vaultIds() : key === "all/songs" ? ids(CAT.tracks) : key === "search/now" ? ids(find(lastQ)) : (coll(key) || { ids: [] }).ids;

  /* ---------- Router ---------- */
  const COLL = ["mood", "deck", "genre", "artist", "album", "playlist", "chart"];
  function route() { const [name = "home", arg] = location.hash.replace(/^#\/?/, "").split("/"); return { name: name || "home", arg }; }
  const TAB = { home: "home", explore: "explore", library: "library", profile: "profile", search: "explore", mood: "explore", genre: "explore", chart: "explore", artist: "library", album: "library", playlist: "library", deck: "home", decks: "home", vault: "vault", lumi: "lumi", notifications: "home" };
  function draw(keep) {
    const { name, arg } = route(), y = scrollY, f = keep && document.activeElement, mark0 = f && view.contains(f) ? [f.dataset.do, f.dataset.id, f.dataset.key, f.dataset.i, f.dataset.at] : null;
    if (keep && name === "lumi") return;
    view.innerHTML = COLL.includes(name) ? screens.list(`${name}/${arg}`) : Object.hasOwn(screens, name) && name !== "list" ? screens[name](arg) : screens.missing();
    document.body.classList.toggle("at-player", name === "player");
    drawNav(); mark(); paintPlay(); paintTime(); UI.paintThemeButtons(); $$("input[type=range]", view).forEach(fill);
    if (keep) { scrollTo({ top: y, behavior: "instant" }); if (mark0) $$("[data-do],.grip", view).find(b => [b.dataset.do, b.dataset.id, b.dataset.key, b.dataset.i, b.dataset.at].join() === mark0.join())?.focus({ preventScroll: true }); }
    else { scrollTo({ top: 0, behavior: "instant" }); (name === "search" ? $("#q") : $("h1", view))?.focus({ preventScroll: true }); }
    if (name === "lumi") startLumi();
    if (name === "player") viz();
  }
  function drawNav() {
    const cur = TAB[route().name], a = (k, ic, t) => `<a href="#/${k}"${cur === k ? ' aria-current="page"' : ""}>${icon(ic)}<span>${t}</span></a>`;
    const main = a("home", "home", "Home") + a("explore", cur === "explore" ? "search" : "music", "Explore") + a("library", "wave", "Library") + a("profile", "user", "Profile");
    $("#tabs").innerHTML = main;
    $("#side").innerHTML = `<a class="brand" href="Euphony.html"><img src="assets/img/logo-128.png" alt="" width="42" height="42"><span>Euphony</span></a><nav aria-label="Main">${main}${a("vault", "download", "Offline Vault")}${a("lumi", "disc", "Lumi AI DJ")}</nav><h2>Your playlists</h2>${["liked", ...S.playlists.map(p => p.id)].map(i => `<a class="pl" href="#/playlist/${i}"><span>${esc(coll("playlist/" + i).name)}</span></a>`).join("")}`;
  }
  const controls = () => `<button class="ib${S.shuffle ? " on" : ""}" data-do="shuffle" aria-pressed="${S.shuffle}" aria-label="Shuffle">${icon("shuffle")}</button><button class="ib" data-do="prev" aria-label="Previous">${icon("prev")}</button><button class="play" data-do="toggle"></button><button class="ib" data-do="next" aria-label="Next">${icon("next")}</button>
    <button class="ib${S.repeat !== "off" ? " on" : ""}" data-do="repeat" aria-label="Repeat: ${S.repeat}">${S.repeat === "one" ? `<span class="one">1</span>${icon("repeat")}` : icon("repeat")}</button>`;
  function drawBar() {
    const t = now(); bar.hidden = !t; if (!t) return;
    bar.innerHTML = `<a class="song" href="#/player" aria-label="Open player: ${esc(t.title)} by ${esc(t.artist)}"><img src="${pic(t)}" alt=""><span class="two"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></a>
      <div class="mid"><div class="transport">${controls()}</div><div class="scrub"><span class="t-now">0:00</span><input type="range" class="seek" min="0" step="1" aria-label="Seek"><span class="t-end"></span></div></div>
      <div class="end">${heart(t.id)}<a class="ib" href="#/player" aria-label="Queue">${icon("queue")}</a><button class="ib" data-do="mute" aria-label="Mute">${icon(S.vol ? "volume" : "mute")}</button><input type="range" id="vol" min="0" max="1" step=".01" value="${S.vol}" aria-label="Volume"></div>
      <div class="mini-only"><button class="play" data-do="toggle"></button><button class="ib" data-do="next" aria-label="Next">${icon("next")}</button></div>`;
    paintPlay(); paintTime(); fill($("#vol"));
  }

  /* ---------- Live updates ---------- */
  const fill = i => i.style.setProperty("--p", ((i.value - i.min) / ((i.max - i.min) || 1)) * 100 + "%");
  function paintPlay() { $$("[data-do=toggle]").forEach(b => { b.innerHTML = icon(E.playing ? "pause" : "play"); b.setAttribute("aria-label", E.playing ? "Pause" : "Play"); }); if ("mediaSession" in navigator) navigator.mediaSession.playbackState = E.playing ? "playing" : "paused"; }
  let dragging = false;
  function paintTime() {
    if (dragging) return; const t = E.time, d = E.duration || 1;
    $$(".seek").forEach(i => { i.max = d; i.value = t; i.setAttribute("aria-valuetext", `${mmss(t)} of ${mmss(d)}`); fill(i); });
    $$(".t-now").forEach(e => e.textContent = mmss(t)); $$(".t-end").forEach(e => e.textContent = mmss(d)); bar.style.setProperty("--done", t / d);
  }
  function mark() { const t = now(); $$("[data-track]").forEach(r => r.classList.toggle("live", !!t && r.dataset.track === t.id)); }
  let ticks = 0; setInterval(() => { if (!E.playing) return; paintTime(); S.listened += .5; if (++ticks % 10 === 0) flush(); }, 500);
  let raf;
  function viz() {
    cancelAnimationFrame(raf); const c = $("#viz"); if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const g = c.getContext("2d"); c.width = c.clientWidth * 2; c.height = c.clientHeight * 2; g.fillStyle = "rgba(255,255,255,.75)";
    (function frame() { if (!c.isConnected) return; g.clearRect(0, 0, c.width, c.height); const l = E.levels(36), w = c.width / 36; if (E.playing) l.forEach((v, i) => { const h = v * v * c.height; g.beginPath(); g.roundRect(i * w + w * .28, c.height - h - 14, w * .44, h, w * .22); g.fill(); }); raf = requestAnimationFrame(frame); })();
  }

  /* ---------- Sheets ---------- */
  function openSheet(title, html) { sheet.innerHTML = `<header><h2>${title}</h2><button class="round" data-do="close" aria-label="Close">${icon("close")}</button></header>${html}`; if (!sheet.open) sheet.showModal(); $$("input[type=range]", sheet).forEach(fill); }
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
  const opt = (d, ic, t, x = "") => `<button class="opt" data-do="${d}" ${x}>${icon(ic)}${t}</button>`;
  function trackMenu(id, key) {
    const t = track(id), x = `data-id="${id}" data-key="${key || ""}"`, own = key && coll(key)?.own;
    openSheet(esc(t.title), opt("play-next", "queue", "Play next", x) + opt("enqueue", "plus", "Add to queue", x) + opt("like", "heart", S.liked.includes(id) ? "Remove from favourites" : "Add to favourites", x) + opt("pick-list", "music", "Add to playlist", x)
      + (own ? opt("unlist", "trash", "Remove from this playlist", x) : "")
      + (t.own ? opt("forget", "trash", "Delete from this device", x) : opt("vault", S.vault.includes(id) ? "trash" : "download", S.vault.includes(id) ? "Remove from Offline Vault" : "Save to Offline Vault", x) + `<a class="opt" href="#/artist/${slug(t.artist)}" data-do="close">${icon("user")}Go to artist</a>`));
  }
  function nameSheet(title, value, cta, done) {
    openSheet(title, `<form id="name-form"><div class="field"><label for="nm">Name</label><input id="nm" maxlength="60" required value="${esc(value)}"></div><button class="btn wide">${cta}</button></form>`);
    $("#nm").select(); $("#name-form").onsubmit = e => { e.preventDefault(); const v = $("#nm").value.trim(); if (!v) return; sheet.close(); done(v); };
  }
  function makeList(name, first = []) { const id = Date.now().toString(36); S.playlists.unshift({ id, name, ids: first }); save(); return id; }
  function eqSheet() {
    const names = ["60 Hz", "230 Hz", "910 Hz", "3.6 kHz", "14 kHz"], P = { Flat: [0, 0, 0, 0, 0], Bass: [8, 5, 0, 0, 1], Vocal: [-3, 0, 5, 4, 0], Bright: [0, 0, 1, 5, 7], Night: [-5, 1, 3, 1, -4] };
    openSheet("Equaliser", `<div class="chips">${Object.keys(P).map(k => `<button class="chip" data-preset="${k}" aria-pressed="${P[k].join() === S.eq.join()}">${k}</button>`).join("")}</div><div class="eq">${names.map((n, i) => `<label><output>${S.eq[i]}</output><input type="range" min="-12" max="12" step="1" value="${S.eq[i]}" data-band="${i}" aria-label="${n}, decibels">${n}</label>`).join("")}</div>`);
    const set = a => { S.eq = a; a.forEach((g, i) => E.setEq(i, g)); save(); $$(".chip", sheet).forEach(c => c.setAttribute("aria-pressed", P[c.dataset.preset].join() === a.join())); $$("output", sheet).forEach((o, i) => o.textContent = a[i]); };
    $$("[data-preset]", sheet).forEach(b => b.onclick = () => { set([...P[b.dataset.preset]]); $$("[data-band]", sheet).forEach((s, i) => s.value = S.eq[i]); });
    $$("[data-band]", sheet).forEach(s => s.oninput = () => { const a = [...S.eq]; a[s.dataset.band] = +s.value; set(a); });
  }

  /* ---------- Clicks ---------- */
  let preMute = .8;
  const acts = {
    play: d => playList(listFor(d.key), +d.i, coll(d.key) ? d.key : null), toggle: () => { E.playing ? E.pause() : E.play(); }, next: () => next(), prev, like: d => { if (sheet.open) sheet.close(); like(d.id); },
    shuffle: () => setShuffle(!S.shuffle), repeat: () => setRepeat({ off: "all", all: "one", one: "off" }[S.repeat]),
    "shuffle-play": d => { S.shuffle = true; const l = listFor(d.key); playList(l, Math.floor(Math.random() * l.length), d.key); },
    jump: d => { S.at = +d.i; cue(); }, mute: () => { if (S.vol) { preMute = S.vol; setVol(0); } else setVol(preMute); }, "all-queue": () => { allQueue = !allQueue; draw(true); },
    back: () => { hops > 0 ? history.back() : location.hash = "#/home"; }, chip: d => { history.replaceState(null, "", "#/" + d.to); draw(true); },
    menu: d => trackMenu(d.id, d.key), close: () => sheet.close(), eq: eqSheet, "play-next": d => { sheet.close(); enqueue(d.id, true); }, enqueue: d => { sheet.close(); enqueue(d.id); },
    cmenu: d => { const c = coll(d.key), x = `data-key="${d.key}" data-i="0"`; openSheet(esc(c.name), opt("play", "play", "Play", x) + opt("shuffle-play", "shuffle", "Shuffle", x) + opt("queue-all", "queue", "Add all to queue", x) + (c.own ? opt("rename", "edit", "Rename", x) + opt("ask-delete", "trash", "Delete playlist", x) : "")); },
    "queue-all": d => { sheet.close(); const l = listFor(d.key); S.queue.push(...l); save(); toast(`Added ${count(l.length, "song")} to queue`); },
    "new-list": () => nameSheet("Create playlist", "", "Create", n => { location.hash = "#/playlist/" + makeList(n); }),
    "pick-list": d => openSheet("Add to playlist", opt("list-new", "plus", "New playlist", `data-id="${d.id}"`) + S.playlists.map(p => opt("list-add", "music", esc(p.name), `data-id="${d.id}" data-list="${p.id}"`)).join("")),
    "list-new": d => nameSheet("Create playlist", "", "Create and add song", n => { makeList(n, [d.id]); toast(`Added to ${n}`); draw(true); }),
    "list-add": d => { const p = S.playlists.find(p => p.id === d.list); sheet.close(); if (p.ids.includes(d.id)) return toast(`Already in ${p.name}`); p.ids.push(d.id); save(); toast(`Added to ${p.name}`); draw(true); },
    unlist: d => { const p = S.playlists.find(p => "playlist/" + p.id === d.key); p.ids = p.ids.filter(i => i !== d.id); save(); sheet.close(); draw(true); toast(`Removed from ${p.name}`); },
    rename: d => { const p = S.playlists.find(p => "playlist/" + p.id === d.key); nameSheet("Rename playlist", p.name, "Save", n => { p.name = n; save(); draw(true); }); },
    "ask-delete": d => { const c = coll(d.key); openSheet("Delete this playlist?", `<p style="margin-bottom:18px">"${esc(c.name)}" will be removed. The songs stay in Euphony.</p><button class="btn wide" data-do="delete-list" data-key="${d.key}">Delete playlist</button>`); },
    "delete-list": d => { S.playlists = S.playlists.filter(p => "playlist/" + p.id !== d.key); S.recent = S.recent.filter(k => k !== d.key); save(); sheet.close(); toast("Playlist deleted"); if (location.hash === "#/" + d.key) location.hash = "#/library"; else draw(true); },
    vault: d => { const on = !S.vault.includes(d.id); S.vault = on ? [d.id, ...S.vault] : S.vault.filter(i => i !== d.id); save(); sheet.close(); toast(on ? "Saved to Offline Vault" : "Removed from Offline Vault"); draw(true); },
    forget: async d => { sheet.close(); try { await files("readwrite", s => s.delete(d.id)); } catch (e) { return toast("That song couldn't be deleted"); } const playing = now()?.id === d.id; mine.delete(d.id); tidy(); if (playing) cue(0, false); drawBar(); draw(true); toast("Deleted from this device"); },
    "add-files": () => $("#files").click(), logout: () => { auth.logout(); toast("Logged out"); draw(true); }, "rename-me": () => nameSheet("Edit name", auth.current().name || "", "Save", n => { auth.update({ name: n }); draw(true); }),
    ask: (d, b) => tell(b.textContent), mic
  };
  document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (!b || b.disabled) return; const f = acts[b.dataset.do]; if (!f) return; const inSheet = sheet.contains(b); f(b.dataset, b); if (inSheet && ["play", "shuffle-play"].includes(b.dataset.do)) sheet.close(); });
  document.addEventListener("input", e => {
    const i = e.target; if (i.type === "range") fill(i);
    if (i.matches(".seek")) { dragging = true; $$(".t-now").forEach(x => x.textContent = mmss(i.value)); }
    if (i.id === "vol" || i.matches(".vol2")) setVol(+i.value);
    if (i.id === "q") { lastQ = i.value; $("#hits").innerHTML = results(lastQ); mark(); }
  });
  document.addEventListener("change", e => { if (e.target.matches(".seek")) { dragging = false; E.seek(+e.target.value); save(); } });
  document.addEventListener("keydown", e => {
    const g = e.target.closest?.(".grip");
    if (g && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); const a = +g.dataset.at, b = a + (e.key === "ArrowUp" ? -1 : 1); if (b > S.at && b < S.queue.length) { move(a, b); $(`.grip[data-at="${b}"]`)?.focus(); } return; }
    if (e.target.matches("input, textarea, button, a, select, summary") || sheet.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = { " ": acts.toggle, k: acts.toggle, n: () => next(), p: prev, m: acts.mute, l: () => like(now().id), ArrowRight: () => E.seek(E.time + 5), ArrowLeft: () => E.seek(E.time - 5) }[e.key];
    if (k) { e.preventDefault(); k(); }
  });
  function move(a, b) { const [x] = S.queue.splice(a, 1); S.queue.splice(b, 0, x); save(); draw(true); }
  document.addEventListener("pointerdown", e => { // drag a queue row by its handle
    const g = e.target.closest(".grip"); if (!g) return; e.preventDefault(); g.focus();
    const li = g.closest(".row"), h = li.offsetHeight + 6, y0 = e.clientY, a = +g.dataset.at, all = $$("#queue .row"), i0 = all.indexOf(li); let to = i0; li.classList.add("drag"); g.setPointerCapture(e.pointerId);
    const mv = ev => { const dy = ev.clientY - y0; li.style.transform = `translateY(${dy}px)`; to = Math.max(0, Math.min(all.length - 1, i0 + Math.round(dy / h))); all.forEach((r, i) => { if (r !== li) r.style.transform = i > i0 && i <= to ? `translateY(${-h}px)` : i < i0 && i >= to ? `translateY(${h}px)` : ""; }); };
    const up = () => { g.removeEventListener("pointermove", mv); if (to !== i0) move(a, a + to - i0); else { all.forEach(r => r.style.transform = ""); li.classList.remove("drag"); } };
    g.addEventListener("pointermove", mv); g.addEventListener("pointerup", up, { once: true }); g.addEventListener("pointercancel", up, { once: true });
  });

  /* ---------- Lumi: matches commands with simple rules, on this device ---------- */
  const talk = [["lumi", "Hi, I'm Lumi. Name a song, an artist or a mood, or tell me to pause, skip, shuffle or change the volume."]];
  const paintLog = () => { const l = $("#log"); if (l) { l.innerHTML = talk.map(([w, t]) => `<div class="msg${w === "me" ? " me" : ""}">${esc(t)}</div>`).join(""); l.scrollTop = l.scrollHeight; } };
  function startLumi() { paintLog(); $("#ask").onsubmit = e => { e.preventDefault(); const i = $("#say"), v = i.value.trim(); if (v) { i.value = ""; tell(v); } }; }
  function tell(text, spoken) {
    const r = think(text).replace(/\.\.$/, "."); talk.push(["me", text], ["lumi", r]); paintLog();
    if (spoken && window.speechSynthesis) { const u = new SpeechSynthesisUtterance(r); u.volume = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  }
  const WORDS = { chill: /chill|calm|relax|mellow|soft/, focus: /focus|study|work\b|concentrat|read/, workout: /workout|gym|run\b|running|energy|hype|pump/, late: /late|night|sleep|midnight/, feel: /happy|feel good|sunny|cheer|upbeat/, road: /road|drive|driving|trip/ };
  function think(raw) {
    const q = raw.toLowerCase().replace(/[^\w\s%.'-]/g, "").replace(/^(hey |ok |okay |hi )?(lumi )?(please |can you |could you )?/, "").trim(), t = now(); let m;
    const go = (key, say) => { playList(coll(key).ids, S.shuffle ? 0 : 0, key); return say || `Playing ${coll(key).name}, starting with ${now().title}.`; };
    if (/^(pause|stop|quiet|shush)\b/.test(q)) { E.pause(); return "Paused."; }
    if (/^(resume|continue|unpause|play)$/.test(q)) { E.play(); return `Playing ${t.title}.`; }
    if (/^(skip|next)\b/.test(q)) { next(); return `Skipped. This is ${now().title} by ${now().artist}.`; }
    if (/^(previous|go back|last song|back)\b/.test(q)) { if (S.at) S.at--; cue(); return `Going back to ${now().title}.`; }
    if (/\brestart|start over/.test(q)) { E.seek(0); return "From the top."; }
    if (/what('?s| is).*(playing|this|song)|who (sings|is) this/.test(q)) return `This is ${t.title} by ${t.artist}.`;
    if ((m = q.match(/volume.*?(\d{1,3})/))) { setVol(m[1] / 100); return `Volume at ${Math.min(100, +m[1])} percent.`; }
    if (/unmute/.test(q)) { setVol(preMute); return "Sound is back on."; }
    if (/\bmute/.test(q)) { if (S.vol) preMute = S.vol; setVol(0); return "Muted."; }
    if (/louder|volume up|turn (it |this )?up/.test(q)) { setVol(S.vol + .15); return `Volume at ${Math.round(S.vol * 100)} percent.`; }
    if (/quieter|softer|volume down|turn (it |this )?down/.test(q)) { setVol(S.vol - .15); return `Volume at ${Math.round(S.vol * 100)} percent.`; }
    if (/shuffle/.test(q)) { setShuffle(!/off|stop/.test(q)); return S.shuffle ? "Shuffling what's next." : "Back to playing in order."; }
    if (/repeat|loop/.test(q)) { setRepeat(/off|stop/.test(q) ? "off" : /this|song|one/.test(q) ? "one" : "all"); return { off: "Repeat is off.", one: "I'll repeat this song.", all: "I'll repeat the queue." }[S.repeat]; }
    if (/(dark|night) (mode|theme)/.test(q)) { UI.setTheme("dark"); return "Lights down."; }
    if (/(light|day) (mode|theme)/.test(q)) { UI.setTheme("light"); return "Lights up."; }
    if ((m = raw.match(/^(?:\W*(?:hey\s+)?lumi\W+)?(?:please\s+|can you\s+)?(?:create|make|start)\s+(?:me\s+)?(?:a\s+)?(?:new\s+)?playlist(?:\s+(?:called|named))?\s*(.*)/i))) { const n = (m[1] || "").trim() || "Lumi mix"; makeList(n); drawNav(); return `Created "${n}". Add songs from the menu beside any track.`; }
    if (/(like|love|favou?rite) (this|it)|add (this|it).*favou?rite/.test(q)) { if (!S.liked.includes(t.id)) like(t.id); return `${t.title} is in your favourites.`; }
    if ((m = q.match(/^(?:open|go to|show)(?: my| the)? (home|explore|library|profile|player|vault|search)/))) { const to = m[1]; setTimeout(() => location.hash = "#/" + to, 500); return `Opening ${to}.`; }
    const want = q.replace(/^(play|put on|queue|i want|give me|find)\s+/, "").replace(/^(me |some |something |a |the song |song )+/, "").replace(/^(music|songs?|something|anything) (by|from) /, "").replace(/\s+(music|songs?|please)$/, "").trim();
    if (/surprise|anything|random/.test(q)) { const x = CAT.tracks[Math.floor(Math.random() * CAT.tracks.length)]; playList([x.id, ...mix(ids(CAT.tracks).filter(i => i !== x.id)).slice(0, 9)]); return `Try this: ${now().title} by ${now().artist}.`; }
    if (/favou?rites|liked/.test(q)) return S.liked.length ? go("playlist/liked") : "Your favourites are empty. Tap the heart on a song first.";
    if (want) {
      const by = want.replace(/ by .*/, ""), hit = find(want)[0] || find(by).find(x => want.includes(x.artist.toLowerCase())) || null;
      const pl = S.playlists.find(p => p.name.toLowerCase() === want); if (pl) return pl.ids.length ? go("playlist/" + pl.id) : `${pl.name} has no songs yet.`;
      const g = CAT.genres.find(g => slug(g.name).replace("-", "") === want.replace(/[\s-]/g, "") || (g.id === "edm" && /electronic|dance/.test(want))); if (g) return go("genre/" + g.id);
      const exact = find(want).find(x => x.title.toLowerCase().replace(/\.$/, "") === want); if (exact) { playList([exact.id, ...ids(CAT.tracks.filter(x => x.genre === exact.genre && x.id !== exact.id))]); return `Playing ${exact.title} by ${exact.artist}.`; }
      for (const k in WORDS) if (WORDS[k].test(q)) return go("mood/" + k);
      if (hit && want.length > 2) { playList([hit.id, ...ids(find(hit.artist)).filter(i => i !== hit.id)]); return `Playing ${hit.title} by ${hit.artist}.`; }
    }
    return `I couldn't match "${raw}". Try a mood like "play something chill", a song title, or "pause".`;
  }
  let ear;
  function mic(d, b) {
    if (ear) { ear.stop(); return; }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; ear = new R(); ear.lang = navigator.language || "en-US"; b.classList.add("hot"); b.setAttribute("aria-label", "Stop listening");
    const was = E.playing; if (was) E.pause(); let heard = "";
    ear.onresult = e => { heard = e.results[0][0].transcript; };
    ear.onerror = e => { if (e.error !== "aborted") toast({ "not-allowed": "Microphone access is blocked. Allow it in your browser's site settings.", "no-speech": "Lumi didn't hear anything. Try again.", network: "Voice needs an internet connection. You can type instead." }[e.error] || "Voice input stopped. You can type instead."); };
    ear.onend = () => { ear = null; b.classList.remove("hot"); b.setAttribute("aria-label", "Speak to Lumi"); if (was) E.play(); if (heard) tell(heard, true); };
    try { ear.start(); } catch (e) { ear.onend(); }
  }

  /* ---------- Start ---------- */
  function tidy() { const cur = S.queue[S.at]; S.queue = S.queue.filter(track); const i = S.queue.indexOf(cur); if (i < 0) { S.pos = 0; S.at = Math.min(S.at, Math.max(0, S.queue.length - 1)); } else S.at = i; if (!S.queue.length) { S.queue = ["timeless", "dreamer", "unfold"]; S.at = 0; } S.liked = S.liked.filter(track); S.playlists.forEach(p => p.ids = p.ids.filter(track)); }
  let hops = 0; addEventListener("hashchange", () => { hops++; if (sheet.open) sheet.close(); draw(); });
  document.addEventListener("themechange", () => { drawBar(); draw(true); });
  (async () => {
    try { (await files("readonly", s => s.getAll())).forEach(addMine); } catch (e) {}
    tidy(); cue(S.pos || 0, false); drawBar(); draw();
  })();
})();
