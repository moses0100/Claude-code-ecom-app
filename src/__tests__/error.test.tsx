import { expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ErrorPage from "@/app/error";

test("หน้า error กดลองอีกครั้งได้", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const retry = vi.fn();
  render(<ErrorPage error={new Error("x")} retry={retry} />);

  fireEvent.click(screen.getByRole("button", { name: "ลองอีกครั้ง" }));
  expect(retry).toHaveBeenCalledOnce();
});
