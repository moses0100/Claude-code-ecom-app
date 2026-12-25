"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="content"
      tabIndex={-1}
      className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-24 outline-none sm:px-8 sm:pt-20"
    >
      <h1 className="text-4xl leading-snug font-semibold text-balance sm:text-5xl sm:leading-snug">
        โหลดหน้านี้ไม่สำเร็จ
      </h1>
      <p className="mt-3 max-w-prose text-lg leading-8 text-muted-foreground">
        ลองโหลดอีกครั้ง ถ้ายังไม่ได้ ให้รอสักครู่แล้วกลับมาใหม่
      </p>
      <Button className="mt-8 h-11 px-5 text-base" onClick={() => retry()}>
        ลองอีกครั้ง
      </Button>
    </main>
  );
}
