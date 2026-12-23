-- ข้อมูลตัวอย่างสำหรับพัฒนาและทดสอบเท่านั้น ห้ามใช้กับร้านจริง
-- รันซ้ำได้ ข้อมูลที่มีอยู่แล้วจะไม่ถูกเพิ่มซ้ำ

-- 1) หมวดหมู่
insert into public.categories (name, slug) values
  ('เสื้อผ้า', 'clothing'), ('กระเป๋า', 'bags'), ('ของใช้ในบ้าน', 'home'),
  ('เครื่องเขียน', 'stationery'), ('อุปกรณ์ไอที', 'gadgets')
on conflict (slug) do nothing;

-- 2) สินค้า 20 ชิ้น
insert into public.products (category_id, name, slug, description, price, stock)
select c.id, v.name, v.slug, v.description, v.price, v.stock
from (values
  ('clothing', 'เสื้อยืดคอกลม', 'basic-tshirt', 'ผ้าคอตตอน ใส่สบาย', 290.00, 50),
  ('clothing', 'เสื้อฮู้ด', 'hoodie', 'ผ้าหนานุ่ม มีกระเป๋าหน้า', 790.00, 20),
  ('clothing', 'เสื้อเชิ้ตลินิน', 'linen-shirt', 'ผ้าลินิน ระบายอากาศดี', 690.00, 25),
  ('clothing', 'กางเกงขาสั้น', 'shorts', 'เอวยางยืด มีกระเป๋าข้าง', 390.00, 35),
  ('clothing', 'หมวกแก๊ป', 'cap', 'ปรับขนาดได้', 320.00, 30),
  ('bags', 'กระเป๋าผ้า', 'tote-bag', 'ผ้าแคนวาส ใส่ A4 ได้', 250.00, 40),
  ('bags', 'เป้สะพายหลัง', 'backpack', 'มีช่องใส่โน้ตบุ๊ก', 1290.00, 15),
  ('bags', 'กระเป๋าคาดอก', 'sling-bag', 'ขนาดกะทัดรัด กันละอองน้ำ', 590.00, 22),
  ('bags', 'กระเป๋าสตางค์', 'wallet', 'มีช่องใส่บัตร 6 ช่อง', 450.00, 28),
  ('home', 'แก้วเซรามิก', 'ceramic-mug', 'ความจุ 350 มล.', 180.00, 60),
  ('home', 'หมอนอิง', 'cushion', 'ขนาด 45 x 45 ซม.', 350.00, 0),
  ('home', 'ผ้าห่มผืนบาง', 'throw-blanket', 'ขนาด 130 x 170 ซม.', 890.00, 12),
  ('home', 'เทียนหอม', 'scented-candle', 'กลิ่นลาเวนเดอร์ 200 กรัม', 420.00, 33),
  ('stationery', 'สมุดโน้ต A5', 'notebook-a5', 'กระดาษถนอมสายตา 160 หน้า', 120.00, 100),
  ('stationery', 'ปากกาเจล ชุด 5 สี', 'gel-pen-set', 'หัว 0.5 มม.', 95.00, 80),
  ('stationery', 'แพลนเนอร์รายสัปดาห์', 'weekly-planner', 'แบบไม่ระบุวันที่ ใช้ได้ทั้งปี', 260.00, 45),
  ('gadgets', 'เมาส์ไร้สาย', 'wireless-mouse', 'เชื่อมต่อผ่านตัวรับ USB', 490.00, 26),
  ('gadgets', 'สาย USB-C 1 เมตร', 'usb-c-cable', 'สายถัก ทนการหักงอ', 190.00, 70),
  ('gadgets', 'ขาตั้งโน้ตบุ๊ก', 'laptop-stand', 'อะลูมิเนียม พับเก็บได้', 750.00, 18),
  ('gadgets', 'ลำโพงบลูทูธ', 'bluetooth-speaker', 'ขนาดพกพา', 990.00, 5)
) as v(category_slug, name, slug, description, price, stock)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

-- 3) รูปแทนชั่วคราว
insert into public.product_images (product_id, image_url, alt_text)
select p.id, 'https://placehold.co/800x800/png?text=' || p.slug, p.name
from public.products p
where not exists (select 1 from public.product_images i where i.product_id = p.id);

-- 4) ผู้ใช้ทดสอบ: ตั้งรหัสผ่านสุ่มที่ไม่มีใครรู้ ต้องตั้งรหัสใหม่ก่อนจึงล็อกอินได้
--    แถวใน customers ถูกสร้างโดย trigger on_auth_user_created
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  v.email, extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
  v.app_meta::jsonb, jsonb_build_object('full_name', v.full_name), now(), now(), '', '', '', ''
from (values
  ('admin@example.com', 'ผู้ดูแลร้าน', '{"provider":"email","providers":["email"],"role":"admin"}'),
  ('customer@example.com', 'ลูกค้าทดสอบ', '{"provider":"email","providers":["email"]}')
) as v(email, full_name, app_meta)
where not exists (select 1 from auth.users u where u.email = v.email);

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id::text, u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  'email', now(), now(), now()
from auth.users u
where u.email in ('admin@example.com', 'customer@example.com')
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

-- 5) ออเดอร์ตัวอย่างครบ 5 สถานะ สร้างผ่านฟังก์ชันจริง ยอดรวมและสต็อกจึงถูกต้องตามระบบ
do $$
declare
  v_customer uuid := (select id from auth.users where email = 'customer@example.com');
  v_admin uuid := (select id from auth.users where email = 'admin@example.com');
  v_sample record;
  v_step public.order_status;
  v_order_id bigint;
  v_items jsonb;
begin
  if exists (select 1 from public.orders where customer_id = v_customer) then
    return;
  end if;

  for v_sample in
    select * from (values
      (1, '{"basic-tshirt":2,"tote-bag":1}'::jsonb, '{paid,shipped,completed}'::public.order_status[], interval '10 days'),
      (2, '{"backpack":1}'::jsonb, '{paid,shipped}'::public.order_status[], interval '4 days'),
      (3, '{"notebook-a5":3,"gel-pen-set":2}'::jsonb, '{paid}'::public.order_status[], interval '2 days'),
      (4, '{"laptop-stand":1}'::jsonb, '{cancelled}'::public.order_status[], interval '1 day'),
      (5, '{"ceramic-mug":4}'::jsonb, '{}'::public.order_status[], interval '1 hour')
    ) as s(n, items, steps, age)
    order by n
  loop
    select jsonb_agg(jsonb_build_object('product_id', p.id, 'quantity', i.value::integer))
    into v_items
    from jsonb_each_text(v_sample.items) i join public.products p on p.slug = i.key;

    perform set_config('request.jwt.claims',
      jsonb_build_object('sub', v_customer, 'role', 'authenticated')::text, true);
    v_order_id := public.create_order(v_items, 'ลูกค้าทดสอบ', '0800000000',
      '99/9 ถนนตัวอย่าง แขวงตัวอย่าง เขตตัวอย่าง กรุงเทพมหานคร 10000');

    perform set_config('request.jwt.claims',
      jsonb_build_object('sub', v_admin, 'role', 'authenticated',
        'app_metadata', jsonb_build_object('role', 'admin'))::text, true);
    foreach v_step in array v_sample.steps loop
      perform public.update_order_status(v_order_id, v_step);
    end loop;

    update public.orders set created_at = now() - v_sample.age where id = v_order_id;
  end loop;

  perform set_config('request.jwt.claims', '', true);
end;
$$;
