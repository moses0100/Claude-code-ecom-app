import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import Home from "@/app/page";
import { getCatalog } from "@/lib/catalog";

vi.mock("@/lib/catalog", () => ({ getCatalog: vi.fn() }));

afterEach(cleanup);

test("หน้าแรกแสดงสินค้าตามหมวดหมู่ พร้อมราคาและป้ายสินค้าหมด", async () => {
  vi.mocked(getCatalog).mockResolvedValue([
    {
      id: 1,
      name: "ของใช้ในบ้าน",
      slug: "home",
      products: [
        { id: 1, name: "แก้วเซรามิก", price: 1180, stock: 5, image: null },
        { id: 2, name: "หมอนอิง", price: 350, stock: 0, image: null },
      ],
    },
  ]);

  render(await Home());

  const section = screen.getByRole("region", { name: "ของใช้ในบ้าน" });
  const [mug, cushion] = within(section).getAllByRole("article");

  expect(within(mug).getByText("฿1,180")).toBeDefined();
  expect(within(mug).queryByText("สินค้าหมด")).toBeNull();
  expect(within(cushion).getByText("สินค้าหมด")).toBeDefined();
});

test("หน้าแรกบอกเมื่อยังไม่มีสินค้า", async () => {
  vi.mocked(getCatalog).mockResolvedValue([]);

  render(await Home());

  expect(screen.getByText("ยังไม่มีสินค้าเปิดขาย")).toBeDefined();
});
