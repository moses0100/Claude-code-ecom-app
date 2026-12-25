import Image from "next/image";
import type { CatalogProduct } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 0,
});

export function ProductCard({ product }: { product: CatalogProduct }) {
  const soldOut = product.stock === 0;

  return (
    <article>
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
        {product.image && (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={cn("object-cover", soldOut && "opacity-50")}
          />
        )}
        {soldOut && (
          <span className="absolute top-2 left-2 rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background">
            สินค้าหมด
          </span>
        )}
      </div>
      <h3 className="mt-3 text-sm leading-6">{product.name}</h3>
      <p className={cn("font-semibold", soldOut && "text-muted-foreground")}>
        {baht.format(product.price)}
      </p>
    </article>
  );
}
