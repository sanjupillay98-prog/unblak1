import {expectedOrigin} from "../../origin";
import {readAdminText} from "../bounded-text";
import { getProducts } from "../../../catalogue";
import { orderAccess, orderEnv } from "../../../admin/orders/access";

const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET() {
  if (await orderAccess() !== "owner") return reply({ message: "Owner access required." }, 403);
  const { results } = await orderEnv.DB.prepare(
    "SELECT * FROM test_orders ORDER BY created_at DESC, id DESC LIMIT 100"
  ).all();
  const interest = await orderEnv.DB.prepare(
    "SELECT product_id, preferred_size, COUNT(*) AS count FROM product_interest GROUP BY product_id, preferred_size ORDER BY product_id, preferred_size"
  ).all();
  const products = (await getProducts()).map(({id,name,sizes,price}) => ({id,name,sizes,price}));
  return reply({ products, orders: results, interest: interest.results });
}

export async function POST(request: Request) {
  if (await orderAccess() !== "owner") return reply({ message: "Owner access required." }, 403);
  if (request.headers.get("origin") !== expectedOrigin(request) ||
      request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply({ message: "Invalid request." }, 400);
  }

  let body: Record<string, unknown>;
  try {
    const bounded = await readAdminText(request,2048);
    if(bounded.ok===false)return reply({message:bounded.message},bounded.status);
    const raw=bounded.value;
    
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return reply({ message: "Invalid request." }, 400);
  }

  const id = body.id;
  if (typeof id !== "string" || !/^TEST-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) {
    return reply({ message: "Invalid order number." }, 422);
  }

  if (body.action === "create") {
    const product = (await getProducts()).find(item => item.id === body.product);
    const { size, quantity } = body;
    if (!product || typeof size !== "string" || !product.sizes.includes(size) ||
        typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 9) {
      return reply({ message: "Check the product, size, and quantity." }, 422);
    }
    await orderEnv.DB.prepare(
      "INSERT INTO test_orders (id, product, size, quantity, total) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING"
    ).bind(id, product.name, size, quantity, product.price * quantity).run();
    const saved = await orderEnv.DB.prepare(
      "SELECT product, size, quantity FROM test_orders WHERE id = ?"
    ).bind(id).first<{ product: string; size: string; quantity: number }>();
    if (!saved || saved.product !== product.name || saved.size !== size || saved.quantity !== quantity) {
      return reply({ message: "That order number belongs to a different test order." }, 409);
    }
    return reply({ id });
  }

  if (body.action === "advance") {
    const tracking = typeof body.tracking === "string" ? body.tracking.trim() : "";
    if (body.status !== "Packed" && body.status !== "Shipped") return reply({ message: "Invalid status." }, 422);
    if (body.status === "Shipped" && (!tracking || tracking.length > 80)) {
      return reply({ message: "Enter a tracking number." }, 422);
    }
    const previous = body.status === "Packed" ? "New" : "Packed";
    const result = await orderEnv.DB.prepare(
      "UPDATE test_orders SET status = ?, tracking = ? WHERE id = ? AND status = ?"
    ).bind(body.status, body.status === "Shipped" ? tracking : null, id, previous).run();
    return result.meta.changes ? reply({ id }) : reply({ message: "Refresh the order and try again." }, 409);
  }
  return reply({ message: "Unknown action." }, 400);
}
