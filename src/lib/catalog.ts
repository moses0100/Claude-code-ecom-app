import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";

export type CatalogProduct = {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: { url: string; alt: string } | null;
};

export type CatalogCategory = {
  id: number;
  name: string;
  slug: string;
  products: CatalogProduct[];
};

/** หมวดหมู่ที่มีสินค้าเปิดขาย (RLS กรองสินค้าที่ปิดขายออกให้แล้ว) */
export async function getCatalog(): Promise<CatalogCategory[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const { data, error } = await createPublicClient()
    .from("categories")
    .select(
      "id, name, slug, products(id, name, price, stock, product_images(image_url, alt_text))",
    )
    .order("id")
    .order("id", { referencedTable: "products" })
    .order("sort_order", { referencedTable: "products.product_images" })
    .limit(1, { referencedTable: "products.product_images" });

  if (error) {
    throw new Error(`โหลดสินค้าไม่สำเร็จ: ${error.message}`);
  }

  return data
    .filter((category) => category.products.length > 0)
    .map(({ products, ...category }) => ({
      ...category,
      products: products.map(({ product_images: [image], ...product }) => ({
        ...product,
        image: image
          ? { url: image.image_url, alt: image.alt_text ?? product.name }
          : null,
      })),
    }));
}
