import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

test("หน้าแรกแสดงหัวข้อหลัก", () => {
  render(<Home />);

  expect(
    screen.getByRole("heading", { level: 1, name: /to get started/i }),
  ).toBeDefined();
});
