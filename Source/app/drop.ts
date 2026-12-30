export const dropDate = new Date("2027-01-27T00:00:00+05:30");

export const categories = ["All", "Tees", "Shirts", "Jorts", "Trousers", "Tracksuits", "Socks", "Accessories", "Collectibles"] as const;
export type Category = (typeof categories)[number];

type ProductPhoto = { src: string; label: string; alt: string; caption: string };

export type Product = {
  section?: "homepage" | "catalogue" | "museum";
  editionLimit?: number | null;
  purchasable?: boolean;
  previewOnly?: boolean;
  id: string;
  name: string;
  category: Exclude<Category, "All">;
  price: number;
  priceDetail: string;
  subtitle: string;
  description: string;
  photos: [ProductPhoto, ...ProductPhoto[]];
  details: { label: string; text: string }[];
  sizes: string[];
};

export const products: Product[] = [
  {
    "id": "can",
    "name": "UNBLAK VOID",
    "category": "Collectibles",
    "price": 4500,
    "priceDetail": "Private preview",
    "subtitle": "UNBLAK MADE ON EARTH",
    "description": "One premium plain black T-shirt, rolled inside a matte-black tin. Choose your size and lift the lid.",
    "photos": [
      {
        "src": "/img/phase6/can/new-wordmark-front.webp",
        "label": "Front",
        "alt": "UNBLAK VOID matte-black T-shirt tin with a lift-off lid",
        "caption": "UNBLAK VOID"
      },
      {
        "src": "/img/phase6/can/void-inside.webp",
        "label": "Inside",
        "alt": "Open VOID tin with one rolled plain black T-shirt",
        "caption": "One plain black T-shirt"
      },
      {
        "src": "/img/phase6/can/void-back.webp",
        "label": "Back",
        "alt": "Back of the VOID tin with a plain T-shirt illustration",
        "caption": "Back of the tin"
      }
    ],
    "details": [],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "section": "homepage",
    "editionLimit": null,
    "purchasable": false,
    "previewOnly": true
  }
];

export type CartLine = { id: string; size: string; quantity: number };
export const maxQuantity = 9;
export const money = (amount: number) => "₹" + amount.toLocaleString("en-IN");

export function cartTotals(cart: CartLine[], catalogue: Product[] = products) {
  return cart.reduce((total, item) => {
    const product = catalogue.find(p => p.id === item.id);
    if (!product) return total;
    return { count: total.count + item.quantity, amount: total.amount + product.price * item.quantity };
  }, { count: 0, amount: 0 });
}

export function readCart(catalogue: Product[] = products): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem("unblak-cart") || "[]");
    if (!Array.isArray(saved)) return [];
    const lines = new Map<string, CartLine>();
    for (const item of saved) {
      if (!item || typeof item.id !== "string" || typeof item.size !== "string" ||
          !catalogue.some(p => p.id === item.id && p.sizes.includes(item.size)) ||
          !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxQuantity) continue;
      const key = JSON.stringify([item.id,item.size]);
      const prior = lines.get(key);
      lines.set(key,{id:item.id,size:item.size,quantity:Math.min(maxQuantity,(prior?.quantity??0)+item.quantity)});
    }
    return [...lines.values()];
  } catch {
    return [];
  }
}

export function timeRemaining(now: number) {
  const seconds = Math.max(0, Math.ceil((dropDate.getTime() - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}