import {expectedOrigin} from "../../origin";
import {
  orderAccess,
  orderEnv
} from "../../../admin/orders/access";

export const dynamic = "force-dynamic";

const MAX_SIZE = 1048576;

const reply = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });

function detectImage(bytes: Uint8Array) {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 137 &&
    bytes[1] === 80 &&
    bytes[2] === 78 &&
    bytes[3] === 71 &&
    bytes[4] === 13 &&
    bytes[5] === 10 &&
    bytes[6] === 26 &&
    bytes[7] === 10
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 82 &&
    bytes[1] === 73 &&
    bytes[2] === 70 &&
    bytes[3] === 70 &&
    bytes[8] === 87 &&
    bytes[9] === 69 &&
    bytes[10] === 66 &&
    bytes[11] === 80
  ) {
    return "image/webp";
  }

  return null;
}

export async function POST(request: Request) {
  if (await orderAccess() !== "owner") {
    return reply({
      message: "Owner access required."
    }, 403);
  }

  if (
    request.headers.get("origin") !==
    expectedOrigin(request)
  ) {
    return reply({
      message: "Invalid request."
    }, 403);
  }

  const contentType =
    request.headers.get("content-type") ?? "";

  if (!contentType.startsWith("multipart/form-data;")) {
    return reply({
      message: "Invalid upload format."
    }, 400);
  }

  const contentLength = Number(
    request.headers.get("content-length")
  );

  if (contentLength > MAX_SIZE + 65536) {
    return reply({
      message: "Image must be smaller than 1 MB."
    }, 413);
  }

  try {
    const reader = request.body?.getReader();

    if (!reader) {
      return reply({
        message: "No upload received."
      }, 400);
    }

    const chunks: Uint8Array[] = [];
    let length = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      length += value.byteLength;

      if (length > MAX_SIZE + 65536) {
        await reader.cancel();

        return reply({
          message: "Image must be smaller than 1 MB."
        }, 413);
      }

      chunks.push(value);
    }

    const body = new Uint8Array(length);
    let offset = 0;

    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const form = await new Response(body, {
      headers: {
        "Content-Type": contentType
      }
    }).formData();

    const file = form.get("image");

    if (!(file instanceof File)) {
      return reply({
        message: "Please select an image."
      }, 422);
    }

    if (file.size === 0 || file.size > MAX_SIZE) {
      return reply({
        message: "Image must be between 1 byte and 1 MB."
      }, 413);
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    const detectedType = detectImage(bytes);

    if (!detectedType) {
      return reply({
        message: "Only JPG, PNG and WebP images are supported."
      }, 415);
    }

    const id = crypto.randomUUID();

    const filename = file.name
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 150) || "product-image";

    await orderEnv.DB.prepare(
      `INSERT INTO product_images
       (id, filename, content_type,
        image_data, size_bytes)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(
      id,
      filename,
      detectedType,
      buffer,
      buffer.byteLength
    ).run();

    return reply({
      message: "Image uploaded successfully.",
      id,
      url: "/api/images/" + id,
      filename,
      content_type: detectedType,
      size_bytes: buffer.byteLength
    }, 201);

  } catch (error) {
    console.error("Image upload failed:", error);

    return reply({
      message: "Unable to upload image. Please try again."
    }, 500);
  }
}