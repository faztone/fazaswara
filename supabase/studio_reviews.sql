-- Jalankan di SQL Editor project Supabase FAZASWARA.
create table if not exists public.studio_reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 60),
  rating integer not null check (rating between 1 and 5),
  text text not null check (char_length(trim(text)) between 1 and 500),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.studio_reviews enable row level security;
revoke all on public.studio_reviews from anon, authenticated;
grant select on public.studio_reviews to anon, authenticated;
grant insert (name, rating, text) on public.studio_reviews to anon, authenticated;
drop policy if exists reviews_read_approved on public.studio_reviews;
create policy reviews_read_approved on public.studio_reviews for select
  to anon, authenticated using (approved = true);
drop policy if exists reviews_submit on public.studio_reviews;
create policy reviews_submit on public.studio_reviews for insert
  to anon, authenticated with check (approved = false);
