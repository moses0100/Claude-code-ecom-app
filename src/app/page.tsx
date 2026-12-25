import { CategoryNav } from "@/components/category-nav";
import { CategorySection } from "@/components/category-section";
import { getCatalog } from "@/lib/catalog";

export default async function Home() {
  const categories = await getCatalog();
  const productCount = categories.reduce(
    (total, category) => total + category.products.length,
    0,
  );

  return (
    <main id="content" tabIndex={-1} className="flex-1 outline-none">
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-6 sm:px-8 sm:pt-14 sm:pb-8">
        <h1 className="text-5xl leading-[1.35] font-semibold text-balance sm:text-7xl sm:leading-[1.3]">
          สินค้าทั้งหมด
        </h1>
        {categories.length === 0 ? (
          <div className="mt-6 max-w-prose text-lg leading-8">
            <p className="font-medium">ยังไม่มีสินค้าเปิดขาย</p>
            <p className="text-muted-foreground">
              เมื่อร้านเปิดขายสินค้า รายการจะแสดงที่หน้านี้
            </p>
          </div>
        ) : (
          <p className="mt-3 text-lg leading-8 text-muted-foreground tabular-nums">
            {productCount} รายการ ใน {categories.length} หมวด
          </p>
        )}
      </div>

      {categories.length > 0 && (
        <>
          <CategoryNav
            categories={categories.map(({ id, name, slug }) => ({
              id,
              name,
              slug,
            }))}
          />
          <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-8 sm:pb-32">
            {categories.map((category, index) => (
              <CategorySection
                key={category.id}
                category={category}
                first={index === 0}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
