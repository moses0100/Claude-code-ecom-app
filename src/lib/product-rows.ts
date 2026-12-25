export type RowSize = 1 | 2 | 3 | 4;

/**
 * แบ่งสินค้าเป็นแถวละ 2-4 ชิ้นสำหรับจอใหญ่ ไม่ให้มีชิ้นเดียวค้างแถวสุดท้าย
 * แถวที่ชิ้นน้อยกว่า (รูปใหญ่กว่า) อยู่ก่อน เช่น 5 → [2, 3], 7 → [3, 4]
 */
export function productRows(count: number): RowSize[] {
  if (count <= 0) return [];
  const rows = Math.ceil(count / 4);
  const base = Math.floor(count / rows);
  const extra = count % rows;

  return Array.from(
    { length: rows },
    (_, i) => (i < rows - extra ? base : base + 1) as RowSize,
  );
}
