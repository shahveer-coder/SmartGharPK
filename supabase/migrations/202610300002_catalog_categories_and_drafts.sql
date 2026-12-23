begin;

insert into public.categories (name, slug, icon, description, image_url, is_active)
values
  ('Kitchen Gadgets', 'kitchen-gadgets', '🍳', 'Everyday kitchen helpers that save time and effort.', '/images/products/cat-kitchen.png', true),
  ('Home Essentials', 'home-essentials', '🏠', 'Smart little upgrades for a comfortable home.', '/images/products/cat-home.png', true),
  ('Storage Solutions', 'storage-solutions', '📦', 'Organise every corner, keep everything tidy.', '/images/products/cat-storage.png', true),
  ('Gift Items', 'gift-items', '🎁', 'Thoughtful gadgets that make perfect presents.', '/images/products/cat-gift.png', true),
  ('Bathroom & Hygiene', 'bathroom-hygiene', '🧼', 'Practical upgrades for cleaner, more comfortable bathrooms.', '/images/products/cat-bathroom.png', true),
  ('Laundry & Organization', 'laundry-organization', '🧺', 'Simple ways to keep laundry and everyday essentials organized.', '/images/products/cat-laundry.png', true)
on conflict (slug) do update set
  name = excluded.name,
  icon = excluded.icon,
  description = excluded.description,
  image_url = excluded.image_url,
  is_active = true;

update public.products set category = 'Bathroom & Hygiene'
where title = 'Automatic Soap Dispenser Touchless';

update public.products set category = 'Laundry & Organization'
where title in ('Foldable Clothes Drying Rack', '4-Tier Shoe Rack Organizer');

insert into public.products (
  title, short_description, full_description, category,
  original_price, sale_price, stock_quantity, image_url, image_gallery,
  key_features, tags, is_featured, is_active, rating, review_count
)
select
  'Cordless Spin Scrubber',
  'Draft listing — confirm supplier details before publishing.',
  'Draft listing. Confirm product specifications, price and stock before activating this product.',
  'Bathroom & Hygiene', 0, null, 0,
  '/images/products/spin-scrubber.png', '["/images/products/spin-scrubber.png"]'::jsonb,
  '[]'::jsonb, '[]'::jsonb, false, false, 0, 0
where not exists (select 1 from public.products where title = 'Cordless Spin Scrubber');

insert into public.products (
  title, short_description, full_description, category,
  original_price, sale_price, stock_quantity, image_url, image_gallery,
  key_features, tags, is_featured, is_active, rating, review_count
)
select
  'Foldable Laundry Basket',
  'Draft listing — confirm supplier details before publishing.',
  'Draft listing. Confirm product specifications, price and stock before activating this product.',
  'Laundry & Organization', 0, null, 0,
  '/images/products/laundry-basket.png', '["/images/products/laundry-basket.png"]'::jsonb,
  '[]'::jsonb, '[]'::jsonb, false, false, 0, 0
where not exists (select 1 from public.products where title = 'Foldable Laundry Basket');

update public.categories c
set product_count = (select count(*) from public.products p where p.category = c.name and p.is_active)
where c.slug in ('kitchen-gadgets', 'home-essentials', 'storage-solutions', 'gift-items', 'bathroom-hygiene', 'laundry-organization');

commit;
