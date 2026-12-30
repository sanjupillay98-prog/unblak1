import { env } from "cloudflare:workers";
import { headers, cookies } from "next/headers";
import { getChatGPTUser } from "../../chatgpt-auth";

export const orderEnv = env as unknown as {
  DB: D1Database;
  ORDERS_OWNER_EMAIL?: string;
  LOCAL_ADMIN_ENABLED?: string;
  LOCAL_ADMIN_PASSWORD?: string;
};

export function localAdminPassword(host: string | null) {
  const password = orderEnv.LOCAL_ADMIN_PASSWORD;
  if (
    orderEnv.LOCAL_ADMIN_ENABLED !== "true" ||
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host ?? "") ||
    !password ||
    password.length < 16 ||
    password === "YourPasswordHere"
  ) return null;
  return password;
}

export async function sessionSignature(
  password: string,
  expires: string
) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode("unblak-admin:" + expires)
  );
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

export async function orderAccess() {
  if (orderEnv.LOCAL_ADMIN_ENABLED === "true") {
    const password = localAdminPassword(
      (await headers()).get("host")
    );
    if (!password) return "anonymous";

    const token = (await cookies())
      .get("unblak_v82_admin")?.value ?? "";
    if (!/^[a-f0-9]{64}$/.test(token)) return "anonymous";
    try {
      const hash = await sessionSignature(password, token);
      const active = await orderEnv.DB.prepare("SELECT 1 AS active FROM local_admin_sessions WHERE token_hash=? AND expires_at>?").bind(hash, Date.now()).first<{active:number}>();
      return active ? "owner" : "anonymous";
    } catch { return "anonymous"; }
  }

  const user = await getChatGPTUser();
  if (!user) return "anonymous";

  const owner = orderEnv.ORDERS_OWNER_EMAIL
    ?.trim().toLowerCase();

  return owner && user.email.toLowerCase() === owner
    ? "owner" : "forbidden";
}