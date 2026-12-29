-- HappyCheon 카드뉴스: Supabase 대시보드 > SQL Editor 에 붙여넣고 Run 을 누르세요.
-- 로그인한 사람은 자기 작업만 보고 고칠 수 있습니다. 여러 번 실행해도 괜찮습니다.

create table if not exists public.cardnews_projects (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,60}$'),
  name text not null default '' check (char_length(name) <= 200),
  cards int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.cardnews_projects enable row level security;
revoke all on public.cardnews_projects from anon;
grant select, insert, update, delete on public.cardnews_projects to authenticated;

drop policy if exists "own cardnews projects" on public.cardnews_projects;
create policy "own cardnews projects" on public.cardnews_projects
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 작업 내용과 사진은 비공개 저장소에 파일 하나로 들어갑니다 (작업당 최대 50MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cardnews', 'cardnews', false, 52428800, array['application/json'])
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/json'];

drop policy if exists "own cardnews files" on storage.objects;
create policy "own cardnews files" on storage.objects
  for all to authenticated
  using (bucket_id = 'cardnews' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'cardnews' and (storage.foldername(name))[1] = (select auth.uid())::text);
