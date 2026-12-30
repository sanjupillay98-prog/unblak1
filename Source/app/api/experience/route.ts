import {expectedOrigin} from "../origin";
import {readJsonObject} from "../request-json";
import { getProducts } from "../../catalogue";
import { env } from "cloudflare:workers";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const accessRecords = new Map([
  ["BLACKOUT001", {
    rank: "Signal Runner",
    mission: "Find the Origin",
    directive: "Look for the words stamped beneath the lid. They mark where the signal began.",
    lore: "The first UNBLAK can was sealed in Pune during a citywide blackout. When the lights came back, a second serial had appeared on the lid.",
  }],
]);

function reply(payload: object, status = 200) {
  return Response.json(payload, { status, headers: { "Cache-Control": "no-store" } });
}

function field(data: Record<string, unknown>, key: string) {
  return typeof data[key] === "string" ? data[key].trim() : "";
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" || request.headers.get("origin") !== expectedOrigin(request)) {
    return reply({ message: "Open the form from the UNBLAK site." }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply({ message: "Submit the form as JSON." }, 415);
  }

  const parsed = await readJsonObject(request,8000);
  if (!parsed.ok) return reply({message:parsed.status===413?"Please shorten your submission.":"Please check your submission and try again."},parsed.status);
  const data=parsed.value;

  const action = field(data, "action");
  if (action === "unlock") {
    const code = field(data, "code").toUpperCase().replace(/[\s-]/g, "");
    const record = accessRecords.get(code);
    return record ? reply({ record }) : reply({ message: "Code unrecognized. Check the letters and numbers and try again." }, 422);
  }

  if (action !== "cart-interest" && action !== "interest" && action !== "subscribe" && action !== "contact") {
    return reply({ message: "Unknown action." }, 400);
  }

  const email = field(data, "email").toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) {
    return reply({ message: "Enter a valid email address." }, 422);
  }

  try {
    const { DB } = env as unknown as { DB: D1Database };
    if (action === "cart-interest") {
      const products=await getProducts();
      if (!Array.isArray(data.items) || !data.items.length || data.items.length > 64) {
        return reply({ message: "Add a piece to your cart before joining the launch list." }, 422);
      }
      const selections = new Map<string, Set<string>>();
      for (const line of data.items) {
        const product = products.find(item => item.id === line?.id);
        if (!product || !product.sizes.includes(line.size)) {
          return reply({ message: "Check the pieces and sizes in your cart." }, 422);
        }
        const sizes = selections.get(product.id) ?? new Set<string>();
        sizes.add(line.size);
        selections.set(product.id, sizes);
      }
      const save = DB.prepare(
        "INSERT INTO product_interest (product_id, email, preferred_size) VALUES (?, ?, ?) " +
        "ON CONFLICT(product_id, email) DO UPDATE SET preferred_size = excluded.preferred_size"
      );
      await DB.batch(Array.from(selections, ([id, sizes]) => save.bind(id, email, [...sizes].join(", "))));
      return reply({message: "You’re on the launch list for the pieces and sizes in your cart."});
    }
    if (action === "interest") {
      const products=await getProducts();
      const product = products.find(item => item.id === field(data, "product"));
      const size = field(data, "size");
      if (!product || (size && !product.sizes.includes(size))) {
        return reply({ message: "Choose a valid product and size preference." }, 422);
      }
      await DB.prepare(
        "INSERT INTO product_interest (product_id, email, preferred_size) VALUES (?, ?, ?) ON CONFLICT(product_id, email) DO UPDATE SET preferred_size = excluded.preferred_size"
      ).bind(product.id, email, size).run();
      return reply({ message: `You're on the launch list for ${product.name}.` });
    }
    if (action === "subscribe") {
      const result = await DB.prepare("INSERT OR IGNORE INTO subscribers (email) VALUES (?)")
        .bind(email).run();
      return reply({ message: result.meta.changes ? "You’re on the drop list." : "You’re already on the drop list." });
    }

    const name = field(data, "name");
    const message = field(data, "message");
    if (!name || name.length > 80 || message.length < 10 || message.length > 1_200) {
      return reply({ message: "Enter your name and a message of 10–1,200 characters." }, 422);
    }
    await DB.prepare("INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)")
      .bind(name, email, message).run();
    return reply({ message: "Your message has been saved." });
  } catch (error) {
    console.error("UNBLAK form storage failed");
    return reply({ message: "We couldn’t save that right now. Please try again." }, 503);
  }
}
