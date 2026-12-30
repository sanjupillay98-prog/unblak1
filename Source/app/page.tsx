import { publishedContent } from "./site-content-server";
import Home from "./home";
import { getProducts } from "./catalogue";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [products,content] = await Promise.all([getProducts(),publishedContent()]);

  return <Home products={products} content={content} />;
}