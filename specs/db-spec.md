# DB Spec: ระบบ E-commerce (Supabase) แบบ 6 ตาราง

> สถานะ: v1 สร้างลง Supabase แล้ว (2026-12-23) ด้วย migration `20261223155458_create_ecommerce_schema`
> เฟสแรกใช้ไฟล์นี้เป็นหลักแทนหัวข้อ 4, 5 และ 7 ของ `ecommerce-spec.md` ส่วนระบบเต็ม 15 ตารางเก็บไว้ทำภายหลัง

## 1. การตัดสินใจ

| หัวข้อ | ที่เลือก |
|---|---|
| ขอบเขต | 6 ตาราง: `categories`, `products`, `product_images`, `customers`, `orders`, `order_items` |
| สิทธิ์ (RLS) | ทุกคนอ่านสินค้าได้, ลูกค้าเห็นเฉพาะข้อมูลตัวเอง, admin จัดการได้ทั้งหมด |
| ระบุ admin | `app_metadata.role = 'admin'` ใน JWT (ห้ามใช้ `user_metadata` เพราะผู้ใช้แก้เองได้) |
| สถานะออเดอร์ | `pending → paid → shipped → completed` และ `cancelled` |
| สร้างออเดอร์ | RPC `create_order` ฟังก์ชันเดียว สำเร็จหรือล้มเหลวทั้งชุด |
| ข้อมูลเริ่มต้น | มี seed ตัวอย่าง |

ชื่อคอลัมน์ด้านล่างออกแบบขึ้นเอง เพราะไม่มีไฟล์ ER Diagram ของคลิปในโปรเจกต์

**ยังไม่มีในเฟสนี้:** variant, ตะกร้าในฐานข้อมูล (เก็บฝั่ง browser), คูปอง, รีวิว, ค่าส่ง, ตารางชำระเงิน, อัปโหลดรูปเข้า Storage, ลูกค้ายกเลิกออเดอร์เอง, ยกเลิกออเดอร์ค้างจ่ายอัตโนมัติ

## 2. ความสัมพันธ์

```mermaid
erDiagram
  categories ||--o{ products : has
  products ||--o{ product_images : has
  products ||--o{ order_items : "ordered as"
  customers ||--o{ orders : places
  orders ||--|{ order_items : contains
```

`customers.id` อ้างถึง `auth.users.id` แบบ 1:1

## 3. ตาราง

เงินเป็น `numeric(12,2)` หน่วยบาท เวลาเป็น `timestamptz`

```sql
create type public.order_status as enum
  ('pending', 'paid', 'shipped', 'completed', 'cancelled');

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text,
  price numeric(12,2) not null check (price > 0),
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0, -- ค่าน้อยสุดเป็นรูปปก
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers (id) on delete restrict,
  status public.order_status not null default 'pending',
  total_amount numeric(12,2) not null check (total_amount >= 0),
  -- สำเนาที่อยู่ ณ ตอนสั่ง
  shipping_name text not null,
  shipping_phone text not null,
  shipping_address text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete restrict,
  -- สำเนาชื่อและราคา ณ ตอนสั่ง
  product_name text not null,
  unit_price numeric(12,2) not null check (unit_price > 0),
  quantity integer not null check (quantity > 0),
  unique (order_id, product_id)
);

create index products_category_id_idx on public.products (category_id);
create index product_images_product_id_idx on public.product_images (product_id, sort_order);
create index orders_customer_id_idx on public.orders (customer_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index order_items_product_id_idx on public.order_items (product_id);
```

- สินค้าที่เคยถูกสั่งซื้อลบไม่ได้ ให้ปิดขายด้วย `is_active = false`
- ผู้ใช้ที่มีออเดอร์ลบไม่ได้ เพื่อรักษาประวัติการขาย

## 4. ฟังก์ชันและ Trigger

ฟังก์ชัน `security definer` อยู่ใน schema `private` ซึ่งต้องไม่เปิดให้ Data API ส่วนที่หน้าเว็บเรียกเป็น wrapper ใน `public`

```sql
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false);
$$;

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger products_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create trigger customers_updated_at before update on public.customers
  for each row execute function private.set_updated_at();
create trigger orders_updated_at before update on public.orders
  for each row execute function private.set_updated_at();

-- สมัครสมาชิกแล้วสร้าง customers ให้อัตโนมัติ
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.customers (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
```

### 4.1 `create_order`

`p_items` มีรูปแบบ `[{"product_id": 1, "quantity": 2}]` ราคาอ่านจากฐานข้อมูลเสมอ ไม่รับจากหน้าเว็บ และตัดสต็อกทันทีที่สั่ง

```sql
create function private.create_order(
  p_items jsonb, p_shipping_name text, p_shipping_phone text, p_shipping_address text
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_order_id bigint;
  v_total numeric(12,2) := 0;
  v_item record;
  v_product public.products%rowtype;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if coalesce(trim(p_shipping_name), '') = ''
     or coalesce(trim(p_shipping_phone), '') = ''
     or coalesce(trim(p_shipping_address), '') = '' then
    raise exception 'SHIPPING_REQUIRED';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(product_id bigint, quantity integer)
    where i.product_id is null or i.quantity is null or i.quantity <= 0
  ) then
    raise exception 'INVALID_ITEM';
  end if;

  insert into public.orders
    (customer_id, total_amount, shipping_name, shipping_phone, shipping_address)
  values
    (v_user, 0, trim(p_shipping_name), trim(p_shipping_phone), trim(p_shipping_address))
  returning id into v_order_id;

  -- รวมสินค้าซ้ำ และล็อกตามลำดับ id เพื่อกัน deadlock
  for v_item in
    select i.product_id, sum(i.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as i(product_id bigint, quantity integer)
    group by i.product_id
    order by i.product_id
  loop
    select * into v_product from public.products
    where id = v_item.product_id and is_active
    for update;

    if not found then
      raise exception 'PRODUCT_NOT_AVAILABLE:%', v_item.product_id;
    end if;
    if v_product.stock < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK:%', v_item.product_id;
    end if;

    update public.products set stock = stock - v_item.quantity
    where id = v_product.id;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_item.quantity);

    v_total := v_total + v_product.price * v_item.quantity;
  end loop;

  update public.orders set total_amount = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

create function public.create_order(
  p_items jsonb, p_shipping_name text, p_shipping_phone text, p_shipping_address text
) returns bigint
language sql security invoker set search_path = '' as $$
  select private.create_order(p_items, p_shipping_name, p_shipping_phone, p_shipping_address);
$$;
```

### 4.2 `update_order_status` (เฉพาะ admin)

| จาก | ไปได้ | ผลกับสต็อก |
|---|---|---|
| `pending` | `paid`, `cancelled` | `cancelled` คืนสต็อก |
| `paid` | `shipped`, `cancelled` | `cancelled` คืนสต็อก |
| `shipped` | `completed` | ไม่มี |
| `completed`, `cancelled` | เปลี่ยนต่อไม่ได้ | ไม่มี |

```sql
create function private.update_order_status(p_order_id bigint, p_status public.order_status)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_current public.order_status;
begin
  if not private.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select status into v_current from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if not coalesce(
    (v_current = 'pending' and p_status in ('paid', 'cancelled'))
    or (v_current = 'paid' and p_status in ('shipped', 'cancelled'))
    or (v_current = 'shipped' and p_status = 'completed'), false) then
    raise exception 'INVALID_STATUS_CHANGE';
  end if;

  if p_status = 'cancelled' then
    perform 1 from public.products p
    join public.order_items oi on oi.product_id = p.id
    where oi.order_id = p_order_id
    order by p.id
    for update of p;

    update public.products p set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id and oi.product_id = p.id;
  end if;

  update public.orders set status = p_status where id = p_order_id;
end;
$$;

create function public.update_order_status(p_order_id bigint, p_status public.order_status)
returns void
language sql security invoker set search_path = '' as $$
  select private.update_order_status(p_order_id, p_status);
$$;

-- ปิดสิทธิ์เรียกฟังก์ชันที่ Postgres/Supabase เปิดให้โดยอัตโนมัติ แล้วเปิดเท่าที่ใช้
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.create_order(jsonb, text, text, text) from public, anon;
revoke execute on function public.update_order_status(bigint, public.order_status) from public, anon;
grant execute on function
  private.is_admin(),
  private.create_order(jsonb, text, text, text),
  private.update_order_status(bigint, public.order_status),
  public.create_order(jsonb, text, text, text),
  public.update_order_status(bigint, public.order_status)
to authenticated;
```

## 5. สิทธิ์การเข้าถึง

| ตาราง | ไม่ล็อกอิน | ลูกค้า | admin |
|---|---|---|---|
| `categories` | อ่าน | อ่าน | ทั้งหมด |
| `products`, `product_images` | อ่านเฉพาะที่เปิดขาย | อ่านเฉพาะที่เปิดขาย | ทั้งหมด |
| `customers` | ไม่ได้ | อ่าน/แก้ชื่อและเบอร์ของตัวเอง | อ่านทั้งหมด |
| `orders`, `order_items` | ไม่ได้ | อ่านของตัวเอง, สร้างผ่าน RPC | อ่านทั้งหมด, เปลี่ยนสถานะผ่าน RPC |

```sql
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.categories, public.products, public.product_images,
  public.customers, public.orders, public.order_items from anon, authenticated;
grant select on public.categories, public.products, public.product_images to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images to authenticated;
grant select on public.customers, public.orders, public.order_items to authenticated;
grant update (full_name, phone) on public.customers to authenticated;

-- categories
create policy "read categories" on public.categories for select to anon, authenticated using (true);
create policy "admin insert categories" on public.categories for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin update categories" on public.categories for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin delete categories" on public.categories for delete to authenticated
  using ((select private.is_admin()));

-- products
create policy "anon read active products" on public.products for select to anon using (is_active);
create policy "read active products or admin" on public.products for select to authenticated
  using (is_active or (select private.is_admin()));
create policy "admin insert products" on public.products for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin update products" on public.products for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin delete products" on public.products for delete to authenticated
  using ((select private.is_admin()));

-- product_images: เห็นรูปเมื่อมีสิทธิ์เห็นสินค้า (RLS ของ products มีผลใน subquery)
create policy "read images of visible products" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "admin insert images" on public.product_images for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin update images" on public.product_images for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin delete images" on public.product_images for delete to authenticated
  using ((select private.is_admin()));

-- customers
create policy "read own customer or admin" on public.customers for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "update own customer" on public.customers for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- orders / order_items: ไม่มี policy สำหรับเขียน ต้องผ่าน RPC เท่านั้น
create policy "read own orders or admin" on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or (select private.is_admin()));
create policy "read items of visible orders" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
```

### ตั้ง admin คนแรก

สมัครผ่านหน้าเว็บก่อน แล้วรันใน SQL Editor จากนั้นออกจากระบบและล็อกอินใหม่เพื่อให้ JWT อัปเดต

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = '<อีเมล admin>';
```

## 6. Seed ตัวอย่าง

```sql
insert into public.categories (name, slug) values
  ('เสื้อผ้า', 'clothing'), ('กระเป๋า', 'bags'), ('ของใช้ในบ้าน', 'home');

insert into public.products (category_id, name, slug, description, price, stock)
select c.id, v.name, v.slug, v.description, v.price, v.stock
from (values
  ('clothing', 'เสื้อยืดคอกลม', 'basic-tshirt', 'ผ้าคอตตอน ใส่สบาย', 290.00, 50),
  ('clothing', 'เสื้อฮู้ด', 'hoodie', 'ผ้าหนานุ่ม มีกระเป๋าหน้า', 790.00, 20),
  ('bags', 'กระเป๋าผ้า', 'tote-bag', 'ผ้าแคนวาส ใส่ A4 ได้', 250.00, 40),
  ('bags', 'เป้สะพายหลัง', 'backpack', 'มีช่องใส่โน้ตบุ๊ก', 1290.00, 15),
  ('home', 'แก้วเซรามิก', 'ceramic-mug', 'ความจุ 350 มล.', 180.00, 60),
  ('home', 'หมอนอิง', 'cushion', 'ขนาด 45 x 45 ซม.', 350.00, 0)
) as v(category_slug, name, slug, description, price, stock)
join public.categories c on c.slug = v.category_slug;

insert into public.product_images (product_id, image_url, alt_text)
select id, 'https://placehold.co/800x800/png?text=' || slug, name from public.products;
```

หมอนอิงตั้งสต็อกเป็น 0 ไว้ทดสอบกรณีสินค้าหมด ส่วนรูปเป็นภาพแทนชั่วคราว

## 7. เกณฑ์ตรวจรับ

- [ ] ไม่ล็อกอิน: อ่านสินค้าที่เปิดขายได้ แต่อ่าน `customers` และ `orders` ไม่ได้
- [ ] ลูกค้า A อ่านออเดอร์ของลูกค้า B ไม่ได้
- [ ] ลูกค้าแก้สินค้า เพิ่มออเดอร์ตรง ๆ หรือเปลี่ยนสถานะออเดอร์ไม่ได้
- [ ] สมัครสมาชิกแล้วมีแถวใน `customers` อัตโนมัติ
- [ ] สั่งเกินสต็อกแล้ว error โดยไม่มีออเดอร์ค้างและสต็อกไม่เปลี่ยน
- [ ] สั่งสำเร็จแล้วยอดรวมถูกต้องและสต็อกลดตามจำนวน
- [ ] ยกเลิกออเดอร์แล้วสต็อกกลับมา และยกเลิกซ้ำไม่ได้
- [ ] Supabase advisors ไม่มีปัญหาความปลอดภัยที่ยังไม่ได้พิจารณา
