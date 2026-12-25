import Image from "next/image";
import type { CatalogProduct } from "@/lib/catalog";
import type { RowSize } from "@/lib/product-rows";
import { cn } from "@/lib/utils";

const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 0,
});

const LOW_STOCK = 5;

const imageShape: Record<RowSize, string> = {
  1: "lg:aspect-3/2",
  2: "lg:aspect-3/2",
  3: "lg:aspect-square",
  4: "lg:aspect-4/5",
};

const desktopWidth: Record<RowSize, string> = {
  1: "50vw",
  2: "50vw",
  3: "33vw",
  4: "25vw",
};

export function ProductCard({
  product,
  rowSize = 4,
  wideOnMobile = false,
  eager = false,
}: {
  product: CatalogProduct;
  /** จำนวนสินค้าในแถวเดียวกันบนจอใหญ่ */
  rowSize?: RowSize;
  /** กินเต็มความกว้างบนจอเล็ก */
  wideOnMobile?: boolean;
  /** โหลดรูปทันที ใช้กับรูปแรกที่เห็นตอนเปิดหน้า */
  eager?: boolean;
}) {
  const soldOut = product.stock === 0;
  const lowStock = !soldOut && product.stock <= LOW_STOCK;

  return (
    <article>
      <div
        className={cn(
          "relative overflow-hidden rounded-md bg-muted",
          wideOnMobile ? "aspect-3/2" : "aspect-square",
          imageShape[rowSize],
        )}
      >
        {product.image && (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            loading={eager ? "eager" : "lazy"}
            sizes={`(min-width: 1024px) ${desktopWidth[rowSize]}, ${wideOnMobile ? "100vw" : "50vw"}`}
            className={cn(
              "object-cover mix-blend-multiply",
              soldOut && "opacity-40",
            )}
          />
        )}
      </div>
      <h3 className="mt-4 leading-7 font-medium text-pretty">{product.name}</h3>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p
          className={cn(
            "text-lg leading-8 font-semibold tabular-nums",
            soldOut && "font-medium text-muted-foreground",
          )}
        >
          {baht.format(product.price)}
        </p>
        {soldOut && (
          <p className="text-sm font-medium text-muted-foreground">
            สินค้าหมด
          </p>
        )}
        {lowStock && (
          <p className="text-sm font-medium text-primary tabular-nums">
            เหลือ {product.stock} ชิ้น
          </p>
        )}
      </div>
    </article>
  );
}
