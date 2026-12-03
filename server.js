import express from "express";
import multer from "multer";
import OpenAI from "openai";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }
});

const port = process.env.PORT || 3000;
const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.error("Missing OPENAI_API_KEY environment variable.");
  process.exit(1);
}

const client = new OpenAI({ apiKey });

const MASTER_PROMPT = `
Edit the uploaded portrait into a premium luxury cinematic golden portrait.
Preserve the exact identity of the person: facial structure, eyes, nose, mouth,
age, skin tone, hairstyle and distinctive features. Do not beautify by changing
the person's identity. Keep the original clothing and pose unless the user
explicitly asks otherwise. Use a warm amber and golden-brown softly blurred
background, dramatic soft golden side lighting, elegant deep shadows, subtle
vignette, natural realistic skin texture, crisp professional portrait detail,
high-end DSLR photography, balanced highlights and shadows. Photorealistic.
Do not add text, logos, extra people, sunglasses, or accessories that are not
present in the original image.
`;

app.get("/health", (_req, res) => res.json({ ok: true, service: "AI Portrait Studio" }));

app.post("/edit", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "photo is required" });

    // Use the precision-oriented current GPT Image model. The API key stays on this server.
    const imageFile = new File([req.file.buffer], req.file.originalname || "portrait.jpg", {
      type: req.file.mimetype || "image/jpeg"
    });

    const response = await client.images.edit({
      model: "gpt-image-2.6-sunburst",
      image: imageFile,
      prompt: MASTER_PROMPT,
      quality: "high",
      output_format: "png",
      size: "1024x1536"
    });

    const encoded = response.data?.[0]?.b64_json;
    if (!encoded) throw new Error("Image API returned no image data");

    res.json({ image_base64: encoded, mime_type: "image/png" });
  } catch (error) {
    console.error("Image edit failed:", error);
    res.status(500).json({ error: "AI image editing failed", detail: error.message });
  }
});

app.listen(port, () => console.log(`AI Portrait Studio backend listening on ${port}`));
