-- Run transactionally with a privileged SQL test runner; nothing is retained.
BEGIN;

DO $$
DECLARE
  signature text;
  config text[];
  message_id bigint;
  moved_id bigint;
BEGIN
  FOREACH signature IN ARRAY ARRAY[
    'public.move_to_dlq(text,text,bigint,jsonb)',
    'public.read_email_batch(text,integer,integer)',
    'public.enqueue_email(text,jsonb)',
    'public.delete_email(text,bigint)'
  ] LOOP
    SELECT proconfig INTO config FROM pg_catalog.pg_proc
    WHERE oid = signature::regprocedure;
    IF config IS NULL OR NOT ('search_path=""' = ANY(config)) THEN
      RAISE EXCEPTION 'Function search path is not pinned: %', signature;
    END IF;
  END LOOP;

  -- Non-production queues; fixed function paths must ignore the caller's path.
  PERFORM pg_catalog.set_config('search_path', 'pg_temp', true);
  message_id := public.enqueue_email('security_regression_source', '{"test":true}'::jsonb);
  IF NOT EXISTS (
    SELECT 1 FROM public.read_email_batch('security_regression_source', 10, 0)
    WHERE msg_id = message_id AND message = '{"test":true}'::jsonb
  ) THEN
    RAISE EXCEPTION 'Email enqueue/read regression';
  END IF;
  moved_id := public.move_to_dlq('security_regression_source',
    'security_regression_dlq', message_id, '{"test":true}'::jsonb);
  IF EXISTS (
    SELECT 1 FROM public.read_email_batch('security_regression_source', 10, 0)
    WHERE msg_id = message_id
  ) OR NOT EXISTS (
    SELECT 1 FROM public.read_email_batch('security_regression_dlq', 10, 0)
    WHERE msg_id = moved_id
  ) THEN
    RAISE EXCEPTION 'Email dead-letter regression';
  END IF;
  IF NOT public.delete_email('security_regression_dlq', moved_id) THEN
    RAISE EXCEPTION 'Email delete regression';
  END IF;
  PERFORM pg_catalog.set_config('search_path', 'public', true);
END $$;

DO $$
DECLARE
  owner_id uuid;
  course_id uuid;
  active_id uuid := gen_random_uuid();
  draft_id uuid := gen_random_uuid();
  closed_id uuid := gen_random_uuid();
  visible_count integer;
BEGIN
  SELECT id INTO owner_id FROM public.profiles ORDER BY id LIMIT 1;
  IF owner_id IS NULL THEN RAISE EXCEPTION 'Test requires an existing profile'; END IF;
  INSERT INTO public.courses(name, code) VALUES
    ('Security regression only', 'SEC-REGRESSION') RETURNING id INTO course_id;
  INSERT INTO public.surveys(id, title, created_by, status, start_date, end_date)
  VALUES
    (active_id, 'Security regression active', owner_id, 'active', NULL, now() - interval '1 day'),
    (draft_id, 'Security regression draft', owner_id, 'draft', NULL, NULL),
    (closed_id, 'Security regression closed', owner_id, 'closed', NULL, NULL);
  INSERT INTO public.survey_courses(survey_id, course_id)
  VALUES (active_id, course_id), (draft_id, course_id), (closed_id, course_id);

  PERFORM set_config('request.jwt.claim.sub', '', true);
  SET LOCAL ROLE anon;
  SELECT count(*) INTO visible_count FROM public.survey_courses WHERE survey_id = active_id;
  IF visible_count <> 1 THEN RAISE EXCEPTION 'Active expired survey course must remain public'; END IF;
  IF EXISTS (SELECT 1 FROM public.survey_courses WHERE survey_id IN (draft_id, closed_id)) THEN
    RAISE EXCEPTION 'Anonymous reader can see inactive survey courses';
  END IF;
  RESET ROLE;

  PERFORM set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  SET LOCAL ROLE authenticated;
  IF EXISTS (SELECT 1 FROM public.survey_courses WHERE survey_id IN (draft_id, closed_id)) THEN
    RAISE EXCEPTION 'Unrelated signed-in reader can see inactive survey courses';
  END IF;
  SELECT count(*) INTO visible_count FROM public.survey_courses WHERE survey_id = active_id;
  IF visible_count <> 1 THEN RAISE EXCEPTION 'Signed-in active survey read regressed'; END IF;
  RESET ROLE;

  PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO visible_count FROM public.survey_courses
  WHERE survey_id IN (active_id, draft_id, closed_id);
  IF visible_count <> 3 THEN RAISE EXCEPTION 'Owner must retain access to all survey courses'; END IF;
  RESET ROLE;
END $$;

ROLLBACK;