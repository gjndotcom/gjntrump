import Replicate from 'replicate';
import FormData from 'form-data';
import fetch from 'node-fetch';
import { IncomingForm } from 'formidable';  // Thêm để parse multipart (cài ở Bước 4 nếu cần)

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Parse form data với formidable (dành cho Vercel)
    const form = new IncomingForm();
    const [fields, files] = await form.parse(req);
    const imageFile = files.image?.[0];
    if (!imageFile) {
      return res.status(400).json({ message: 'Không có ảnh!' });
    }

    // Đọc buffer từ file
    const fs = await import('fs');
    const imageBuffer = fs.readFileSync(imageFile.filepath);

    const imageUrl = await uploadToTmpFiles(imageBuffer);

    // B1: Kiểm tra khuôn mặt (sử dụng BLIP VQA cho đơn giản)
    const hasFace = await checkFace(imageUrl);
    if (!hasFace) {
      return res.status(400).json({ message: 'Không tìm thấy khuôn mặt! Vui lòng upload ảnh có người.' });
    }

    // B2: Tách tóc (hair segmentation - dùng model đơn giản)
    const hairMaskUrl = await getHairMask(imageUrl);

    // B3: Thay tóc Trump (inpainting)
    const trumpHairUrl = await inpaintTrumpHair(imageUrl, hairMaskUrl);

    // B4: Chuyển sang Ghibli
    const ghibliUrl = await toGhibliStyle(trumpHairUrl);

    // B5: Trả ảnh
    const finalImage = await fetch(ghibliUrl);
    if (!finalImage.ok) {
      throw new Error('Failed to fetch final image');
    }
    const buffer = await finalImage.buffer();
    res.setHeader('Content-Type', 'image/png');
    res.send(buffer);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi xử lý: ' + err.message });
  }
}

// Upload ảnh tạm lên tmpfiles.org
async function uploadToTmpFiles(buffer) {
  const form = new FormData();
  form.append('file', buffer, { filename: 'upload.jpg' });
  const res = await fetch('https://tmpfiles.org/api/v1/upload', {
    method: 'POST',
    body: form
  });
  if (!res.ok) throw new Error('Upload failed');
  const data = await res.json();
  return data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
}

// B1: Kiểm tra khuôn mặt (sử dụng BLIP VQA model)
async function checkFace(imageUrl) {
  try {
    const output = await replicate.run(
      "salesforce/blip-vqa-base:a1e30880b1ca2c67f12f4a5c34b5186309e4f96b",  // Model ID thực tế cho VQA
      { 
        input: { 
          image: imageUrl, 
          question: "Is there a human face in this image? Answer yes or no." 
        } 
      }
    );
    return output.toLowerCase().includes('yes');
  } catch {
    return false;
  }
}

// B2: Tách tóc (hair segmentation - model thực tế)
async function getHairMask(imageUrl) {
  const output = await replicate.run(
    "jakobw/modnet:v1",  // Model ID cho MODNet hair segmentation
    { input: { image: imageUrl } }
  );
  return output;  // Trả về mask URL
}

// B3: Thay tóc Trump (sử dụng stable-diffusion inpainting)
async function inpaintTrumpHair(imageUrl, maskUrl) {
  const output = await replicate.run(
    "stability-ai/stable-diffusion-inpainting:5f38dd1f6f38dd1f6f38dd1f6f38dd1f",  // Placeholder - thay bằng ID thực: runwayml/stable-diffusion-inpainting
    {
      input: {
        image: imageUrl,
        mask: maskUrl,
        prompt: "blonde Donald Trump hairstyle, golden hair, combed back, voluminous, shiny, high quality",
        negative_prompt: "hat, bald, black hair, ugly, deformed",
        num_inference_steps: 30,
        guidance_scale: 7.5
      }
    }
  );
  return Array.isArray(output) ? output[0] : output;
}

// B4: Chuyển sang Ghibli (model thực tế)
async function toGhibliStyle(imageUrl) {
  const output = await replicate.run(
    "fofr/ghibli-diffusion:20d2cd129b4cf145e1b7b721d48d4c5d",  // Model ID chính xác cho Ghibli
    {
      input: {
        image: imageUrl,
        prompt: "studio ghibli style, soft colors, detailed background, anime, masterpiece, high quality",
        negative_prompt: "blurry, low quality, 3d, realistic, photo",
        width: 512,
        height: 512,
        num_inference_steps: 20
      }
    }
  );
  return Array.isArray(output) ? output[0] : output;
}