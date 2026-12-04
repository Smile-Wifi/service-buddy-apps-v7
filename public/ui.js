/* Service Buddy AI – UI helpers: SVG icons + hamburger drawer */
(function () {
  var c = function (x, y, r) { return "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0"; };
  var I = {
    hammer: "M12 5l5-2 4 4-2 5-3-3zM12 5l7 7M14 9L4 19l1.5 1.5L16 11",
    wrench: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
    bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
    scissors: c(6, 6, 3) + c(6, 18, 3) + "M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12",
    lotus: "M12 21c-4-2-7-5-7-9 3 0 5 1 7 3 2-2 4-3 7-3 0 4-3 7-7 9zM12 15c-2-3-2-7 0-11 2 4 2 8 0 11",
    broom: "M15 3l-4 8M6 11h10l3 10H3zM8 16l-1 5M12 16v5",
    snow: "M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7M9 4l3 2 3-2M9 20l3-2 3 2",
    brush: "M18 3l3 3-9 9-3-3zM9 12c-3 0-4 2-4 4s-1 3-2 4c3 1 7 0 7-4",
    brick: "M3 5h18v14H3zM3 12h18M9 5v7M15 12v7",
    flame: "M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4 0-7 1-10z",
    home: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
    grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
    plant: "M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7zM12 14c0-4 3-6 8-6 0 5-3 7-8 6",
    bug: "M8 8a4 4 0 018 0v6a4 4 0 01-8 0zM12 8v12M3 10l5 2M21 10l-5 2M3 18l5-2M21 18l-5-2",
    plug: "M9 2v5M15 2v5M6 7h12v4a6 6 0 01-12 0zM12 17v5",
    fridge: "M6 2h12v20H6zM6 10h12M9 5v2M9 13v3",
    washer: "M4 2h16v20H4zM4 7h16" + c(12, 15, 4),
    tv: "M3 6h18v12H3zM8 21h8M12 18v3",
    phone: "M7 2h10v20H7zM11 18h2",
    laptop: "M5 5h14v10H5zM2 19h20",
    video: "M2 8h14v8H2zM16 11l6-3v8l-6-3",
    wifi: "M2 9a15 15 0 0120 0M5 13a10 10 0 0114 0M8.5 16.5a5 5 0 017 0M12 20h.01",
    key: c(8, 15, 4) + "M11 12l9-9M16 7l3 3M14 9l2 2",
    box: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
    wheel: c(12, 12, 9) + c(12, 12, 2) + "M3 12h7M14 12h7M12 14v7",
    gear: c(12, 12, 3) + "M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
    drop: "M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z",
    bike: c(5, 17, 3) + c(19, 17, 3) + "M5 17l4-8h5l5 8M9 9L7 6H5",
    tire: c(12, 12, 9) + c(12, 12, 3) + "M12 3v6M12 15v6M3 12h6M15 12h6",
    shirt: "M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 01-8 0z",
    spool: "M6 4h12M6 20h12M8 4v16M16 4v16M8 9l8 2M8 14l8 2",
    shoe: "M2 17v-3l5-3 3 2 6 1c3 1 6 2 6 4v1H2zM2 20h20",
    comb: "M4 8h16v4H4zM6 12v5M9 12v5M12 12v5M15 12v5M18 12v5",
    lipstick: "M9 21V12h6v9zM10 12V6l4-3v9",
    polish: "M9 11h6v10H9zM10 11V7h4v4M11 3h2v4h-2z",
    mirror: c(12, 9, 6) + "M12 15v6M8 21h8",
    dumbbell: "M2 9v6M5 6v12M19 6v12M22 9v6M5 12h14",
    book: "M12 6a4 4 0 00-4-3H3v15h5a4 4 0 014 3 4 4 0 014-3h5V3h-5a4 4 0 00-4 3zM12 6v15",
    note: "M9 18V5l12-2v13" + c(6, 18, 3) + c(18, 16, 3),
    bottle: "M9 3h6v3H9zM8 6h8v15H8zM8 11h8",
    heart: "M12 21s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z",
    cross: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
    paw: "M12 14c-3 0-5 2-5 4s2 3 5 3 5-1 5-3-2-4-5-4z" + c(5, 11, 1.5) + c(9, 6, 1.5) + c(15, 6, 1.5) + c(19, 11, 1.5),
    camera: "M3 8h4l2-3h6l2 3h4v12H3z" + c(12, 14, 4),
    party: "M4 20l5-14 9 9zM14 4v2M19 8h2M18 3l1 1",
    utensils: "M6 3v8M4 3v5a2 2 0 004 0V3M6 11v10M17 3c-2 2-2 6 0 8v10",
    chef: "M6 14a4 4 0 011-8 5 5 0 0110 0 4 4 0 011 8zM6 14v6h12v-6",
    bread: "M5 11a4 4 0 014-6h6a4 4 0 014 6v9H5zM9 11v3M13 11v3",
    palette: "M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a3 3 0 003-3c0-6-4-11-8-11zM7.5 11h.01M10 7h.01M15 7h.01",
    globe: c(12, 12, 9) + "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    sofa: "M4 11V8a2 2 0 012-2h12a2 2 0 012 2v3M2 13a2 2 0 014 0v3h12v-3a2 2 0 014 0v5H2zM5 18v2M19 18v2",
    chair: "M7 3h10v9H7zM5 12h14v3H5zM7 15v6M17 15v6",
    cal: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
    user: c(12, 12, 10) + c(12, 10, 3) + "M6 19c1-3 4-4 6-4s5 1 6 4",
    search: c(11, 11, 7) + "M20 20l-4-4",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
    settings: c(12, 12, 3) + "M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
    close: "M5 5l14 14M19 5L5 19",
    chat: "M4 4h16v12H9l-5 4z",
    clock: c(12, 12, 9) + "M12 7v5l3 2",
    vol: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11",
    mute: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"
  };
  // category name keyword -> icon (first match wins). Unknown names fall back to the DB emoji.
  var MAP = [
    [/carpent|woodwork/, "hammer"], [/plumb/, "wrench"], [/electric/, "bolt"], [/barber/, "scissors"],
    [/massage|spa|yoga/, "lotus"], [/clean|janitor|maid/, "broom"], [/aircon|air.?con|hvac|cooling/, "snow"],
    [/paint/, "brush"], [/mason|concret/, "brick"], [/weld/, "flame"], [/roof/, "home"], [/tile/, "grid"],
    [/garden|landscap|lawn/, "plant"], [/pest|termite/, "bug"], [/appliance/, "plug"], [/refrig|freezer/, "fridge"],
    [/washing|laundry machine/, "washer"], [/\btv\b|television/, "tv"], [/phone|mobile/, "phone"], [/laptop|computer|pc /, "laptop"],
    [/cctv|camera install|video/, "video"], [/wifi|internet|network/, "wifi"], [/lock/, "key"], [/mover|moving|delivery|courier/, "box"],
    [/driver|chauffeur/, "wheel"], [/mechanic|auto/, "gear"], [/car ?wash/, "drop"], [/motor/, "bike"], [/tire|tyre/, "tire"],
    [/laundry/, "shirt"], [/dress|tailor|sew/, "spool"], [/shoe/, "shoe"], [/hair|salon/, "comb"], [/makeup|beauty/, "lipstick"],
    [/nail|mani|pedi/, "polish"], [/train|fitness|gym/, "dumbbell"], [/tutor|teach|lesson/, "book"], [/music/, "note"],
    [/baby|nanny|child/, "bottle"], [/care ?giver|elder|senior/, "heart"], [/nurse|medical|health/, "cross"],
    [/pet|dog|groom|vet/, "paw"], [/photo/, "camera"], [/event|party|host/, "party"], [/cater/, "utensils"],
    [/cook|chef/, "chef"], [/bak/, "bread"], [/design|graphic|art/, "palette"], [/web|develop|software|it /, "globe"],
    [/interior/, "sofa"], [/furniture|assembl/, "chair"]
  ];
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + I[k] + '"/></svg>'; }
  window.sbSvg = svg; // exposed so the ad-sound block below can use the icons (I is private to this closure)
  window.sbIcon = function (name, fallback) {
    var n = String(name || "").toLowerCase();
    for (var i = 0; i < MAP.length; i++) if (MAP[i][0].test(n)) return svg(MAP[i][1]);
    return '<span class="emo">' + String(fallback || "🔧").replace(/[&<>"']/g, "") + "</span>";
  };
  function fill() { document.querySelectorAll("[data-i]").forEach(function (e) { e.innerHTML = svg(e.dataset.i); }); }

  document.addEventListener("DOMContentLoaded", function () {
    fill();
    var root = document.getElementById("drawer"), btn = document.getElementById("menuBtn"),
        closeBtn = document.getElementById("closeBtn"), panel = root.querySelector(".panel");
    function setOpen(o) {
      root.classList.toggle("open", o);
      root.setAttribute("aria-hidden", !o);
      btn.setAttribute("aria-expanded", o);
      btn.setAttribute("aria-label", o ? "Close menu" : "Open menu");
      document.body.classList.toggle("locked", o);
      if (o) setTimeout(function () { closeBtn.focus(); }, 50); else btn.focus({ preventScroll: true });
    }
    btn.addEventListener("click", function () { setOpen(true); });
    closeBtn.addEventListener("click", function () { setOpen(false); });
    document.getElementById("scrim").addEventListener("click", function () { setOpen(false); });
    panel.querySelectorAll(".p-list a").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (a.getAttribute("href") === "#") e.preventDefault();   // in-app tabs (data-go handled by customer.js)
        setOpen(false);
      });
    });
    document.getElementById("drawerLogin").addEventListener("click", function (e) {
      e.preventDefault(); setOpen(false);
      if (window.sbUser) db.auth.signOut(); else document.getElementById("auth").showModal();
    });
    document.addEventListener("keydown", function (e) {
      if (!root.classList.contains("open")) return;
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab") {
        var f = panel.querySelectorAll("a[href],button"), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    var x0 = null;
    panel.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    panel.addEventListener("touchend", function (e) { if (x0 !== null && e.changedTouches[0].clientX - x0 > 70) setOpen(false); x0 = null; });
  });
})();

/* Tap sound: DISABLED (enabled() always returns false). */
(function () {
  var KEY = "sb_sound", SRC = "/sounds/tap.mp3", ctx = null, buf = null, tried = false, last = 0;
  function enabled() { return false; }
  function ensure() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); }
    if (ctx.state === "suspended") ctx.resume();
    if (!tried) {
      tried = true;
      fetch(SRC).then(function (r) { return r.ok ? r.arrayBuffer() : Promise.reject(); })
        .then(function (ab) { return new Promise(function (ok, no) { ctx.decodeAudioData(ab, ok, no); }); })
        .then(function (b) { buf = b; }).catch(function () {});
    }
    return true;
  }
  function pop() {
    var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.14);
  }
  function play() {
    var now = Date.now(); if (now - last < 60) return; last = now;
    if (!enabled() || !ensure() || ctx.state !== "running") return;
    if (buf) { var s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); s.start(); } else pop();
  }
  document.addEventListener("pointerdown", play, { capture: true, passive: true });
  ["touchend", "click"].forEach(function (ev) { document.addEventListener(ev, function () { if (enabled()) ensure(); }, { capture: true, passive: true }); }); // iOS unlock
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("soundToggle"); if (!b) return;
    function paint() { var on = enabled(); b.textContent = "Tap sound: " + (on ? "On" : "Off"); b.setAttribute("aria-pressed", on); }
    b.addEventListener("click", function () { try { localStorage.setItem(KEY, enabled() ? "off" : "on"); } catch (e) {} paint(); });
    paint();
  });
})();

/* Ad video sound: starts muted (browser autoplay rule), turns sound ON at the user's first tap/touch
   anywhere (retries until the browser actually allows it), has a speaker button, remembers "muted",
   and pauses whenever the video is off-screen / tab hidden. */
document.addEventListener("DOMContentLoaded", function () {
  var v = document.getElementById("adVideo"), b = document.getElementById("adSound");
  if (!v || !b) return;
  var KEY = "sb_ad_sound", userMuted = false, unlocked = false;
  try { userMuted = localStorage.getItem(KEY) === "off"; } catch (e) {}
  var icon = function (k) { return window.sbSvg ? window.sbSvg(k) : ""; };
  function paint() {
    b.innerHTML = icon(v.muted ? "mute" : "vol");
    b.setAttribute("aria-pressed", !v.muted);
    b.setAttribute("aria-label", v.muted ? "Turn ad sound on" : "Turn ad sound off");
  }
  // returns a Promise<boolean>: true if the video is now playing with sound
  function unmute() {
    v.muted = false; v.volume = 1;
    var p = v.play();
    if (p && p.then) return p.then(function () { paint(); return true; }, function () { v.muted = true; paint(); return false; });
    paint(); return Promise.resolve(true);
  }
  v.muted = true; paint();

  b.addEventListener("click", function (e) {
    e.stopPropagation(); unlocked = true;
    if (v.muted) { userMuted = false; unmute(); } else { userMuted = true; v.muted = true; paint(); }
    try { localStorage.setItem(KEY, userMuted ? "off" : "on"); } catch (err) {}
  });

  // first tap/touch anywhere = permission to play sound (retries until it actually works)
  var trying = false, gestures = ["touchend", "pointerup", "click"];
  function onGesture(e) {
    if (unlocked || trying || userMuted || b.contains(e.target)) return;
    trying = true;
    unmute().then(function (ok) {
      trying = false;
      if (ok) { unlocked = true; gestures.forEach(function (g) { document.removeEventListener(g, onGesture, true); }); }
    });
  }
  gestures.forEach(function (g) { document.addEventListener(g, onGesture, { capture: true, passive: true }); });

  // only play while visible (Home tab on screen); never let ad audio run in the background
  function sync() { if (!document.hidden && vis) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
  var vis = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; sync(); }, { threshold: 0.25 }).observe(v);
  document.addEventListener("visibilitychange", sync);
  v.addEventListener("loadeddata", paint);
});