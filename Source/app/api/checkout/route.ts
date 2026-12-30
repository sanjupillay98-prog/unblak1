import {expectedOrigin} from "../origin";
import { readJsonObject } from "../request-json";
import { env } from "cloudflare:workers";
import { maxQuantity } from "../../drop";
import { getProducts } from "../../catalogue";
import {
  customerAccount,
  customerToken
} from "../../customer-session";

export const dynamic = "force-dynamic";

type Phase6Restrictions = {
  section?: string;
  purchasable?: boolean;
  previewOnly?: boolean;
  editionLimit?: number | null;
};

const reply = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" }
  });

export async function POST(request: Request) {
  const host = request.headers.get("host") ?? "";

  if (
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) ||
    !["localhost", "127.0.0.1"].includes(
      new URL(request.url).hostname
    )
  ) {
    return reply({
      message: "Local checkout only."
    }, 403);
  }

  if (
    request.headers.get("origin") !==
      expectedOrigin(request) ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    request.headers.get("content-type")?.split(";")[0] !==
      "application/json"
  ) {
    return reply({ message: "Invalid request." }, 403);
  }

  try {
    const parsed = await readJsonObject(request, 16000);

    if (!parsed.ok) {
      return reply({
        message: parsed.message
      }, parsed.status);
    }

    const data = parsed.value;

    const field = (key: string) =>
      typeof data[key] === "string"
        ? data[key].trim()
        : "";

    const name = field("name");
    const email = field("email").toLowerCase();
    const phone = field("phone");
    const address = field("address");
    const city = field("city");
    const state = field("state");
    const pincode = field("pincode");

    if (
      [name,email,address,city,state].some(v=>/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v)) ||
      !name || name.length > 100 ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^[6-9]\d{9}$/.test(phone) ||
      address.length < 10 ||
      address.length > 500 ||
      !city || city.length > 100 ||
      !state || state.length > 100 ||
      !/^[1-9]\d{5}$/.test(pincode)
    ) {
      return reply({
        message: "Please check your delivery details."
      }, 422);
    }

    if (
      !Array.isArray(data.items) ||
      data.items.length === 0 ||
      data.items.length > 64
    ) {
      return reply({
        message: "Check your cart."
      }, 422);
    }

    const products = await getProducts();

    let total = 0;

    const items: {
      id: string;
      name: string;
      size: string;
      quantity: number;
      price: number;
    }[] = [];

    const seen = new Set<string>();

    const { DB } = env as unknown as {
      DB: D1Database
    };

    const account = await customerAccount(request);

    if (customerToken(request) && !account) {
      return reply({
        message: "Your account session expired. Sign in again or sign out to continue as a guest."
      }, 401);
    }

    const requestId = field("requestId");

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)
    ) {
      return reply({
        message: "Please refresh checkout before placing an order."
      }, 422);
    }

    const fingerprintBytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        JSON.stringify([
          name,
          email,
          phone,
          address,
          city,
          state,
          pincode,
          data.expectedTotal,
          data.items.map((
            line: {
              id?: unknown;
              size?: unknown;
              quantity?: unknown;
              expectedPrice?: unknown;
            } | null
          ) => [
            line?.id,
            line?.size,
            line?.quantity,
            line?.expectedPrice
          ]),
          ...(account ? [account.id] : [])
        ])
      )
    );

    const fingerprint = Array.from(
      new Uint8Array(fingerprintBytes),
      b => b.toString(16).padStart(2, "0")
    ).join("");

    const existing = async () =>
      DB.prepare(
        "SELECT fingerprint,order_id,total FROM checkout_requests WHERE request_id=?"
      )
      .bind(requestId)
      .first<{
        fingerprint: string;
        order_id: string;
        total: number;
      }>();

    const replay = (row: {
      fingerprint: string;
      order_id: string;
      total: number;
    }) =>
      row.fingerprint === fingerprint
        ? reply({
            message: "Order recorded.",
            orderId: row.order_id,
            total: row.total
          }, 200)
        : reply({
            message: "This order request was already used. Review your bag."
          }, 409);

    const previous = await existing();

    if (previous) {
      return replay(previous);
    }

    for (const line of data.items) {
      const product = products.find(
        p => p.id === line?.id
      );

      if (
        !product ||
        !product.sizes.includes(line.size) ||
        !Number.isInteger(line.quantity) ||
        line.quantity < 1 ||
        line.quantity > maxQuantity
      ) {
        return reply({
          message: "Product unavailable or invalid size or quantity. Please refresh your cart."
        }, 422);
      }

      // UNBLAK V8.2 PHASE 6 PURCHASE PROTECTION

      const restrictions =
        product as typeof product & Phase6Restrictions;

      if (restrictions.section === "museum") {
        return reply({
          message: `${product.name} is a museum collectible and is not available for purchase.`
        }, 403);
      }

      if (
        restrictions.previewOnly === true ||
        restrictions.purchasable === false
      ) {
        return reply({
          message: `${product.name} is currently available for preview only.`
        }, 403);
      }

      // EXISTING PRICE VALIDATION

      if (
        !Number.isSafeInteger(product.price) ||
        product.price <= 0
      ) {
        return reply({
          message: "Product pricing unavailable."
        }, 409);
      }

      if (line.expectedPrice !== product.price) {
        return reply({
          message: "A product price changed. Return to your bag and review the updated price."
        }, 409);
      }

      const key = JSON.stringify([
        product.id,
        line.size
      ]);

      if (seen.has(key)) {
        return reply({
          message: "Duplicate cart item."
        }, 422);
      }

      seen.add(key);

      const inventory = await DB.prepare(
        `SELECT stock FROM inventory
         WHERE product_id = ? AND size = ?`
      ).bind(
        product.id,
        line.size
      ).first<{ stock: number }>();

      const available = inventory?.stock ?? 0;

      if (!Number.isSafeInteger(available) || available < line.quantity) {
        return reply({
          message: `${product.name}, size ${line.size}: only ${available} units available.`
        }, 409);
      }

      total += product.price * line.quantity;

      items.push({
        id: product.id,
        name: product.name,
        size: line.size,
        quantity: line.quantity,
        price: product.price
      });
    }

    if (!Number.isSafeInteger(total) || total <= 0) {
      return reply({
        message: "Invalid order total."
      }, 422);
    }

    if (data.expectedTotal !== total) {
      return reply({
        message: "Your total has changed. Review your bag."
      }, 409);
    }

    const orderId = "UNBLAK-" + crypto.randomUUID();

    const statements = [
      DB.prepare(
        `INSERT INTO customer_orders
        (id, customer_name, email, phone, address,
         city, state, pincode, country, total,
         payment_status, status, inventory_reserved)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'India',
                ?, 'Unpaid', 'New', 1)`
      ).bind(
        orderId,
        name,
        email,
        phone,
        address,
        city,
        state,
        pincode,
        total
      ),

      DB.prepare(
        "INSERT INTO checkout_requests(request_id,fingerprint,order_id,total) VALUES(?,?,?,?)"
      ).bind(
        requestId,
        fingerprint,
        orderId,
        total
      ),

      ...(account ? [
        DB.prepare(
          "INSERT INTO customer_order_accounts(order_id,account_id) VALUES(?,?)"
        ).bind(orderId, account.id)
      ] : []),

      ...items.map(item =>
        DB.prepare(
          `INSERT INTO customer_order_items
          (order_id, product_id, product_name,
           size, quantity, unit_price)
          VALUES (?, ?, ?, ?, ?, ?)`
        ).bind(
          orderId,
          item.id,
          item.name,
          item.size,
          item.quantity,
          item.price
        )
      )
    ];

    try {
      await DB.batch(statements);
    } catch (error) {
      const prior = await existing();

      if (prior) {
        return replay(prior);
      }

      throw error;
    }

    return reply({
      message: "Order placed successfully.",
      orderId,
      total
    }, 201);

  } catch (error) {
    if (
      String(error).includes("PRICE_OR_PRODUCT_CHANGED")
    ) {
      return reply({
        message: "The collection has changed. Review your bag."
      }, 409);
    }

    if (
      String(error).includes("INSUFFICIENT_STOCK")
    ) {
      return reply({
        message: "Stock availability has changed. Please check your cart."
      }, 409);
    }

    return reply({
      message: "Unable to process your order. Please try again."
    }, 500);
  }
}