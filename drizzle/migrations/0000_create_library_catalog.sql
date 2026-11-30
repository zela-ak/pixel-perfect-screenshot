-- Roles
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users can read their own roles"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  tagline text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_sort_order_idx on public.categories (sort_order);
grant select on public.categories to anon;
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;

create policy "Anyone can read categories"
on public.categories for select to anon, authenticated using (true);
create policy "Admins can insert categories"
on public.categories for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update categories"
on public.categories for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete categories"
on public.categories for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create trigger categories_set_updated_at before update on public.categories
for each row execute function public.set_updated_at();

-- Books
create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  description text not null default '',
  cover_url text,
  category_id uuid references public.categories(id) on delete set null,
  price integer not null default 0 check (price >= 0),
  discount_price integer check (discount_price is null or discount_price >= 0),
  offer_ends_at timestamptz,
  is_featured boolean not null default false,
  is_recommended boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index books_category_id_idx on public.books (category_id);
create index books_published_idx on public.books (is_published, published_at desc);
grant select on public.books to anon;
grant select, insert, update, delete on public.books to authenticated;
grant all on public.books to service_role;
alter table public.books enable row level security;

create policy "Anyone can read published books"
on public.books for select to anon using (is_published);
create policy "Signed-in users read published books, admins read all"
on public.books for select to authenticated
using (is_published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert books"
on public.books for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update books"
on public.books for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete books"
on public.books for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create trigger books_set_updated_at before update on public.books
for each row execute function public.set_updated_at();

-- Digital book files (private: never readable by the public)
create table public.book_files (
  book_id uuid primary key references public.books(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  file_size bigint not null default 0,
  uploaded_at timestamptz not null default now()
);
grant select, insert, update, delete on public.book_files to authenticated;
grant all on public.book_files to service_role;
alter table public.book_files enable row level security;

create policy "Admins can read book files"
on public.book_files for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert book files"
on public.book_files for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update book files"
on public.book_files for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete book files"
on public.book_files for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

-- Storage access: covers are public to view, only admins write; book files are admin-only
create policy "Admins can upload covers"
on storage.objects for insert to authenticated
with check (bucket_id = 'covers' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update covers"
on storage.objects for update to authenticated
using (bucket_id = 'covers' and (select public.has_role((select auth.uid()), 'admin')))
with check (bucket_id = 'covers' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete covers"
on storage.objects for delete to authenticated
using (bucket_id = 'covers' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can read covers list"
on storage.objects for select to authenticated
using (bucket_id = 'covers' and (select public.has_role((select auth.uid()), 'admin')));

create policy "Admins can read book files storage"
on storage.objects for select to authenticated
using (bucket_id = 'book-files' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can upload book files storage"
on storage.objects for insert to authenticated
with check (bucket_id = 'book-files' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update book files storage"
on storage.objects for update to authenticated
using (bucket_id = 'book-files' and (select public.has_role((select auth.uid()), 'admin')))
with check (bucket_id = 'book-files' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete book files storage"
on storage.objects for delete to authenticated
using (bucket_id = 'book-files' and (select public.has_role((select auth.uid()), 'admin')));

-- Starting content
insert into public.categories (id, name, slug, tagline, sort_order) values
  ('10000000-0000-0000-0000-000000000001', 'Spiritual Books', 'spiritual', 'For the inner life and the long silence.', 1),
  ('10000000-0000-0000-0000-000000000002', 'Relationship Books', 'relationship', 'On love, family and the people beside us.', 2),
  ('10000000-0000-0000-0000-000000000003', 'Leadership Books', 'leadership', 'For those who carry others forward.', 3),
  ('10000000-0000-0000-0000-000000000004', 'Self-Discovery Books', 'self-discovery', 'Finding the person you are becoming.', 4);

insert into public.books (id, title, author, description, category_id, price, discount_price, offer_ends_at, is_featured, is_recommended, is_published, published_at) values
  ('20000000-0000-0000-0000-000000000001', 'The Quiet Altar', 'Neema Mwakyusa',
   'A slow, luminous guide to prayer in ordinary rooms. Across forty short meditations, Mwakyusa shows how stillness can be practised at a kitchen table, on a crowded bus, and in the minutes before sleep.',
   '10000000-0000-0000-0000-000000000001', 15000, null, null, true, true, true, now() - interval '2 days'),
  ('20000000-0000-0000-0000-000000000002', 'Rivers Before Dawn', 'Elias Sanga',
   'Morning reflections for seasons of waiting. Sanga writes for the reader who is still hoping, still asking, and still getting up early to listen.',
   '10000000-0000-0000-0000-000000000001', 12000, 9000, null, false, false, true, now() - interval '20 days'),
  ('20000000-0000-0000-0000-000000000003', 'Two Chairs by the Window', 'Grace Kimaro',
   'What keeps two people talking after twenty years? Kimaro gathers the small habits of lasting marriages into a warm, practical book about attention, repair and shared silence.',
   '10000000-0000-0000-0000-000000000002', 14000, null, null, true, false, true, now() - interval '5 days'),
  ('20000000-0000-0000-0000-000000000004', 'The Language We Keep', 'Daudi Mollel',
   'A book about the words families pass down, and the ones they never say. Mollel offers a gentle way to begin the conversations that have waited too long.',
   '10000000-0000-0000-0000-000000000002', 13000, 10000, null, false, true, true, now() - interval '34 days'),
  ('20000000-0000-0000-0000-000000000005', 'Lead From the Second Row', 'Joseph Mushi',
   'Leadership without the front seat. Mushi argues that the most durable influence is built by those who serve, listen and lift others before they are ever given a title.',
   '10000000-0000-0000-0000-000000000003', 18000, null, null, true, true, true, now() - interval '1 day'),
  ('20000000-0000-0000-0000-000000000006', 'The Weight of the Lantern', 'Asha Mbwambo',
   'On responsibility, burnout and the courage to keep a light for others. A candid field guide for anyone leading a team, a congregation or a household.',
   '10000000-0000-0000-0000-000000000003', 16000, 12500, null, false, false, true, now() - interval '48 days'),
  ('20000000-0000-0000-0000-000000000007', 'A Map With No Edges', 'Lulu Shirima',
   'You are not behind. Shirima invites readers to trade the fixed plan for an honest question, and to treat their twenties, forties or sixties as open country.',
   '10000000-0000-0000-0000-000000000004', 14500, null, null, false, true, true, now() - interval '9 days'),
  ('20000000-0000-0000-0000-000000000008', 'Becoming Unhurried', 'Baraka Lyimo',
   'A case for slowness in a restless age. Through stories from farms, workshops and long walks, Lyimo shows how unhurried people think more clearly and love more fully.',
   '10000000-0000-0000-0000-000000000004', 13500, null, null, false, false, true, now() - interval '14 days');
