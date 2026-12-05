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

// Wire the buttons
document.addEventListener("DOMContentLoaded", () => {
  $("btnCaption")?.addEventListener("click", generateCaption);
  $("btnPoster")?.addEventListener("click", generatePoster);
  $("btnVideo")?.addEventListener("click", generateVideo);
});