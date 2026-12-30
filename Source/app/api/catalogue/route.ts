import { getProducts } from "../../catalogue";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await getProducts();

    return Response.json(
      { products },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch {
    return Response.json(

      { message: "Product catalogue unavailable." },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }
}