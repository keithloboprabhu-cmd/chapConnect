-- Chap Connect — group board posts
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- Until this table exists, posts on a group's board stay in each browser's
-- localStorage (see src/utils/groupPostsStore.js).

create table if not exists public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id text not null,
  author_id text not null,
  author_name text,
  author_year int,
  author_avatar text,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists group_posts_group_idx on public.group_posts (group_id, created_at desc);

-- Signed-in Chaps can read every group's posts, post as themselves, and
-- delete their own posts.
grant select, insert, delete on public.group_posts to authenticated;
alter table public.group_posts enable row level security;

drop policy if exists "read group posts" on public.group_posts;
create policy "read group posts" on public.group_posts for select to authenticated using (true);

drop policy if exists "post as yourself" on public.group_posts;
create policy "post as yourself" on public.group_posts for insert to authenticated with check (author_id = auth.uid()::text);

drop policy if exists "delete your own posts" on public.group_posts;
create policy "delete your own posts" on public.group_posts for delete to authenticated using (author_id = auth.uid()::text);
