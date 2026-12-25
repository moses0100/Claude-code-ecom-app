import { ProductCard } from "@/components/product-card";
import type { CatalogCategory } from "@/lib/catalog";
import { productRows, type RowSize } from "@/lib/product-rows";
import { cn } from "@/lib/utils";

const columnSpan: Record<RowSize, string> = {
  1: "lg:col-span-6",
  2: "lg:col-span-6",
  3: "lg:col-span-4",
  4: "lg:col-span-3",
};

export function CategorySection({
  category,
  first = false,
}: {
  category: CatalogCategory;
  /** หมวดแรกของหน้า */
  first?: boolean;
}) {
  const { name, slug, products } = category;
  const rowSizes = productRows(products.length).flatMap((size) =>
    Array.from({ length: size }, () => size),
  );

  return (
    <section
      id={slug}
      aria-labelledby={`${slug}-heading`}
      className="scroll-mt-14 pt-12 sm:pt-16"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id={`${slug}-heading`}
          className="text-2xl leading-snug font-semibold sm:text-3xl sm:leading-snug"
        >
          {name}
        </h2>
        <p className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {products.length} รายการ
        </p>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-12 lg:gap-y-12">
        {products.map((product, index) => {
          // จอเล็กมี 2 คอลัมน์: ถ้าจำนวนเป็นเลขคี่ ให้ชิ้นแรกเต็มแถว
          const wideOnMobile = index === 0 && products.length % 2 === 1;

          return (
            <li
              key={product.id}
              className={cn(
                wideOnMobile && "col-span-2",
                columnSpan[rowSizes[index]],
              )}
            >
              <ProductCard
                product={product}
                rowSize={rowSizes[index]}
                wideOnMobile={wideOnMobile}
                eager={first && index === 0}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
