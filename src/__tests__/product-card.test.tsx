import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ProductCard } from "@/components/product-card";

afterEach(cleanup);

const product = { id: 1, name: "ลำโพงบลูทูธ", price: 990, image: null };

test("บอกจำนวนที่เหลือเมื่อสินค้าใกล้หมด", () => {
  render(<ProductCard product={{ ...product, stock: 5 }} />);
  expect(screen.getByText("เหลือ 5 ชิ้น")).toBeDefined();
});

test.each([0, 6])("ไม่บอกจำนวนที่เหลือเมื่อสต็อกเป็น %i", (stock) => {
  render(<ProductCard product={{ ...product, stock }} />);
  expect(screen.queryByText(/เหลือ/)).toBeNull();
});
