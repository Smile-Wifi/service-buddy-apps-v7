// /api/generate-image.js
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.MODEL_API_KEY,
  baseURL: "https://api.meta.ai/v1",
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { prompt, service_type, business_name, location } = req.body;

    const finalPrompt = prompt || `
Professional marketing poster for a local ${service_type || "service"} business called "${business_name || "our team"}" in ${location || "the Philippines"}.

Style: clean modern commercial photography, bright natural lighting, high contrast, realistic, 4k quality.
Composition: vertical 4:5 aspect ratio, room for text overlay at the bottom.
Mood: trustworthy, skilled, friendly, professional.
No text, no logos, no watermarks.
`.trim();

    const response = await client.images.generate({
      model: "muse-image-1.0",
      prompt: finalPrompt,
      n: 1,
      size: "1024x1280", // good vertical poster size
    });

    const image = response.data[0];

    // Return base64 or URL depending on what Meta returns
    res.status(200).json({
      success: true,
      image: image.b64_json ? `data:image/webp;base64,${image.b64_json}` : image.url,
      revised_prompt: image.revised_prompt || finalPrompt,
    });
  } catch (err) {
    console.error("Image generation error:", err);
    res.status(500).json({
      success: false,
      error: err.message || "Failed to generate image",
    });
  }
}