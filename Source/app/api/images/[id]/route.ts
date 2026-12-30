import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

type ImageRow = {
  content_type: string;
  image_data: number[] | ArrayBuffer | Uint8Array;
  size_bytes: number;
};

export async function GET(
  request: Request,
  { params }: Props
) {
  try {
    const { id } = await params;

    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
    ) {
      return new Response("Image not found.", {
        status: 404
      });
    }

    const { DB } = env as unknown as {
      DB: D1Database
    };

    const image = await DB.prepare(
      `SELECT content_type, image_data, size_bytes
       FROM product_images
       WHERE id = ?`
    ).bind(id).first<ImageRow>();

    if (!image) {
      return new Response("Image not found.", {
        status: 404
      });
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(image.content_type)) {
      return new Response("Invalid image.", {
        status: 415
      });
    }

    const bytes =
      image.image_data instanceof ArrayBuffer
        ? new Uint8Array(image.image_data)
        : Uint8Array.from(image.image_data);

    if (bytes.byteLength !== image.size_bytes) {
      return new Response("Invalid image data.", {
        status: 500
      });
    }

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": image.content_type,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline"
      }
    });

  } catch (error) {
    console.error("Image loading failed:", error);

    return new Response("Unable to load image.", {
      status: 500,
      headers: {
        "Cache-Control": "no-store"
      }
    });
  }
}