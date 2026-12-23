alter table public.settings
  add column if not exists storefront_features jsonb not null default '{"announcement_bar":true,"trust_strip":true,"categories":true,"featured_products":true,"coupon_offer":true,"benefits":true,"best_sellers":true,"reviews":true,"instagram":true,"newsletter":true}'::jsonb;
