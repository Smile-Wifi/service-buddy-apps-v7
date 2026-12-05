/* ========== AI Marketing Tools ========== */

async function generateCaption() {
  const service = $("aiService")?.value || "general service";
  const name = $("aiBusiness")?.value || "My Business";
  const loc = $("aiLocation")?.value || "Philippines";

  const btn = $("btnCaption");
  btn.disabled = true;
  btn.textContent = "Generating...";

  try {
    // You can also call a dedicated /api/generate-caption if you want
    // For now we keep it simple and use a good prompt locally or via Meta
    const prompt = `You are an expert social media marketer...`; // use the prompt from above

    // Example: call your own route or Meta for text
    const res = await fetch("/api/generate-caption", { // create this route too if needed
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service_type: service, business_name: name, location: loc }),
    });

    const data = await res.json();
    if (data.success) {
      $("aiCaptionShort").value = data.short;
      $("aiCaptionLong").value = data.long;
      $("aiHashtags").value = data.hashtags.join(" ");
    } else {
      alert(data.error || "Failed to generate caption");
    }
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Generate Caption & Hashtags";
  }
}

async function generatePoster() {
  const service = $("aiService")?.value || "service";
  const name = $("aiBusiness")?.value || "My Business";
  const loc = $("aiLocation")?.value || "Philippines";

  const btn = $("btnPoster");
  btn.disabled = true;
  btn.textContent = "Creating poster...";

  try {
    const res = await fetch("/api/generate-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_type: service,
        business_name: name,
        location: loc,
      }),
    });

    const data = await res.json();
    if (data.success) {
      $("aiPosterPreview").src = data.image;
      $("aiPosterPreview").classList.remove("hide");
      $("aiPosterDownload").href = data.image;
      $("aiPosterDownload").classList.remove("hide");
    } else {
      alert(data.error || "Failed to generate poster");
    }
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Poster";
  }
}

async function generateVideo() {
  const service = $("aiService")?.value || "service";

  const btn = $("btnVideo");
  btn.disabled = true;
  btn.textContent = "Generating video (this can take 20-60s)...";

  try {
    const res = await fetch("/api/generate-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service_type: service }),
    });

    const data = await res.json();
    if (data.success) {
      $("aiVideoPreview").src = data.video;
      $("aiVideoPreview").classList.remove("hide");
      $("aiVideoDownload").href = data.video;
      $("aiVideoDownload").classList.remove("hide");
    } else {
      alert(data.error || "Failed to generate video");
    }
  } catch (e) {
    alert("Error: " + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Create Video";
  }
}

/* ========== Theme Panel (floating button) ========== */
(function () {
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

    // Wire the buttons - safe even if functions are defined later / elsewhere
    const btnCaption = $("btnCaption");
    if (btnCaption) btnCaption.addEventListener("click", () => { if (typeof generateCaption === "function") generateCaption(); });

    const btnPoster = $("btnPoster");
    if (btnPoster) btnPoster.addEventListener("click", () => { if (typeof generatePoster === "function") generatePoster(); });

    const btnVideo = $("btnVideo");
    if (btnVideo) btnVideo.addEventListener("click", () => { if (typeof generateVideo === "function") generateVideo(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();