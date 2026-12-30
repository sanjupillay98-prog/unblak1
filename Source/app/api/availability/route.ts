import { env } from "cloudflare:workers";
import { getProducts } from "../../catalogue";

export const dynamic = "force-dynamic";

type StockRow = {
  product_id: string;
  size: string;
  stock: number;
};

export async function GET() {
  try {
    const products = await getProducts();

    const { DB } = env as unknown as {
      DB: D1Database
    };

    const { results } = await DB.prepare(
      "SELECT product_id, size, stock FROM inventory"
    ).all<StockRow>();

    const availability = products.flatMap(product =>
      product.sizes.map(size => {
        const row = results.find(
          item =>
            item.product_id === product.id &&
            item.size === size
        );

        const stock = row?.stock ?? 0;

        return {
          product_id: product.id,
          size,
          stock,
          available: stock > 0
        };
      })
    );

    return Response.json(
      { availability },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch {
    return Response.json(
      {
        message: "Stock availability is temporarily unavailable."
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }
}