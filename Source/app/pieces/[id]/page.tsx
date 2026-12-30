import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct, getProducts } from "../../catalogue";
import { Piece } from "../piece";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata(
  { params }: Props
): Promise<Metadata> {
  const { id } = await params;
  const item = await getProduct(id);

  if (!item) return {};

  const title = item.name + " | UNBLAK";
  return {
    title,
    description: item.description,
    robots: {index:false,follow:false}

  };
}

export default async function ProductPage(
  { params }: Props
) {
  const { id } = await params;
  const item = await getProduct(id);

  if (!item) notFound();

  return <Piece product={item} products={await getProducts()} />;
}