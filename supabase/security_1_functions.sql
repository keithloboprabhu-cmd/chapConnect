-- Chap Connect — security, part 1 of 2: functions and triggers (additive)
--
-- Run order (see supabase/SECURITY.md):
--   0. alumni_platform.sql, board_setup.sql, group_posts_setup.sql (and
--      crm_setup.sql if you use the CRM) must already have run.
--   1. THIS FILE. Additive: functions, triggers and a column; safe to re-run.
--      The current app keeps working. Its triggers only blank contact details
--      in new message and question rows (email addresses never belong there).
--   2. Turn on Authentication → Sign In / Providers → "Allow anonymous sign-ins".
--   3. Deploy the app version that uses these functions.
--   4. security_2_lockdown.sql, which turns the protections on.
--
-- Nothing here was run against a real database when it was written. Run it on
-- a staging project first and work through the checks at the end.
--
-- Identity. Every visitor has a real Supabase account: Google, or an anonymous
-- account the app creates per browser. auth.uid() is that account. A member's
-- rows carry either that uid (user_id, asker_id, author_id, sender_id) or
-- their user_profiles.id (routed_to, answers[].alumId, recipient_id), so
-- my_ids() returns both.

-- Helpers ------------------------------------------------------------------

alter table public.user_profiles add column if not exists is_admin boolean not null default false;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_profiles p
    where p.user_id::text = auth.uid()::text and p.is_admin = true
  );
$$;

create or replace function public.my_ids()
returns text[] language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then array[]::text[] else
    array[auth.uid()::text] || coalesce(
      (select array_agg(p.id::text) from public.user_profiles p where p.user_id::text = auth.uid()::text),
      array[]::text[])
  end;
$$;

-- Profile details are JSON text in post_grad_program; old rows may hold plain text.
create or replace function public.safe_jsonb(t text)
returns jsonb language plpgsql immutable as $$
begin
  return t::jsonb;
exception when others then
  return null;
end;
$$;

-- The profile details other members may see: contact details, mailing
-- address, age range and consents removed.
create or replace function public.public_meta(t text)
returns text language sql immutable as $$
  select case
    when public.safe_jsonb(t) is null or jsonb_typeof(public.safe_jsonb(t)) <> 'object' then t
    else (public.safe_jsonb(t) - 'contactInfo' - 'contactPlatform' - 'mailingAddress' - 'email'
          - 'ageBand' - 'termsAcceptedAt' - 'newsletterConsent')::text
  end;
$$;

-- No one but an admin can make anyone an admin, by update or by insert. The
-- SQL editor (no request role) can, which is how the first admin is set:
--   update public.user_profiles set is_admin = true where user_id = '<auth uid>';
create or replace function public.guard_is_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.is_admin := false;
    elsif new.is_admin is distinct from old.is_admin then
      raise exception 'Not authorized to change is_admin';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_prevent_is_admin_escalation on public.user_profiles;
drop trigger if exists trg_guard_is_admin on public.user_profiles;
create trigger trg_guard_is_admin before insert or update on public.user_profiles
  for each row execute function public.guard_is_admin();

-- The directory ------------------------------------------------------------
-- Every profile, as JSON, without email, mailing address, the admin flag or
-- the private details in post_grad_program. One array, so PostgREST's row cap
-- doesn't apply.
create or replace function public.directory_profiles()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then '[]'::jsonb else coalesce((
    select jsonb_agg(
      (to_jsonb(p) - 'email' - 'mailing_address' - 'is_admin')
      || jsonb_build_object('post_grad_program', public.public_meta(p.post_grad_program::text))
    )
    from public.user_profiles p
  ), '[]'::jsonb) end;
$$;

-- Contact details ----------------------------------------------------------
-- A member's email and preferred contact, only for: themselves, admins, and
-- members they've exchanged a replied-to message with, or connected with
-- through an answer (the alum offered and the asker said yes).
create or replace function public.contact_for(target text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  me text[] := public.my_ids();
  t public.user_profiles%rowtype;
  theirs text[];
  meta jsonb;
  ok boolean;
begin
  if auth.uid() is null then return null; end if;
  select * into t from public.user_profiles p
    where p.id::text = target or p.user_id::text = target
    order by p.created_at desc nulls last limit 1;
  if not found then return null; end if;
  theirs := array[t.id::text, t.user_id::text];

  ok := public.is_admin() or t.user_id::text = auth.uid()::text
    or exists (
      select 1 from public.relay_messages r
      where r.reply_status = 'replied'
        and ((r.sender_id = any(me) and r.recipient_id = any(theirs))
          or (r.recipient_id = any(me) and r.sender_id = any(theirs))))
    or exists (
      select 1 from public.chap_questions q, jsonb_array_elements(q.answers) a
      where coalesce((a->>'openToConnect')::boolean, false)
        and (a->>'alumId') = any(q.connect_with)
        and ((q.asker_id = any(me) and (a->>'alumId') = any(theirs))
          or (q.asker_id = any(theirs) and (a->>'alumId') = any(me))));
  if not ok then return null; end if;

  meta := public.safe_jsonb(t.post_grad_program::text);
  return jsonb_build_object(
    'email', t.email,
    'contactPlatform', meta->>'contactPlatform',
    'contactInfo', meta->>'contactInfo');
end;
$$;

-- Messages -----------------------------------------------------------------
-- Emails never sit in message rows (contact_for decides who sees them), and a
-- message always starts unanswered: only its recipient can mark it replied.
create or replace function public.scrub_relay_message()
returns trigger language plpgsql as $$
begin
  new.sender_email := null;
  new.recipient_email := null;
  new.obscured_email := null;
  if tg_op = 'INSERT' then
    new.reply_status := 'pending';
    new.reply_text := null;
    new.replied_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_scrub_relay_message on public.relay_messages;
create trigger trg_scrub_relay_message before insert or update on public.relay_messages
  for each row execute function public.scrub_relay_message();

create or replace function public.reply_to_message(p_id text, p_text text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.relay_messages
     set reply_status = 'replied', reply_text = left(p_text, 5000), replied_at = now()
   where id = p_id and recipient_id = any(public.my_ids());
  if not found then raise exception 'Only the recipient can reply to this message'; end if;
end;
$$;

-- Ask a Chap ---------------------------------------------------------------
-- Rows never carry contact details. (Part 2 adds the rule that a new question
-- starts empty; adding it here would wipe answers saved by the old app.)
-- After part 2, every change goes through the functions below, so no one can
-- rewrite someone else's answer, and questions are read through
-- visible_questions(), which hides who asked from everyone but the asker:
-- an asker's id would otherwise match their profile in the directory.
create or replace function public.scrub_question()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p public.user_profiles%rowtype;
  who text;
  age text;
  named boolean;
begin
  new.asker_email := null;
  new.answers := coalesce((select jsonb_agg(a - 'alumContact') from jsonb_array_elements(new.answers) a), '[]'::jsonb);
  -- Questions for current students are always public and never sent to a
  -- particular student: every student sees them. An adult can't pick out a
  -- minor, or tell from who was asked which one answered.
  if new.tags->>'audience' = 'students' then
    new.tags := (new.tags - 'why' - 'passed') || '{"public": true}'::jsonb;
    new.routed_to := '{}';
  end if;
  -- Who asked, written here so nobody can post under someone else's name. The
  -- name appears only if the asker turned "Remain anonymous" off, and never
  -- for a member under 18 (a student with no age on file counts as under 18).
  if tg_op = 'INSERT' then
    select * into p from public.user_profiles u
      where u.user_id::text = new.asker_id or u.id::text = new.asker_id
      order by u.created_at desc nulls last limit 1;
    who := coalesce('Class of ' || p.grad_year::text, 'Westlake') || case when p.flow_type = 'student' then ' student' else ' grad' end;
    age := public.safe_jsonb(p.post_grad_program::text)->>'ageBand';
    named := coalesce(new.tags->>'anonymous', 'true') = 'false'
      and nullif(trim(coalesce(p.name, '')), '') is not null
      and coalesce(age = '18+', p.flow_type is distinct from 'student');
    new.asker_label := case when named then trim(p.name) || ', ' || who else who end;
    new.tags := jsonb_set(new.tags, '{anonymous}', to_jsonb(not named));
  else
    new.asker_label := old.asker_label;
    new.tags := jsonb_set(new.tags, '{anonymous}', coalesce(old.tags->'anonymous', 'true'::jsonb));
  end if;
  return new;
end;
$$;
drop trigger if exists trg_scrub_question on public.chap_questions;
create trigger trg_scrub_question before insert or update on public.chap_questions
  for each row execute function public.scrub_question();

create or replace function public.my_profile()
returns public.user_profiles language sql stable security definer set search_path = public as $$
  select * from public.user_profiles where user_id::text = auth.uid()::text
  order by created_at desc nulls last limit 1;
$$;

-- A question as members may see it: no asker email, and the asker's id only
-- for the asker. A student's id would match their name in the directory, so
-- everyone else sees the random key stored with their answer instead (not a
-- hash of the id: anyone could recompute that).
create or replace function public.question_out(q public.chap_questions)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  mine text[] := public.my_ids();
  o jsonb := to_jsonb(q) - 'asker_email';
begin
  if not coalesce(q.asker_id = any(mine), false) then o := o - 'asker_id'; end if;
  o := jsonb_set(o, '{answers}', coalesce((
    select jsonb_agg(case when coalesce((a->>'student')::boolean, false) and not coalesce(a->>'alumId' = any(mine), false)
      then jsonb_set(a, '{alumId}', to_jsonb(coalesce(a->>'key', 'student'))) else a end)
    from jsonb_array_elements(q.answers) a), '[]'::jsonb));
  return o;
end;
$$;

-- Every question you may read: shared ones, your own, ones sent to you. A
-- private question sent to a student is not shown to them, whoever sent it.
create or replace function public.visible_questions()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then '[]'::jsonb else coalesce((
    select jsonb_agg(public.question_out(q) order by q.created_at desc)
    from public.chap_questions q
    where coalesce(q.tags->>'public', 'true') <> 'false'
       or q.asker_id = any(public.my_ids())
       or (q.routed_to && public.my_ids() and coalesce((public.my_profile()).flow_type, '') <> 'student')
       or public.is_admin()
  ), '[]'::jsonb) end;
$$;

-- The asker's contact details, for an alum the asker chose to connect with.
create or replace function public.asker_contact(p_question text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare q public.chap_questions%rowtype;
begin
  select * into q from public.chap_questions where id = p_question;
  if not found then return null; end if;
  if not exists (
    select 1 from jsonb_array_elements(q.answers) a
    where (a->>'alumId') = any(public.my_ids())
      and coalesce((a->>'openToConnect')::boolean, false)
      and (a->>'alumId') = any(q.connect_with)
  ) then return null; end if;
  return public.contact_for(q.asker_id);
end;
$$;

create or replace function public.answer_question(p_id text, p_text text, p_open boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me public.user_profiles%rowtype := public.my_profile();
  q public.chap_questions%rowtype;
  meta jsonb;
  ans jsonb;
  is_student boolean := coalesce(me.flow_type = 'student', false);
begin
  if me.id is null then raise exception 'Finish your profile first'; end if;
  if length(trim(coalesce(p_text, ''))) = 0 or length(p_text) > 5000 then raise exception 'An answer must be 1 to 5000 characters'; end if;
  select * into q from public.chap_questions where id = p_id for update;
  if not found then raise exception 'Question not found'; end if;
  if q.asker_id = any(public.my_ids()) then raise exception 'You cannot answer your own question'; end if;
  if not (me.id::text = any(q.routed_to) or coalesce(q.tags->>'public', 'true') <> 'false') then
    raise exception 'This question was not sent to you';
  end if;
  -- Alumni can answer anything they can see. Students can answer public
  -- questions about Westlake, by class year only and with no offer to connect.
  if is_student and (coalesce(q.tags->>'audience', '') not in ('students', 'westlake') or coalesce(q.tags->>'public', 'true') = 'false') then
    raise exception 'Only alumni can answer this one';
  end if;
  meta := public.safe_jsonb(me.post_grad_program::text);
  ans := jsonb_build_object(
    'alumId', me.id::text, 'alumName', me.name, 'alumClass', me.grad_year,
    'alumRole', nullif(concat_ws(' at ', nullif(me.career, ''), nullif(me.company, '')), ''),
    'alumAvatar', coalesce(meta->>'avatar', ''), 'text', trim(p_text),
    'openToConnect', coalesce(p_open, false), 'at', now());
  if is_student then
    ans := jsonb_build_object('alumId', me.id::text, 'student', true, 'key', gen_random_uuid()::text,
      'alumName', coalesce('Class of ' || me.grad_year::text || ' student', 'Westlake student'),
      'alumClass', me.grad_year, 'text', trim(p_text), 'openToConnect', false, 'at', now());
  end if;
  update public.chap_questions
     set answers = coalesce((select jsonb_agg(a) from jsonb_array_elements(q.answers) a where a->>'alumId' <> me.id::text), '[]'::jsonb)
                   || jsonb_build_array(ans)
   where id = p_id returning * into q;
  return public.question_out(q);
end;
$$;

-- A routed alum passes; the app picks who gets it next (p_next may be null).
create or replace function public.pass_question(p_id text, p_next text, p_why jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  mine text[] := public.my_ids();
  q public.chap_questions%rowtype;
  why jsonb;
begin
  select * into q from public.chap_questions where id = p_id for update;
  if not found or not (q.routed_to && mine) then raise exception 'This question was not sent to you'; end if;
  why := coalesce(q.tags->'why', '{}'::jsonb);
  why := why - mine;
  if p_next is not null and not (p_next = any(q.routed_to)) and not (p_next = any(mine)) and p_next <> q.asker_id then
    why := why || jsonb_build_object(p_next, coalesce(p_why, '[]'::jsonb));
  else
    p_next := null;
  end if;
  update public.chap_questions set
    routed_to = array(select x from unnest(q.routed_to) x where x <> all(mine)) || case when p_next is null then '{}'::text[] else array[p_next] end,
    tags = jsonb_set(jsonb_set(q.tags, '{why}', why), '{passed}',
             coalesce(q.tags->'passed', '[]'::jsonb) || to_jsonb(array(select x from unnest(mine) x where x = any(q.routed_to))))
  where id = p_id returning * into q;
  return public.question_out(q);
end;
$$;

-- Unanswered after three days: up to two more alumni, once. Anyone signed in
-- can trigger it; the rules here decide whether it happens.
create or replace function public.widen_question(p_id text, p_more text[], p_why jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  q public.chap_questions%rowtype;
  more text[];
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into q from public.chap_questions where id = p_id for update;
  if not found then raise exception 'Question not found'; end if;
  if jsonb_array_length(q.answers) > 0 or q.created_at > now() - interval '72 hours'
     or coalesce((q.tags->>'wave')::int, 1) >= 2 then
    return public.question_out(q);
  end if;
  more := array(select x from unnest(p_more) x
                where x <> all(q.routed_to) and x <> q.asker_id
                  and x <> all(array(select jsonb_array_elements_text(coalesce(q.tags->'passed', '[]'::jsonb)))))
          ;
  more := more[1:2];
  update public.chap_questions set
    routed_to = q.routed_to || coalesce(more, '{}'),
    tags = jsonb_set(jsonb_set(q.tags, '{wave}', '2'), '{why}',
             coalesce(q.tags->'why', '{}'::jsonb) || coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(p_why, '{}'::jsonb)) e(k, v) where k = any(more)), '{}'::jsonb))
  where id = p_id returning * into q;
  return public.question_out(q);
end;
$$;

create or replace function public.mark_helpful(p_id text, p_alum text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare q public.chap_questions%rowtype;
begin
  select * into q from public.chap_questions where id = p_id for update;
  if not found or not (q.asker_id = any(public.my_ids())) then raise exception 'Only the asker can do that'; end if;
  update public.chap_questions set answers = coalesce((
    select jsonb_agg(case when a->>'alumId' = p_alum
        or (coalesce((a->>'student')::boolean, false) and a->>'key' = p_alum)
      then jsonb_set(a, '{helpful}', to_jsonb(not coalesce((a->>'helpful')::boolean, false))) else a end)
    from jsonb_array_elements(q.answers) a), '[]'::jsonb)
  where id = p_id returning * into q;
  return public.question_out(q);
end;
$$;

create or replace function public.accept_connect(p_id text, p_alum text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare q public.chap_questions%rowtype;
begin
  select * into q from public.chap_questions where id = p_id for update;
  if not found or not (q.asker_id = any(public.my_ids())) then raise exception 'Only the asker can do that'; end if;
  if not exists (select 1 from jsonb_array_elements(q.answers) a where a->>'alumId' = p_alum and coalesce((a->>'openToConnect')::boolean, false)) then
    raise exception 'That alum has not offered to connect';
  end if;
  update public.chap_questions set connect_with = array(select distinct x from unnest(q.connect_with || array[p_alum]) x)
  where id = p_id returning * into q;
  return public.question_out(q);
end;
$$;

-- Question emails ----------------------------------------------------------
-- Queued here, on the server, because the app never sees alumni's emails.
-- Only alumni who said yes to students reaching out; at most one email per
-- alum per day (later questions that day join it). Sending is a separate job.
create or replace function public.enqueue_question_emails()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  rid text;
  p public.user_profiles%rowtype;
  meta jsonb;
  pending public.email_outbox%rowtype;
  item jsonb;
begin
  for rid in
    select unnest(new.routed_to)
    except
    select unnest(case when tg_op = 'UPDATE' then old.routed_to else '{}'::text[] end)
  loop
    select * into p from public.user_profiles where id::text = rid or user_id::text = rid limit 1;
    continue when not found or p.flow_type = 'student'; -- students see questions in the app only
    meta := public.safe_jsonb(p.post_grad_program::text);
    continue when not coalesce((meta->>'contactConsent')::boolean, false);
    continue when p.email is null or position('@' in p.email) = 0;
    -- No more than three questions a week by email.
    continue when (select coalesce(sum(jsonb_array_length(o.items)), 0) from public.email_outbox o
                   where o.to_email = p.email and o.created_at > now() - interval '7 days') >= 3;
    item := jsonb_build_object('questionId', new.id, 'question', new.question);
    select * into pending from public.email_outbox
      where to_email = p.email and sent_at is null and created_at > now() - interval '1 day'
      order by created_at desc limit 1;
    if found then
      if not exists (select 1 from jsonb_array_elements(pending.items) i where i->>'questionId' = new.id) then
        update public.email_outbox
           set items = items || jsonb_build_array(item),
               subject = (jsonb_array_length(items) + 1)::text || ' questions from Westlake Chaps'
         where id = pending.id;
      end if;
    else
      insert into public.email_outbox (id, to_email, alum_id, subject, body, items)
      values (gen_random_uuid()::text, p.email, rid, 'A Westlake Chap has a question for you', '', jsonb_build_array(item));
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists trg_enqueue_question_emails on public.chap_questions;
create trigger trg_enqueue_question_emails after insert or update of routed_to on public.chap_questions
  for each row execute function public.enqueue_question_emails();

-- Your data ----------------------------------------------------------------

-- Runs a statement only if every table it names exists (some setup files are optional).
create or replace function public.exec_if_tables(tables text[], stmt text, ids text[])
returns void language plpgsql security definer set search_path = public as $$
declare t text;
begin
  foreach t in array tables loop
    if to_regclass('public.' || t) is null then return; end if;
  end loop;
  execute stmt using ids;
end;
$$;
revoke all on function public.exec_if_tables(text[], text, text[]) from public, anon, authenticated;

-- Everything we hold about you, as one JSON document.
create or replace function public.export_my_data()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare ids text[] := public.my_ids();
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  return jsonb_build_object(
    'exportedAt', now(),
    'profile', (select jsonb_agg(to_jsonb(p) - 'is_admin') from public.user_profiles p where p.user_id::text = auth.uid()::text),
    'jobs', (select jsonb_agg(to_jsonb(w)) from public.work_experiences w where w.user_id = any(ids)),
    'groups', (select jsonb_agg(to_jsonb(g)) from public.group_memberships g where g.user_id = any(ids)),
    'groupPosts', (select jsonb_agg(to_jsonb(g)) from public.group_posts g where g.author_id = any(ids)),
    'messages', (select jsonb_agg(to_jsonb(r) - 'sender_email' - 'recipient_email') from public.relay_messages r where r.sender_id = any(ids) or r.recipient_id = any(ids)),
    'questionsAsked', (select jsonb_agg(to_jsonb(q) - 'asker_email') from public.chap_questions q where q.asker_id = any(ids)),
    'answersGiven', (select jsonb_agg(jsonb_build_object('question', q.question, 'answer', a)) from public.chap_questions q, jsonb_array_elements(q.answers) a where a->>'alumId' = any(ids))
  );
end;
$$;

-- Deletes your account and everything tied to it. Answers you gave to other
-- people's questions stay, with your name, class, job and picture removed.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  ids text[] := public.my_ids();
  crm_ids text[];
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  crm_ids := array(select 'a-' || x from unnest(ids) x);

  update public.chap_questions q set
    answers = coalesce((select jsonb_agg(case when a->>'alumId' = any(ids)
        then jsonb_build_object('alumId', 'deleted', 'alumName', case when a->>'student' = 'true' then 'A Westlake student' else 'A Westlake alum' end, 'text', a->'text',
                                'helpful', a->'helpful', 'at', a->'at', 'openToConnect', false)
        else a end) from jsonb_array_elements(q.answers) a), '[]'::jsonb),
    routed_to = array(select x from unnest(q.routed_to) x where x <> all(ids)),
    connect_with = array(select x from unnest(q.connect_with) x where x <> all(ids))
  where q.routed_to && ids or q.connect_with && ids
     or exists (select 1 from jsonb_array_elements(q.answers) a where a->>'alumId' = any(ids));

  delete from public.chap_questions where asker_id = any(ids);
  delete from public.relay_messages where sender_id = any(ids) or recipient_id = any(ids);
  delete from public.group_posts where author_id = any(ids);
  delete from public.group_memberships where user_id = any(ids);
  delete from public.work_experiences where user_id = any(ids);
  delete from public.email_outbox where alum_id = any(ids);
  perform public.exec_if_tables(array['student_matches'], 'delete from public.student_matches where user_id::text = any($1)', ids);
  perform public.exec_if_tables(array['crm_notes'], 'delete from public.crm_notes where contact_id = any($1)', crm_ids);
  perform public.exec_if_tables(array['crm_tags'], 'delete from public.crm_tags where contact_id = any($1)', crm_ids);
  -- Donation records may need keeping for the recipient's accounts; they lose the link to you.
  perform public.exec_if_tables(array['donations'], 'update public.donations set contact_id = null, contact_name = ''Deleted member'' where contact_id = any($1)', crm_ids);
  delete from public.user_profiles where user_id::text = auth.uid()::text;
  delete from auth.users where id = auth.uid();
end;
$$;

-- Who can call what ---------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'is_admin()', 'my_ids()', 'my_profile()', 'directory_profiles()', 'contact_for(text)',
    'question_out(public.chap_questions)', 'visible_questions()', 'asker_contact(text)',
    'reply_to_message(text, text)', 'answer_question(text, text, boolean)', 'pass_question(text, text, jsonb)',
    'widen_question(text, text[], jsonb)', 'mark_helpful(text, text)', 'accept_connect(text, text)',
    'export_my_data()', 'delete_my_account()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Checks to run on staging (as two different signed-in test users, A and B):
--   select public.directory_profiles();          -- no "email", "mailing_address", contactInfo
--   select public.contact_for('<B profile id>'); -- null until A and B have a replied message
--   select public.answer_question('<q id>', 'hi', true);  -- fails for students and for the asker
--   select public.export_my_data();
--   select public.delete_my_account();           -- then confirm A's rows and auth user are gone
