// /api/generate-video.js
import { InferenceClient } from "@huggingface/inference";

const client = new InferenceClient(process.env.HUGGINGFACE_API_KEY);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { prompt, service_type } = req.body;

    const finalPrompt = prompt || `
Cinematic 6-second promotional video for a local ${service_type || "service"} professional.
A skilled worker confidently doing their job in a clean modern setting.
Smooth camera movement, natural lighting, realistic, high quality, warm and trustworthy atmosphere.
No text overlays.
`.trim();

    // Using a strong, relatively fast model available via providers
    const video = await client.textToVideo({
      model: "Wan-AI/Wan2.2-TI2V-5B", // good balance of quality/speed
      inputs: finalPrompt,
      provider: "fal-ai", // or "auto"
    });

    // video is usually a Blob or URL depending on the provider
    // For simplicity we return a base64 or URL
    let videoUrl;
    if (video instanceof Blob) {
      const buffer = Buffer.from(await video.arrayBuffer());
      videoUrl = `data:video/mp4;base64,${buffer.toString("base64")}`;
    } else {
      videoUrl = video;
    }

    res.status(200).json({
      success: true,
      video: videoUrl,
    });
  } catch (err) {
    console.error("Video generation error:", err);
    res.status(500).json({
      success: false,
      error: err.message || "Failed to generate video",
    });
  }
}