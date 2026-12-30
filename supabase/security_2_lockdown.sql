-- Chap Connect — security, part 2 of 2: lockdown
--
-- Run ONLY after security_1_functions.sql has run, anonymous sign-ins are on,
-- and the app version that uses those functions is deployed. Running it
-- against the old app breaks the old app.
--
-- What it does, for every Chap Connect table:
--   * turns on row-level security and drops every existing policy (including
--     the old "anon can do anything" prototype policies in crm_setup.sql);
--   * takes away all access from the anon role: every visitor, guests
--     included, now has a real (possibly anonymous) account;
--   * grants signed-in members only what the app needs, as below.
--
-- Tested on a local copy of Supabase's Postgres (see SECURITY.md), never on the
-- real project. Test on staging first.

do $$
declare
  t text;
  pol record;
begin
  foreach t in array array[
    'user_profiles', 'work_experiences', 'group_memberships', 'chap_questions', 'email_outbox',
    'relay_messages', 'board_posts', 'group_posts', 'donations', 'crm_notes', 'crm_tags',
    'mentors', 'student_matches'
  ] loop
    continue when to_regclass('public.' || t) is null;
    execute format('alter table public.%I enable row level security', t);
    for pol in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', pol.policyname, t);
    end loop;
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Profiles: you read and write your own row; admins read and edit all.
-- Everyone else sees profiles only through directory_profiles(), which strips
-- contact details, and contact_for(), which checks who may see them.
grant select, insert, update, delete on public.user_profiles to authenticated;
create policy profiles_select on public.user_profiles for select to authenticated
  using (user_id::text = auth.uid()::text or public.is_admin());
create policy profiles_insert on public.user_profiles for insert to authenticated
  with check (user_id::text = auth.uid()::text);
create policy profiles_update on public.user_profiles for update to authenticated
  using (user_id::text = auth.uid()::text or public.is_admin())
  with check (user_id::text = auth.uid()::text or public.is_admin());
create policy profiles_delete on public.user_profiles for delete to authenticated
  using (user_id::text = auth.uid()::text or public.is_admin());

-- Jobs and group memberships: yours only. The app shows other people's from
-- directory_profiles(), which leaves students out; these tables don't.
grant select, insert, update, delete on public.work_experiences to authenticated;
create policy jobs_select on public.work_experiences for select to authenticated
  using (user_id = any(public.my_ids()) or public.is_admin());
create policy jobs_write on public.work_experiences for all to authenticated
  using (user_id = any(public.my_ids())) with check (user_id = any(public.my_ids()));

grant select, insert, delete on public.group_memberships to authenticated;
create policy memberships_select on public.group_memberships for select to authenticated
  using (user_id = any(public.my_ids()) or public.is_admin());
create policy memberships_insert on public.group_memberships for insert to authenticated
  with check (user_id = any(public.my_ids()));
create policy memberships_delete on public.group_memberships for delete to authenticated
  using (user_id = any(public.my_ids()));

-- Group posts: members read; you post as yourself and delete your own posts.
grant select, insert, delete on public.group_posts to authenticated;
create policy group_posts_select on public.group_posts for select to authenticated using (true);
create policy group_posts_insert on public.group_posts for insert to authenticated
  with check (author_id = any(public.my_ids()));
create policy group_posts_delete on public.group_posts for delete to authenticated
  using (author_id = any(public.my_ids()) or public.is_admin());

-- News board: members read; admins write.
grant select, insert, update, delete on public.board_posts to authenticated;
create policy board_select on public.board_posts for select to authenticated using (true);
create policy board_admin on public.board_posts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Messages sent before part 1 ran still hold both people's email addresses.
-- Blank them: they're on the profiles, and contact_for() decides who sees them.
update public.relay_messages set sender_email = null, recipient_email = null, obscured_email = null
  where coalesce(sender_email, recipient_email, obscured_email) is not null;

-- Messages: only the two people in it (and admins) can read one. You send as
-- yourself. Replies go through reply_to_message(); no direct edits.
grant select, insert on public.relay_messages to authenticated;
create policy messages_select on public.relay_messages for select to authenticated
  using (sender_id = any(public.my_ids()) or recipient_id = any(public.my_ids()) or public.is_admin());
create policy messages_insert on public.relay_messages for insert to authenticated
  with check (sender_id = any(public.my_ids()));

-- Questions: no direct reads, because a row's asker_id would match the
-- asker's profile in the directory, and most people ask anonymously. Members
-- read through visible_questions() and change questions only through the
-- functions in part 1. You can insert a question as yourself, and it starts
-- empty: no answers, no connections, at most three alumni.
grant insert on public.chap_questions to authenticated;
create policy questions_insert on public.chap_questions for insert to authenticated
  with check (asker_id = any(public.my_ids()));
create policy questions_admin_read on public.chap_questions for select to authenticated
  using (public.is_admin());
grant select on public.chap_questions to authenticated; -- rows only for admins, by the policy above

create or replace function public.new_question_starts_empty()
returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    new.answers := '[]'::jsonb;
    new.connect_with := '{}';
    new.routed_to := coalesce(new.routed_to[1:3], '{}');
    new.created_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists trg_new_question_starts_empty on public.chap_questions;
create trigger trg_new_question_starts_empty before insert on public.chap_questions
  for each row execute function public.new_question_starts_empty();

-- Email queue: filled by a trigger; only admins (and the sending job, which
-- uses the service role) can see it.
grant select on public.email_outbox to authenticated;
create policy outbox_admin on public.email_outbox for select to authenticated using (public.is_admin());

-- Optional tables.
do $$
declare cols text;
begin
  -- The imported alumni list. Members may read only the columns the app uses,
  -- in case the table also holds an email, phone number or notes.
  if to_regclass('public.mentors') is not null then
    select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns
      where table_schema = 'public' and table_name = 'mentors' and column_name in
        ('id', 'name', 'grad_year', 'college', 'education', 'first_grad_education', 'second_grad_education',
         'current_position', 'location', 'role', 'match_count');
    execute format('grant select (%s) on public.mentors to authenticated', cols);
    grant insert, update, delete on public.mentors to authenticated;
    create policy mentors_select on public.mentors for select to authenticated using (true);
    create policy mentors_admin on public.mentors for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
  if to_regclass('public.student_matches') is not null then
    grant select, insert, update, delete on public.student_matches to authenticated;
    create policy matches_own on public.student_matches for all to authenticated
      using (user_id::text = auth.uid()::text or public.is_admin())
      with check (user_id::text = auth.uid()::text);
  end if;
  -- CRM: donations, notes and tags are for admins only.
  if to_regclass('public.donations') is not null then
    grant select, insert, update, delete on public.donations to authenticated;
    create policy donations_admin on public.donations for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
  if to_regclass('public.crm_notes') is not null then
    grant select, insert, update, delete on public.crm_notes to authenticated;
    create policy crm_notes_admin on public.crm_notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
  if to_regclass('public.crm_tags') is not null then
    grant select, insert, update, delete on public.crm_tags to authenticated;
    create policy crm_tags_admin on public.crm_tags for all to authenticated using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

-- Checks to run on staging afterwards (also re-run the checks at the end of
-- part 1: its functions now run with row security on):
--   * With only the anon key and no session: every table returns an error or no rows.
--   * As member A: select * from user_profiles returns only A's row;
--     select * from relay_messages shows only A's messages; select * from donations returns nothing.
--   * As member A: update chap_questions set answers = '[]' where id = '<B's question>' fails.
--   * As an admin: the CRM loads donations, notes and every profile.
