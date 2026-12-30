export const SLOT_COUNT = 20;
export const WARLI_CUTOUT = "/img/museum/warli-cypher-cutout.webp";

export type MuseumSlot = {
  productId: string;
  image: string;
  note: string;
  light: number;
  active: boolean;
};

export function defaultMuseumSlots(): MuseumSlot[] {
  const approved = ["socks", "tracksuit-01", "", "tribe", "", "", "guest-list", "deep-cover", "jorts", "blueprint", "double-life", "negative-space", "freeform", "polarity", "fault-line", "wild-form"];
  return Array.from({ length: SLOT_COUNT }, (_, i) => ({
    productId: approved[i] ?? "",
    image: "",
    note: "",
    light: 1,
    active: true,
  }));
}

export function readMuseumSlots(value: unknown, imageAllowed: (image: unknown) => boolean): MuseumSlot[] | null {
  if (!Array.isArray(value) || value.length !== SLOT_COUNT) return null;
  const used = new Set<string>();
  const result: MuseumSlot[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") return null;
    const { productId, image, note, light, active } = raw as Record<string, unknown>;
    if (typeof productId !== "string" || !/^[a-zA-Z0-9_-]{0,80}$/.test(productId) ||
        typeof image !== "string" || (image !== "" && !imageAllowed(image)) ||
        typeof note !== "string" || note.length > 240 || typeof light !== "number" ||
        !Number.isFinite(light) || light < 0.4 || light > 1.6 || typeof active !== "boolean" ||
        (productId !== "" && used.has(productId))) return null;
    if (productId) used.add(productId);
    result.push({ productId, image, note: note.trim(), light, active });
  }
  return result;
}
