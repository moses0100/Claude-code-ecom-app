# Spec: ระบบ E-commerce (Next.js + Supabase)

> สถานะ: Draft v1 — สรุปจากการสัมภาษณ์ 2026-12-22

## 1. ภาพรวม

ร้านค้าออนไลน์แบบ **ร้านเดียว** ขาย **สินค้าทั่วไปที่ต้องจัดส่ง** สินค้ามี **variant** (ไซซ์/สี ฯลฯ) ลูกค้าต้อง **ล็อกอิน** ก่อนสั่งซื้อ จ่ายเงินด้วย **PromptPay QR ผ่าน Omise** มีหลังบ้านสำหรับแอดมินครบชุด

| หัวข้อ | การตัดสินใจ |
|---|---|
| รูปแบบร้าน | ร้านเดียว (single vendor) |
| สินค้า | สินค้าทั่วไป ต้องจัดส่ง |
| Variant | มี — แต่ละ variant มีราคา, SKU, สต็อกของตัวเอง |
| หมวดหมู่ | ซ้อนกันได้ (parent_id) |
| สมาชิก | ต้องล็อกอิน — Supabase Auth อีเมล + รหัสผ่าน |
| ชำระเงิน | PromptPay QR ผ่าน Omise (ยืนยันด้วย webhook) |
| สต็อก | จองตอนสร้างคำสั่งซื้อ, คืนอัตโนมัติถ้าไม่จ่ายภายใน 15 นาที |
| ค่าส่ง | ค่าส่งเหมา + ส่งฟรีเมื่อยอดถึงเกณฑ์ (ตั้งค่าได้) |
| ฟีเจอร์เสริม | คูปองส่วนลด, รีวิวสินค้า (เฉพาะคนที่ซื้อแล้ว) |
| แอดมิน | จัดการสินค้า/สต็อก/คำสั่งซื้อ/สถานะจัดส่ง/คูปอง + dashboard ยอดขาย |

### นอกขอบเขต (v1)
Marketplace หลายร้าน, guest checkout, บัตรเครดิต, COD, wishlist, ล็อกอิน Google/LINE, หลายขนส่ง, คืนเงินอัตโนมัติ

## 2. Tech Stack

- **Frontend/Backend:** Next.js (App Router) — Server Components, Server Actions, Route Handlers
- **Database/Auth/Storage:** Supabase (Postgres + RLS, Auth, Storage สำหรับรูปสินค้า)
- **Payment:** Omise — Source `promptpay` + Charge, webhook `charge.complete`
- **Scheduled job:** ปล่อยสต็อกที่จองไว้ของคำสั่งซื้อที่หมดเวลา (Supabase `pg_cron` หรือ Vercel Schedules)

## 3. บทบาทผู้ใช้

| Role | สิทธิ์ |
|---|---|
| `customer` | ดูสินค้า, ตะกร้า, สั่งซื้อ, จ่ายเงิน, ดูคำสั่งซื้อตัวเอง, จัดการที่อยู่ตัวเอง, รีวิวสินค้าที่ซื้อแล้ว |
| `admin` | ทุกอย่างในหลังบ้าน |

เก็บ role ใน `profiles.role` ตรวจใน RLS ผ่านฟังก์ชัน `is_admin()`

## 4. Database Schema

ทุกตารางมี `created_at timestamptz default now()` และตารางที่แก้ไขได้มี `updated_at` (อัปเดตด้วย trigger) — ไม่ได้เขียนซ้ำทุกตารางด้านล่าง
เงินเก็บเป็น `numeric(12,2)` หน่วยบาท

### 4.1 ผู้ใช้

**profiles** (1:1 กับ `auth.users`, สร้างอัตโนมัติด้วย trigger ตอนสมัคร)
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | FK → auth.users.id |
| full_name | text | |
| phone | text | |
| role | text | `'customer' \| 'admin'`, default `'customer'` |

**addresses**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| user_id | uuid | FK → profiles.id |
| recipient_name | text | |
| phone | text | |
| line1 | text | บ้านเลขที่ ถนน |
| subdistrict | text | ตำบล/แขวง |
| district | text | อำเภอ/เขต |
| province | text | |
| postal_code | text | |
| is_default | boolean | default false; มีได้ default เดียวต่อ user (partial unique index) |

### 4.2 สินค้า

**categories**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| parent_id | uuid null | FK → categories.id (หมวดย่อย) |
| name | text | |
| slug | text unique | |
| sort_order | int | default 0 |

**products**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| category_id | uuid | FK → categories.id |
| name | text | |
| slug | text unique | |
| description | text | |
| is_active | boolean | default true — ซ่อนจากหน้าร้านถ้า false |

**product_images**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| product_id | uuid | FK → products.id, on delete cascade |
| storage_path | text | path ใน Supabase Storage bucket `product-images` |
| sort_order | int | รูปแรกเป็นรูปปก |

**product_variants**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| product_id | uuid | FK → products.id, on delete cascade |
| sku | text unique | |
| name | text | เช่น "M / ดำ" |
| options | jsonb | เช่น `{"size":"M","color":"ดำ"}` |
| price | numeric(12,2) | > 0 |
| compare_at_price | numeric(12,2) null | ราคาก่อนลด (โชว์ขีดฆ่า) |
| stock_on_hand | int | ≥ 0 — ของจริงในคลัง |
| stock_reserved | int | ≥ 0 — ถูกจองโดยคำสั่งซื้อที่ยังไม่จ่าย |
| weight_grams | int null | เผื่ออนาคต |
| is_active | boolean | default true |

สต็อกที่ขายได้ = `stock_on_hand - stock_reserved` (check constraint: `stock_reserved <= stock_on_hand`)

### 4.3 ตะกร้า

**cart_items** (ตะกร้าเดียวต่อ user)
| column | type | หมายเหตุ |
|---|---|---|
| user_id | uuid | FK → profiles.id |
| variant_id | uuid | FK → product_variants.id |
| quantity | int | > 0 |
| PK | (user_id, variant_id) | |

### 4.4 คูปอง

**coupons**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| code | text unique | เก็บเป็นตัวพิมพ์ใหญ่ |
| type | text | `'percent' \| 'fixed'` |
| value | numeric(12,2) | percent: 1–100, fixed: บาท |
| max_discount | numeric(12,2) null | เพดานส่วนลดสำหรับแบบ percent |
| min_subtotal | numeric(12,2) | default 0 |
| starts_at / ends_at | timestamptz null | |
| usage_limit | int null | จำนวนครั้งรวม |
| per_user_limit | int null | default 1 |
| used_count | int | default 0 |
| is_active | boolean | |

**coupon_redemptions**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| coupon_id | uuid | FK → coupons.id |
| user_id | uuid | FK → profiles.id |
| order_id | uuid unique | FK → orders.id |

ส่วนลดคิดจาก subtotal เท่านั้น (ไม่ลดค่าส่ง) และไม่ทำให้ยอดติดลบ

### 4.5 คำสั่งซื้อ

**orders**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| order_number | text unique | เช่น `ORD-20261222-0001` |
| user_id | uuid | FK → profiles.id |
| status | text | ดู §5 |
| subtotal | numeric(12,2) | |
| discount_total | numeric(12,2) | |
| shipping_fee | numeric(12,2) | |
| grand_total | numeric(12,2) | subtotal − discount + shipping |
| coupon_id | uuid null | FK → coupons.id |
| shipping_address | jsonb | **snapshot** ที่อยู่ตอนสั่ง (ไม่อ้าง addresses) |
| tracking_number | text null | |
| carrier | text null | ชื่อขนส่ง (กรอกโดยแอดมิน) |
| reserved_until | timestamptz | created_at + 15 นาที |
| paid_at / shipped_at / delivered_at / cancelled_at | timestamptz null | |
| note | text null | หมายเหตุจากลูกค้า |

**order_items** (snapshot ข้อมูลสินค้าตอนสั่ง)
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| order_id | uuid | FK → orders.id, on delete cascade |
| variant_id | uuid | FK → product_variants.id |
| product_name | text | snapshot |
| variant_name | text | snapshot |
| sku | text | snapshot |
| unit_price | numeric(12,2) | snapshot |
| quantity | int | > 0 |
| line_total | numeric(12,2) | |

**payments**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| order_id | uuid | FK → orders.id |
| provider | text | `'omise'` |
| provider_charge_id | text unique | `chrg_...` |
| amount | numeric(12,2) | |
| status | text | `'pending' \| 'successful' \| 'failed' \| 'expired'` |
| qr_image_url | text | จาก Omise source |
| expires_at | timestamptz | |
| raw | jsonb | payload ล่าสุดจาก Omise (debug) |

**order_status_history**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| order_id | uuid | FK → orders.id |
| from_status / to_status | text | |
| changed_by | uuid null | null = ระบบ |
| note | text null | |

### 4.6 รีวิว

**reviews**
| column | type | หมายเหตุ |
|---|---|---|
| id | uuid PK | |
| product_id | uuid | FK → products.id |
| user_id | uuid | FK → profiles.id |
| order_item_id | uuid unique | FK → order_items.id — 1 รีวิวต่อรายการที่ซื้อ |
| rating | int | 1–5 |
| comment | text null | |
| is_visible | boolean | default true — แอดมินซ่อนได้ |

รีวิวได้เมื่อคำสั่งซื้อของ `order_item_id` เป็นของ user นั้นและสถานะ `delivered` (ตรวจใน RLS/ฟังก์ชัน)

### 4.7 ตั้งค่าร้าน

**store_settings** (แถวเดียว)
| column | type | หมายเหตุ |
|---|---|---|
| id | int PK | = 1 |
| flat_shipping_fee | numeric(12,2) | เช่น 50 |
| free_shipping_min_subtotal | numeric(12,2) null | เช่น 500 — null = ไม่มีส่งฟรี |
| reservation_minutes | int | default 15 |

ค่าส่ง: ถ้า `subtotal − discount_total >= free_shipping_min_subtotal` → 0 ไม่งั้น `flat_shipping_fee`

## 5. สถานะคำสั่งซื้อ

```
pending_payment ──(Omise webhook: successful)──▶ paid ──(admin)──▶ shipped ──(admin)──▶ delivered
       │                                           │
       ├──(หมดเวลา 15 นาที / จ่ายไม่สำเร็จ)──▶ expired
       └──(ลูกค้ายกเลิกก่อนจ่าย)──▶ cancelled      └──(admin)──▶ cancelled (คืนเงินทำมือนอกระบบ)
```

| เปลี่ยนเป็น | ผลกับสต็อก |
|---|---|
| `pending_payment` (สร้าง) | `stock_reserved += qty` |
| `paid` | `stock_reserved -= qty`, `stock_on_hand -= qty` |
| `expired` / `cancelled` จาก pending | `stock_reserved -= qty` |
| `cancelled` จาก paid | `stock_on_hand += qty` (คืนเข้าคลัง) |

ทุกการเปลี่ยนสถานะเขียน `order_status_history`

## 6. Flow หลัก

### 6.1 Checkout (ทำใน Postgres function เดียว — atomic)
`create_order(address_id, coupon_code, note)` — `security definer`, ใช้ `auth.uid()`
1. อ่าน `cart_items` ของ user; ตะกร้าว่าง → error
2. `SELECT ... FOR UPDATE` ทุก variant ที่เกี่ยวข้อง; เช็ก `is_active` และ `stock_on_hand - stock_reserved >= qty` → ไม่พอ error พร้อมบอก variant
3. คำนวณ subtotal จากราคาปัจจุบันในฐานข้อมูล (ไม่เชื่อราคาจาก client)
4. ตรวจคูปอง (active, ช่วงเวลา, min_subtotal, usage_limit, per_user_limit) → คำนวณส่วนลด
5. คำนวณค่าส่งจาก `store_settings`
6. insert `orders` + `order_items` (snapshot), จองสต็อก, insert `coupon_redemptions` + `used_count += 1`
7. ล้าง `cart_items`
8. คืน `order_id`

### 6.2 ชำระเงิน PromptPay (Server Action / Route Handler — ใช้ Omise secret key ฝั่ง server เท่านั้น)
1. สร้าง Omise source `type: promptpay`, `amount` = grand_total × 100 (สตางค์)
2. สร้าง charge ด้วย source นั้น, `metadata.order_id`
3. insert `payments` (pending, qr_image_url, expires_at)
4. หน้า `/orders/[id]/pay` แสดง QR + นับถอยหลัง, poll สถานะ order ทุก ~3 วินาที (หรือใช้ Supabase Realtime)

### 6.3 Webhook `POST /api/webhooks/omise`
1. รับ event → **ดึง charge จาก Omise API อีกครั้ง** ด้วย charge id (ไม่เชื่อ payload ตรง ๆ)
2. idempotent: ถ้า payment เป็น `successful` อยู่แล้ว → ตอบ 200 จบ
3. `successful` และยอดเงินตรง → เรียก `mark_order_paid(order_id)` (ตัดสต็อกตาม §5)
4. `failed`/`expired` → payment status อัปเดต, order → `expired` + คืนสต็อกจอง
5. ถ้า order หมดเวลาไปแล้วแต่เงินเข้า → ตั้ง `paid` ถ้าสต็อกยังพอ ไม่งั้นติดธง `needs_review` ให้แอดมินคืนเงินเอง

### 6.4 ปล่อยสต็อกหมดเวลา
งานตั้งเวลาทุก 1 นาที: `expire_unpaid_orders()` — order `pending_payment` ที่ `reserved_until < now()` → `expired`, คืน `stock_reserved`, คืน `used_count` ของคูปอง

## 7. Row Level Security

| ตาราง | customer | anon | admin |
|---|---|---|---|
| categories, products, product_images, product_variants | อ่านเฉพาะ `is_active` | อ่านเฉพาะ `is_active` | ทั้งหมด |
| reviews | อ่านที่ `is_visible`; เขียนของตัวเอง (เงื่อนไข §4.6) | อ่านที่ `is_visible` | ทั้งหมด |
| profiles | อ่าน/แก้ของตัวเอง (ห้ามแก้ `role`) | — | ทั้งหมด |
| addresses, cart_items | CRUD ของตัวเอง | — | อ่าน |
| orders, order_items, payments, order_status_history | อ่านของตัวเอง (เขียนผ่าน function เท่านั้น) | — | ทั้งหมด |
| coupons | — (ตรวจผ่าน function) | — | ทั้งหมด |
| store_settings | อ่าน | อ่าน | แก้ |

Storage bucket `product-images`: public read, เขียนได้เฉพาะ admin

## 8. หน้าเว็บ

### หน้าร้าน
| Route | คำอธิบาย |
|---|---|
| `/` | หน้าแรก สินค้าแนะนำ/ใหม่ |
| `/categories/[slug]` | สินค้าตามหมวด (รวมหมวดย่อย), กรอง/เรียงราคา |
| `/products/[slug]` | รายละเอียด, เลือก variant, เพิ่มลงตะกร้า, รีวิว + คะแนนเฉลี่ย |
| `/search?q=` | ค้นหาชื่อสินค้า |
| `/cart` | ตะกร้า แก้จำนวน |
| `/checkout` | เลือกที่อยู่, ใส่คูปอง, สรุปยอด, ยืนยัน |
| `/orders/[id]/pay` | QR PromptPay + นับถอยหลัง |
| `/account/orders`, `/account/orders/[id]` | ประวัติ/รายละเอียดคำสั่งซื้อ, เลขพัสดุ, ปุ่มรีวิว |
| `/account/addresses`, `/account/profile` | |
| `/login`, `/signup`, `/forgot-password` | Supabase Auth |

### หลังบ้าน (`/admin/*` — ตรวจ `is_admin()` ทั้งใน proxy/layout และ server action)
| Route | คำอธิบาย |
|---|---|
| `/admin` | Dashboard: ยอดขายวันนี้/7 วัน/30 วัน, จำนวนออเดอร์ตามสถานะ, สินค้าขายดี, สินค้าสต็อกใกล้หมด |
| `/admin/products` | CRUD สินค้า, รูป, variant, สต็อก |
| `/admin/categories` | CRUD หมวดหมู่ (ซ้อนกันได้) |
| `/admin/orders` | รายการ + กรองสถานะ; ใส่เลขพัสดุ → shipped, → delivered, ยกเลิก |
| `/admin/coupons` | CRUD คูปอง, ดูจำนวนใช้ |
| `/admin/reviews` | ซ่อน/แสดงรีวิว |
| `/admin/settings` | ค่าส่ง, เกณฑ์ส่งฟรี, เวลาจอง |

## 9. Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # server เท่านั้น (webhook)
OMISE_PUBLIC_KEY=
OMISE_SECRET_KEY=               # server เท่านั้น
```

## 10. ลำดับการพัฒนา (แนะนำ)

1. ตั้งค่า Supabase + migration schema + RLS + seed ข้อมูลตัวอย่าง
2. Auth (สมัคร/ล็อกอิน/ลืมรหัส) + profiles trigger
3. หน้าร้าน: หมวดหมู่, รายการสินค้า, รายละเอียด, ค้นหา
4. ตะกร้า + ที่อยู่
5. `create_order` + คูปอง + ค่าส่ง
6. Omise PromptPay + webhook + งานหมดเวลา
7. บัญชีลูกค้า: ประวัติคำสั่งซื้อ + รีวิว
8. หลังบ้าน: สินค้า → คำสั่งซื้อ → คูปอง → dashboard → ตั้งค่า

## 11. คำถามที่ยังเปิดอยู่

- ต้องออกใบกำกับภาษี / แสดง VAT ไหม?
- แจ้งเตือนลูกค้าทางอีเมลเมื่อจ่ายสำเร็จ/จัดส่งแล้วไหม? (ต้องมีบริการส่งอีเมล)
- รองรับภาษาเดียว (ไทย) หรือไทย/อังกฤษ?
