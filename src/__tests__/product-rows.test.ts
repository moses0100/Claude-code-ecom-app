import { expect, test } from "vitest";
import { productRows } from "@/lib/product-rows";

test.each([
  [0, []],
  [1, [1]],
  [3, [3]],
  [4, [4]],
  [5, [2, 3]],
  [7, [3, 4]],
  [9, [3, 3, 3]],
])("สินค้า %i ชิ้น แบ่งแถวเป็น %j", (count, rows) => {
  expect(productRows(count)).toEqual(rows);
});

test("ทุกจำนวนรวมครบ และไม่มีสินค้าค้างแถวละชิ้น", () => {
  for (let count = 2; count <= 60; count++) {
    const rows = productRows(count);
    expect(rows.reduce<number>((a, b) => a + b, 0)).toBe(count);
    expect(Math.min(...rows)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...rows)).toBeLessThanOrEqual(4);
  }
});
