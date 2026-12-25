import { ProductCard } from "@/components/product-card";
import { getCatalog } from "@/lib/catalog";

export default async function Home() {
  const categories = await getCatalog();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold">สินค้าทั้งหมด</h1>

      {categories.length === 0 ? (
        <p className="mt-6 text-muted-foreground">ยังไม่มีสินค้าเปิดขาย</p>
      ) : (
        <nav aria-label="หมวดหมู่สินค้า" className="mt-6">
          <ul className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <li key={category.id}>
                <a
                  href={`#${category.slug}`}
                  className="block rounded-lg border px-3 py-2 text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {categories.map((category) => (
        <section
          key={category.id}
          id={category.slug}
          aria-labelledby={`${category.slug}-heading`}
          className="mt-12 scroll-mt-6"
        >
          <h2 id={`${category.slug}-heading`} className="text-xl font-semibold">
            {category.name}
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {category.products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
