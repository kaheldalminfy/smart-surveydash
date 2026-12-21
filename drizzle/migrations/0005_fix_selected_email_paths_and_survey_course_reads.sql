ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = '';
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = '';
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = '';
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = '';

ALTER POLICY "Everyone can view survey courses" ON public.survey_courses
TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.surveys AS survey
  WHERE survey.id = survey_courses.survey_id
));