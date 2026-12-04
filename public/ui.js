/* Service Buddy AI – UI - CLEAN FIX - Hamburger + Icons */
(function () {
  var I = {
    home: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
    grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
    cal: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
    user: "M12 10a3 3 0 100-6 3 3 0 000 6zM6 19c1-3 4-4 6-4s5 1 6 4",
    chat: "M4 4h16v12H9l-5 4z",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
    settings: "M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
    close: "M5 5l14 14M19 5L5 19",
    search: "M11 11a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
    clock: "M12 2a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
    vol: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6",
    mute: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6",
    wrench: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
    hammer: "M12 5l5-2 4 4-2 5-3-3zM12 5l7 7M14 9L4 19l1.5 1.5L16 11"
  };

  function svg(k) {
    if (!I[k]) return "";
    return [STRIPPED 55 bytes] + I[k] + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function fill() {
    document.querySelectorAll("[data-i]").forEach(function (e) {
      var name = e.getAttribute("data-i");
      if (I[name]) e.innerHTML = svg(name);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    fill();
    var root = document.getElementById("drawer");
    var btn = document.getElementById("menuBtn");
    var closeBtn = document.getElementById("closeBtn");
    var scrim = document.getElementById("scrim");
    if (!root || !btn) return;
    
    var panel = root.querySelector(".panel");

    function setOpen(o) {
      root.classList.toggle("open", o);
      root.setAttribute("aria-hidden", !o ? "true" : "false");
      btn.setAttribute("aria-expanded", o ? "true" : "false");
      document.body.classList.toggle("locked", o);
      if (o) {
        setTimeout(function () { closeBtn.focus(); }, 50);
      } else {
        btn.focus({ preventScroll: true });
      }
    }

    btn.addEventListener("click", function () { setOpen(true); });
    closeBtn.addEventListener("click", function () { setOpen(false); });
    if (scrim) scrim.addEventListener("click", function () { setOpen(false); });

    if (panel) {
      panel.querySelectorAll(".p-list a").forEach(function (a) {
        a.addEventListener("click", function () {
          setOpen(false);
        });
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("open")) {
        setOpen(false);
      }
    });
  });
})();

// Tap sound simple
(function () {
  var KEY = "sb_sound";
  function enabled() { try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; } }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("soundToggle");
    if (!b) return;
    function paint() {
      var on = enabled();
      b.textContent = "Tap sound: " + (on ? "On" : "Off");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    }
    b.addEventListener("click", function () {
      try { localStorage.setItem(KEY, enabled() ? "off" : "on"); } catch (e) {}
      paint();
    });
    paint();
  });
})();

// Fix logo.png 404 - use icon.svg as fallback
document.addEventListener("DOMContentLoaded", function () {
  var logo = document.querySelector('img[src="/logo.png"]');
  if (logo) {
    logo.addEventListener("error", function () {
      this.src = "/icon.svg";
    });
  }
});