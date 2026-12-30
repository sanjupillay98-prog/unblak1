import {expectedOrigin} from "../../origin";
import {readAdminText} from "../bounded-text";
import { getCatalogue } from "../../../catalogue";
import {
  orderAccess,
  orderEnv
} from "../../../admin/orders/access";

export const dynamic = "force-dynamic";

const reply = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });

type InventoryRow = {
  product_id: string;
  size: string;
  stock: number;
  low_stock_threshold: number;
};

export async function GET() {
  if (await orderAccess() !== "owner") {
    return reply({
      message: "Owner access required."
    }, 403);
  }

  try {
    const catalogue = (await getCatalogue()).filter(e=>e.product.id==="can");

    const { results } = await orderEnv.DB.prepare(
      "SELECT * FROM inventory"
    ).all<InventoryRow>();

    const inventory = catalogue.flatMap(entry =>
      entry.product.sizes.map(size => {
        const product = entry.product;

        const saved = results.find(row =>
          row.product_id === product.id &&
          row.size === size
        );

        const stock = saved?.stock ?? 0;
        const threshold = saved?.low_stock_threshold ?? 5;

        return {
          product_id: product.id,
          product_name: product.name,
          category: product.category,
          price: product.price,
          active: entry.active,
          photo: product.photos[0]?.src,
          size,
          stock,
          low_stock_threshold: threshold,
          status: stock === 0
            ? "Out of stock"
            : stock <= threshold
            ? "Low stock"
            : "In stock"
        };
      })
    );

    return reply({ inventory });

  } catch (error) {
    return reply({
      message: "Unable to load inventory."
    }, 500);
  }
}

export async function POST(request: Request) {
  if (await orderAccess() !== "owner") {
    return reply({
      message: "Owner access required."
    }, 403);
  }

  if (
    request.headers.get("origin") !==
      expectedOrigin(request) ||
    request.headers.get("content-type")?.split(";")[0]
      !== "application/json"
  ) {
    return reply({
      message: "Invalid request."
    }, 403);
  }

  try {
    const bounded = await readAdminText(request,4096);
    if(bounded.ok===false)return reply({message:bounded.message},bounded.status);
    const raw=bounded.value;
    

    const data = JSON.parse(raw);

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return reply({
        message: "Invalid request."
      }, 400);
    }

    const catalogue = (await getCatalogue()).filter(e=>e.product.id==="can");

    const product = catalogue.find(
      entry => entry.product.id === data.product_id
    )?.product;

    const size = data.size;
    const stock = data.stock;
    const threshold = data.low_stock_threshold;
    const expectedStock = data.expected_stock;
    const expectedThreshold = data.expected_threshold;

    if (
      !product ||
      !product.sizes.includes(size) ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      stock > 100000 ||
      !Number.isInteger(threshold) ||
      threshold < 0 ||
      threshold > 100000 ||
      !Number.isInteger(expectedStock) ||
      expectedStock < 0 ||
      !Number.isInteger(expectedThreshold) ||
      expectedThreshold < 0
    ) {
      return reply({
        message: "Check product, size and stock values."
      }, 422);
    }

    const result = await orderEnv.DB.prepare(
      `INSERT INTO inventory
       (product_id, size, stock, low_stock_threshold)
       SELECT ?, ?, ?, ?
       WHERE EXISTS (
         SELECT 1 FROM inventory
         WHERE product_id = ? AND size = ?
       )
       OR (? = 0 AND ? = 5)
       ON CONFLICT(product_id, size)
       DO UPDATE SET
         stock = excluded.stock,
         low_stock_threshold = excluded.low_stock_threshold,
         updated_at = CURRENT_TIMESTAMP
       WHERE inventory.stock = ?
       AND inventory.low_stock_threshold = ?`
    ).bind(
      product.id,
      size,
      stock,
      threshold,
      product.id,
      size,
      expectedStock,
      expectedThreshold,
      expectedStock,
      expectedThreshold
    ).run();

    if (!result.meta.changes) {
      return reply({
        message: "Stock has changed. Refresh and try again."
      }, 409);
    }

    return reply({
      message: "Inventory updated successfully."
    });

  } catch (error) {
    const message = String(error);
    if(message.includes("EDITION_LIMIT_EXCEEDED")) return reply({message:"Edition limit exceeded. Maximum 500 pieces across all sizes, including committed orders."},409);
    if(message.includes("MUSEUM_STOCK_NOT_ALLOWED")) return reply({message:"Museum exhibits cannot have commercial stock."},422);

    return reply({
      message: "Unable to update inventory."
    }, 500);
  }
}