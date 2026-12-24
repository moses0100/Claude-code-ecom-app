import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";

test("ปุ่ม shadcn แสดงข้อความและรับ class เพิ่มได้", () => {
  render(<Button className="px-8">เพิ่มลงตะกร้า</Button>);

  const button = screen.getByRole("button", { name: "เพิ่มลงตะกร้า" });
  expect(button.className).toContain("px-8");
  expect(button.className).not.toContain("px-2.5");
});
