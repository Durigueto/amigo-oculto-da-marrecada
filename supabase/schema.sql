-- Amigo Oculto da Marrecada — Schema & Security Reference (Supabase PostgreSQL)
-- Applied via Supabase migrations on project qgnsyotulsjabjhbmpbp (sa-east-1)

create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function public.request_header(header_name text)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    nullif(
      (pg_catalog.current_setting('request.headers', true)::jsonb ->> pg_catalog.lower(header_name)),
      ''
    ),
    nullif(
      pg_catalog.current_setting('app.' || pg_catalog.replace(pg_catalog.lower(header_name), '-', '_'), true),
      ''
    )
  );
$$;

create or replace function public.sha256_hex(raw_value text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    when raw_value is null or raw_value = '' then null
    else pg_catalog.encode(extensions.digest(raw_value, 'sha256'), 'hex')
  end;
$$;

create or replace function public.request_token_hash(header_name text)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select public.sha256_hex(public.request_header(header_name));
$$;

-- Tables: draws, participants, participant_tokens, participant_pins, draw_assignments
-- Mathematical derangement guarantees enforced at database constraint level:
--   1. draw_assignments.participant_id PRIMARY KEY -> each participant draws at most 1 person
--   2. draw_assignments_unique_recipient UNIQUE (draw_id, assigned_friend_id) -> each participant is drawn at most 1 time
--   3. draw_assignments_no_self_draw CHECK (participant_id <> assigned_friend_id) -> nobody draws themselves
--   4. Atomic transaction count check in create_secret_santa_draw -> every participant is included (bijection)
