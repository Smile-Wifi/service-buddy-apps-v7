/* ========== Helpers ========== */
const $ = (id) => document.getElementById(id);

/* ========== AI Marketing Tools ========== */

async function generateCaption() {
  const select = $("mks");
  const service = select?.options[select.selectedIndex]?.text || "general service";

  const btn = $("mkg");
  if (!btn) return;

  btn.disabled = true;
  btn.textContent = "Generating...";

  try {
    const res = await fetch("/api/generate-caption", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_type: service,
        business_name: "My Business",
        location: "Philippines"
      }),
    });

    const data = await res.json();

    if (data.success) {
      const ta = $("mkc");
      if (ta) {
        ta.hidden = false;
        ta.value = `${data.short}\n\n${data.long}\n\n${(data.hashtags || []).join(" ")}`;
      }
      const copyBtn = $("mkcp");
      if (copyBtn) copyBtn.hidden = false;
    } else {
      alert(data.error || "Failed to generate caption");
    }
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Generate caption & hashtags";
  }
}

async function generatePoster() {
  const select = $("mks");
  const service = select?.options[select.selectedIndex]?.text || "service";

  const btn = $("mkpb");
  if (!btn) return;

  btn.disabled = true;
  btn.textContent = "Creating poster...";

  try {
    const res = await fetch("/api/generate-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_type: service,
        business_name: "My Business",
        location: "Philippines"
      }),
    });

    const data = await res.json();

    if (data.success) {
      const box = $("mkp");
      if (box) {
        box.hidden = false;
        box.innerHTML = `
          <img src="${data.image}" alt="Generated poster" style="width:100%;border-radius:12px;display:block">
          <a href="${data.image}" download="poster.webp" class="cta" style="margin-top:10px;display:inline-block">Download Poster</a>
        `;
      }
    } else {
      alert(data.error || "Failed to generate poster");
    }
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Create poster";
  }
}

async function generateVideo() {
  const select = $("mks");
  const service = select?.options[select.selectedIndex]?.text || "service";

  const btn = $("mkvb");
  if (!btn) return;

  btn.disabled = true;
  btn.textContent = "Generating video (20–60s)...";

  try {
    const res = await fetch("/api/generate-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service_type: service }),
    });

    const data = await res.json();

    if (data.success) {
      const box = $("mkp");
      if (box) {
        box.hidden = false;
        box.innerHTML = `
          <video src="${data.video}" controls style="width:100%;border-radius:12px;display:block"></video>
          <a href="${data.video}" download="promo.mp4" class="cta" style="margin-top:10px;display:inline-block">Download Video</a>
        `;
      }
    } else {
      alert(data.error || "Failed to generate video");
    }
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Create video";
  }
}

/* ========== Theme Panel (floating button) ========== */
(function () {
  function init() {
    const btn = document.querySelector(".sb-hamburger");
    const overlay = document.querySelector(".sb-overlay");
    const panel = document.querySelector(".sb-panel");
    const closeBtn = panel?.querySelector(".close");

    if (!btn || !overlay || !panel) return;

    function openPanel() {
      panel.classList.add("open");
      overlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closePanel() {
      panel.classList.remove("open");
      overlay.classList.remove("open");
      document.body.style.overflow = "";
    }

    btn.addEventListener("click", openPanel);
    overlay.addEventListener("click", closePanel);
    closeBtn?.addEventListener("click", closePanel);

    // Theme switching
    const themeBtns = panel.querySelectorAll(".theme-opt");
    const currentLabel = document.getElementById("currentThemeLabel");

    function applyTheme(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      try { localStorage.setItem("sb_theme", theme); } catch (e) {}
      if (currentLabel) currentLabel.textContent = theme;

      themeBtns.forEach((b) => {
        const isActive = b.dataset.theme === theme;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });
    }

    // Init current theme
    let saved = "teal";
    try { saved = localStorage.getItem("sb_theme") || "teal"; } catch (e) {}
    applyTheme(saved);

    themeBtns.forEach((b) => {
      b.addEventListener("click", () => applyTheme(b.dataset.theme));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* ========== Wire AI buttons ========== */
document.addEventListener("DOMContentLoaded", () => {
  $("mkg")?.addEventListener("click", generateCaption);
  $("mkpb")?.addEventListener("click", generatePoster);
  $("mkvb")?.addEventListener("click", generateVideo);

  // Copy caption button
  $("mkcp")?.addEventListener("click", () => {
    const ta = $("mkc");
    if (ta) {
      ta.select();
      navigator.clipboard.writeText(ta.value).then(() => {
        // optional toast
        alert("Caption copied!");
      });
    }
  });
});