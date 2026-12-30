import { env } from "cloudflare:workers";
import type { Product } from "./drop";

type CatalogueRow = {
  id: string;
  product_json: string;
  active: number;
  sort_order: number;
  revision: number;
};

export type CatalogueEntry = {
  product: Product;
  active: boolean;
  sort_order: number;
  revision: number;
};

export async function getCatalogue(
  includeInactive = false
): Promise<CatalogueEntry[]> {
  const { DB } = env as unknown as {
    DB: D1Database
  };

  const query = includeInactive
    ? `SELECT * FROM product_catalogue
       ORDER BY sort_order ASC, id ASC`
    : `SELECT * FROM product_catalogue
       WHERE active = 1
       ORDER BY sort_order ASC, id ASC`;

  const { results } = await DB.prepare(
    query
  ).all<CatalogueRow>();

  const allowed = new Set(["can", "guest-list", "deep-cover", "jorts", "socks", "tribe", "tracksuit-01", "blueprint", "double-life", "fault-line", "freeform", "negative-space", "polarity", "wild-form", "signature-tee", "tee", "orbit"]);
  return results.filter(row=>allowed.has(row.id)||row.id.startsWith("ub-")).map(row => {
    const product = JSON.parse(
      row.product_json
    ) as Product;

    if (!product || product.id !== row.id) {
      throw new Error("Invalid catalogue record.");
    }

    return {
      product,
      active: row.active === 1,
      sort_order: row.sort_order,
      revision: row.revision
    };
  });
}

export async function getProducts(): Promise<Product[]> {
  const catalogue = await getCatalogue();

  return catalogue.map(entry => entry.product);
}

export async function getProduct(id: string) {
  const products = await getProducts();

  return products.find(product => product.id === id);
}