import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "ไม่พบหน้านี้" };

export default function NotFound() {
  return (
    <main
      id="content"
      tabIndex={-1}
      className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-24 outline-none sm:px-8 sm:pt-20"
    >
      <h1 className="text-4xl leading-snug font-semibold text-balance sm:text-5xl sm:leading-snug">
        ไม่พบหน้านี้
      </h1>
      <p className="mt-3 max-w-prose text-lg leading-8 text-muted-foreground">
        ลิงก์อาจผิด หรือหน้านี้ถูกย้ายไปแล้ว
      </p>
      <Link
        href="/"
        className={cn(buttonVariants(), "mt-8 h-11 px-5 text-base")}
      >
        ดูสินค้าทั้งหมด
      </Link>
    </main>
  );
}
