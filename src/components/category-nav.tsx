"use client";

import { useEffect, useRef, useState } from "react";

type Category = { id: number; name: string; slug: string };

/** ระยะจากขอบบนที่ถือว่าเลื่อนถึงหมวดแล้ว ต้องมากกว่า scroll-mt ของ section */
const ACTIVE_OFFSET = 140;

export function CategoryNav({ categories }: { categories: Category[] }) {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    function update() {
      const { scrollHeight } = document.documentElement;
      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= scrollHeight - 2;
      const current = atBottom
        ? categories.at(-1)
        : categories.findLast(({ slug }) => {
            const section = document.getElementById(slug);
            return (
              section && section.getBoundingClientRect().top <= ACTIVE_OFFSET
            );
          });
      setActive(current?.slug ?? null);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [categories]);

  // บนมือถือ แถบเลื่อนแนวนอนได้ จึงเลื่อนให้เห็นหมวดปัจจุบันเสมอ
  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || list.scrollWidth <= list.clientWidth) return;
    // ยังไม่ถึงหมวดแรก (อยู่บนสุดของหน้า) ให้แถบกลับไปเริ่มต้น
    if (!link) {
      list.scrollLeft = 0;
      return;
    }
    const offset =
      link.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollLeft += offset - (list.clientWidth - link.offsetWidth) / 2;
  }, [active]);

  return (
    <nav
      aria-label="หมวดหมู่สินค้า"
      className="sticky top-0 z-10 border-b bg-background"
    >
      <ul
        ref={listRef}
        className="mx-auto flex max-w-7xl [scrollbar-width:none] gap-6 overflow-x-auto px-4 sm:gap-8 sm:px-8"
      >
        {categories.map(({ id, name, slug }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${slug}`}
              aria-current={active === slug ? "location" : undefined}
              className="flex h-14 items-center border-b-2 border-transparent text-[0.9375rem] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:text-primary aria-[current]:border-primary aria-[current]:text-primary"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
