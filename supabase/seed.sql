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
