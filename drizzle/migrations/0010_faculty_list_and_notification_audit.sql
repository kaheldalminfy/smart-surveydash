CREATE OR REPLACE FUNCTION public.faculty_complaint_api(p_action text,p_payload jsonb DEFAULT '{}'::jsonb,p_token text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.faculty_complaints; uid uuid:=auth.uid(); r text; cid uuid; eid uuid; notes text;
 result jsonb; a public.faculty_complaint_attachments; types text[]; excluded uuid[]; cnt integer; secret_valid boolean:=false;
 page_no integer; filter_status text; filter_program uuid; search_text text; allowed boolean; due timestamptz;
BEGIN
 IF p_action='access' THEN
  RETURN jsonb_build_object('role',(SELECT role FROM public.faculty_complaint_permissions WHERE user_id=uid),'manager',EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role='program_manager'));
 END IF;
 IF p_action='submit' THEN
  cid:=(p_payload->>'id')::uuid;
  IF cid IS NULL OR p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'invalid_submission'; END IF;
  IF EXISTS(SELECT 1 FROM public.faculty_complaint_secrets WHERE complaint_id=cid AND token_hash=encode(extensions.digest(p_token,'sha256'),'hex')) THEN
   RETURN jsonb_build_object('id',cid,'reference',(SELECT reference FROM public.faculty_complaints WHERE id=cid),'event_id',(SELECT id FROM public.faculty_complaint_events WHERE complaint_id=cid AND action='submitted' LIMIT 1));
  END IF;
  SELECT array_agg(value) INTO types FROM jsonb_array_elements_text(p_payload->'respondent_types');
  IF length(btrim(coalesce(p_payload->>'name',''))) NOT BETWEEN 3 AND 200
   OR lower(coalesce(p_payload->>'email','')) !~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@limu\.edu\.ly$'
   OR length(p_payload->>'email')>320 OR length(btrim(coalesce(p_payload->>'phone',''))) NOT BETWEEN 5 AND 40
   OR length(btrim(coalesce(p_payload->>'course',''))) NOT BETWEEN 1 AND 200
   OR length(btrim(coalesce(p_payload->>'subject',''))) NOT BETWEEN 5 AND 500
   OR length(btrim(coalesce(p_payload->>'description',''))) NOT BETWEEN 10 AND 10000
   OR length(btrim(coalesce(p_payload->>'respondent_name',''))) NOT BETWEEN 3 AND 200
   OR coalesce(p_payload->>'category','') NOT IN ('academic','administrative','technical','professional')
   OR coalesce(cardinality(types),0) NOT BETWEEN 1 AND 8
   OR NOT types <@ ARRAY['dean','vice_dean','quality','program_manager','student','faculty','staff','other']::text[] THEN RAISE EXCEPTION 'invalid_complaint_fields'; END IF;
  SELECT coalesce(array_agg(id),'{}'::uuid[]) INTO excluded FROM public.profiles WHERE
   (length(regexp_replace(coalesce(full_name,''),'[[:space:][:punct:]]','','g'))>=3 AND position(lower(regexp_replace(full_name,'[[:space:][:punct:]]','','g')) in lower(regexp_replace(p_payload->>'respondent_name','[[:space:][:punct:]]','','g')))>0)
   OR (email IS NOT NULL AND position(lower(email) in lower(p_payload->>'respondent_name'))>0);
  INSERT INTO public.faculty_complaints(id,reference,program_id,complainant_name,complainant_email,phone,course,category,subject,description,respondent_name,respondent_types,excluded_user_ids,status)
  VALUES(cid,'FC-'||to_char(now(),'YYYY')||'-'||upper(substr(replace(cid::text,'-',''),1,12)),(p_payload->>'program_id')::uuid,btrim(p_payload->>'name'),lower(btrim(p_payload->>'email')),btrim(p_payload->>'phone'),btrim(p_payload->>'course'),p_payload->>'category',btrim(p_payload->>'subject'),btrim(p_payload->>'description'),btrim(p_payload->>'respondent_name'),types,excluded,
   CASE WHEN ('dean'=ANY(types) OR EXISTS(SELECT 1 FROM public.faculty_complaint_permissions WHERE role='dean' AND user_id=ANY(excluded))) AND ('vice_dean'=ANY(types) OR EXISTS(SELECT 1 FROM public.faculty_complaint_permissions WHERE role='vice_dean' AND user_id=ANY(excluded))) THEN 'conflict_hold' ELSE 'pending' END) RETURNING * INTO c;
  INSERT INTO public.faculty_complaint_secrets VALUES(cid,encode(extensions.digest(p_token,'sha256'),'hex'));
  INSERT INTO public.faculty_complaint_events(complaint_id,action,notes,is_public) VALUES(cid,'submitted',CASE WHEN c.status='conflict_hold' THEN 'حُفظت الشكوى؛ البت معلّق لعدم وجود جهة غير متعارضة معتمدة.' ELSE 'تم حفظ الشكوى وإتاحتها للجهات المصرح لها.' END,true) RETURNING id INTO eid;
  RETURN jsonb_build_object('id',cid,'reference',c.reference,'event_id',eid,'status',c.status);
 END IF;
 IF p_action IN ('list','stats','export') THEN
  IF uid IS NULL THEN RAISE EXCEPTION 'access_denied' USING ERRCODE='42501'; END IF;
  SELECT role INTO r FROM public.faculty_complaint_permissions WHERE user_id=uid;
  IF r IS NULL AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role='program_manager') THEN RAISE EXCEPTION 'access_denied' USING ERRCODE='42501'; END IF;
  IF p_action IN ('stats','export') AND r IS DISTINCT FROM 'quality' THEN RAISE EXCEPTION 'quality_only' USING ERRCODE='42501'; END IF;
  page_no:=greatest(0,least(100000,coalesce((p_payload->>'page')::integer,0)));
  filter_status:=nullif(p_payload->>'status',''); filter_program:=nullif(p_payload->>'program_id','')::uuid; search_text:=left(coalesce(p_payload->>'search',''),200);
  IF p_action='stats' THEN
   SELECT jsonb_build_object('total',count(*),'pending',count(*) FILTER(WHERE status='pending'),'in_progress',count(*) FILTER(WHERE status='in_progress'),'closed',count(*) FILTER(WHERE status='closed'),'overdue',count(*) FILTER(WHERE status NOT IN ('closed','decided') AND now()>coalesce(extended_due_at,resolution_due_at)),'by_category',coalesce((SELECT jsonb_object_agg(category,n) FROM(SELECT category,count(*) n FROM public.faculty_complaints WHERE public.faculty_complaint_role(uid,id) IS NOT NULL GROUP BY category)s),'{}'::jsonb),'average_hours',avg(extract(epoch FROM(decided_at-created_at))/3600) FILTER(WHERE decided_at IS NOT NULL)) INTO result FROM public.faculty_complaints WHERE public.faculty_complaint_role(uid,id) IS NOT NULL;
   RETURN result;
  END IF;
  SELECT count(*) INTO cnt FROM public.faculty_complaints WHERE public.faculty_complaint_role(uid,id) IS NOT NULL AND (filter_status IS NULL OR status=filter_status) AND (filter_program IS NULL OR program_id=filter_program) AND (search_text='' OR subject ILIKE '%'||search_text||'%' OR reference ILIKE '%'||search_text||'%');
  SELECT coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) INTO result FROM(
   SELECT fc.id,fc.reference,fc.subject,fc.category,fc.status,fc.program_id,p.name AS program_name,fc.created_at,fc.acknowledgment_due_at,fc.acknowledged_at,fc.resolution_due_at,fc.extended_due_at,fc.decided_at,fc.archived_at,fc.closed_at,
    CASE WHEN p_action='export' THEN fc.complainant_name END AS complainant_name,CASE WHEN p_action='export' THEN fc.decision END AS decision
   FROM publifc.faculty_complaints c JOIN publifc.programs p ON p.id=fc.program_id WHERE publifc.faculty_complaint_role(uid,fc.id) IS NOT NULL AND (filter_status IS NULL OR fc.status=filter_status) AND (filter_program IS NULL OR fc.program_id=filter_program) AND (search_text='' OR fc.subject ILIKE '%'||search_text||'%' OR fc.reference ILIKE '%'||search_text||'%') ORDER BY fc.created_at DESC,fc.id LIMIT 30 OFFSET page_no*30
  )s;
  IF p_action='export' THEN
   INSERT INTO public.faculty_complaint_events(complaint_id,action,actor_id) SELECT (item->>'id')::uuid,'exported',uid FROM jsonb_array_elements(result)item;
  END IF;
  RETURN jsonb_build_object('items',result,'total',cnt);
 END IF;
 cid:=nullif(p_payload->>'id','')::uuid;
 IF cid IS NULL THEN SELECT id INTO cid FROM public.faculty_complaints WHERE reference=upper(btrim(p_payload->>'reference')); END IF;
 SELECT * INTO c FROM public.faculty_complaints WHERE id=cid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'access_denied' USING ERRCODE='42501'; END IF;
 r:=public.faculty_complaint_role(uid,cid);
 IF p_token IS NOT NULL THEN SELECT EXISTS(SELECT 1 FROM public.faculty_complaint_secrets WHERE complaint_id=cid AND token_hash=encode(extensions.digest(p_token,'sha256'),'hex')) INTO secret_valid; END IF;
 IF r IS NULL AND NOT secret_valid THEN RAISE EXCEPTION 'access_denied' USING ERRCODE='42501'; END IF;
 IF p_action='detail' THEN
  INSERT INTO public.faculty_complaint_events(complaint_id,action,actor_id) VALUES(cid,'viewed',uid);
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',e.id,'action',e.action,'notes',e.notes,'is_public',e.is_public,'created_at',e.created_at,'actor_name',CASE WHEN NOT secret_valid THEN p.full_name END) ORDER BY e.created_at,e.id),'[]'::jsonb) INTO result FROM public.faculty_complaint_events e LEFT JOIN public.profiles p ON p.id=e.actor_id WHERE complaint_id=cid AND e.action NOT IN ('viewed','file_downloaded','exported') AND (NOT secret_valid OR is_public);
  RETURN jsonb_build_object('complaint',to_jsonb(c)-'excluded_user_ids'-'decided_by','events',result,'files',coalesce((SELECT jsonb_agg(to_jsonb(f)-'path') FROM public.faculty_complaint_attachments f WHERE complaint_id=cid),'[]'::jsonb),'role',CASE WHEN secret_valid THEN 'complainant' ELSE r END);
 END IF;
 IF p_action IN ('prepare_file','finalize_file','download_file') THEN
  IF p_action='prepare_file' THEN
   IF NOT secret_valid THEN RAISE EXCEPTION 'complainant_only'; END IF;
   IF c.status IN ('closed','decided') THEN RAISE EXCEPTION 'complaint_not_open'; END IF;
   IF (p_payload->>'extension' IN ('jpg','jpeg') AND p_payload->>'mime_type'<>'image/jpeg') OR (p_payload->>'extension'='png' AND p_payload->>'mime_type'<>'image/png') OR (p_payload->>'extension'='pdf' AND p_payload->>'mime_type'<>'application/pdf') OR (p_payload->>'extension'='doc' AND p_payload->>'mime_type'<>'application/msword') OR (p_payload->>'extension'='docx' AND p_payload->>'mime_type'<>'application/vnd.openxmlformats-officedocument.wordprocessingml.document') THEN RAISE EXCEPTION 'invalid_file'; END IF;
   IF length(coalesce(p_payload->>'name','')) NOT BETWEEN 1 AND 255 OR coalesce(p_payload->>'mime_type','') NOT IN ('application/pdf','image/jpeg','image/png','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document') OR coalesce((p_payload->>'size')::bigint,0) NOT BETWEEN 1 AND 5242880 OR coalesce(p_payload->>'extension','') NOT IN ('pdf','jpg','jpeg','png','doc','docx') THEN RAISE EXCEPTION 'invalid_file'; END IF;
   SELECT * INTO a FROM public.faculty_complaint_attachments WHERE complaint_id=cid AND name=p_payload->>'name' AND size=(p_payload->>'size')::bigint AND mime_type=p_payload->>'mime_type' AND NOT uploaded ORDER BY created_at LIMIT 1;
   IF FOUND THEN RETURN jsonb_build_object('file',to_jsonb(a)); END IF;
   IF (SELECT count(*) FROM public.faculty_complaint_attachments WHERE complaint_id=cid)>=5 THEN RAISE EXCEPTION 'five_files_maximum'; END IF;
   INSERT INTO public.faculty_complaint_attachments(complaint_id,name,path,mime_type,size) VALUES(cid,p_payload->>'name',cid::text||'/'||gen_random_uuid()::text||'.'||(p_payload->>'extension'),p_payload->>'mime_type',(p_payload->>'size')::bigint) RETURNING * INTO a;
  ELSE
   SELECT * INTO a FROM public.faculty_complaint_attachments WHERE id=(p_payload->>'file_id')::uuid AND complaint_id=cid;
   IF NOT FOUND THEN RAISE EXCEPTION 'file_not_found'; END IF;
   IF p_action='finalize_file' THEN
    IF NOT secret_valid THEN RAISE EXCEPTION 'complainant_only'; END IF;
    IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='faculty-complaint-attachments' AND name=a.path AND (metadata->>'size')::bigint=a.size AND metadata->>'mimetype'=a.mime_type) THEN RAISE EXCEPTION 'upload_not_verified'; END IF;
    IF NOT a.uploaded THEN UPDATE public.faculty_complaint_attachments SET uploaded=true WHERE id=a.id; INSERT INTO public.faculty_complaint_events(complaint_id,action,notes,is_public) VALUES(cid,'attachment_added',a.name,true) RETURNING id INTO eid; END IF;
   ELSE
    IF NOT a.uploaded THEN RAISE EXCEPTION 'file_not_uploaded'; END IF;
    INSERT INTO public.faculty_complaint_events(complaint_id,action,actor_id) VALUES(cid,'file_downloaded',uid);
   END IF;
  END IF;
  RETURN jsonb_build_object('file',to_jsonb(a),'event_id',eid);
 END IF;
 notes:=btrim(coalesce(p_payload->>'notes',''));
 IF length(notes)>10000 THEN RAISE EXCEPTION 'notes_too_long'; END IF;
 IF secret_valid THEN
  IF p_action NOT IN ('add_information','remind','request_reconsideration') THEN RAISE EXCEPTION 'access_denied'; END IF;
  IF p_action='remind' THEN
   IF c.status IN ('closed','decided') OR NOT ((c.acknowledged_at IS NULL AND now()>c.acknowledgment_due_at) OR now()>coalesce(c.extended_due_at,c.resolution_due_at)) THEN RAISE EXCEPTION 'deadline_not_exceeded'; END IF;
   IF EXISTS(SELECT 1 FROM public.faculty_complaint_events WHERE complaint_id=cid AND action='remind' AND created_at>coalesce(c.extended_due_at,c.resolution_due_at)) THEN RAISE EXCEPTION 'reminder_already_sent'; END IF;
   IF EXISTS(SELECT 1 FROM public.faculty_complaint_events WHERE complaint_id=cid AND action='remind' AND c.acknowledged_at IS NULL AND created_at>c.acknowledgment_due_at AND now()<=coalesce(c.extended_due_at,c.resolution_due_at)) THEN RAISE EXCEPTION 'reminder_already_sent'; END IF;
  ELSIF p_action='request_reconsideration' THEN
   IF c.status NOT IN ('closed','decided') OR c.reconsideration_pending OR notes='' THEN RAISE EXCEPTION 'reconsideration_not_available'; END IF;
   UPDATE public.faculty_complaints SET reconsideration_pending=true,updated_at=now() WHERE id=cid;
  ELSE
   IF notes='' OR c.status IN ('closed','decided') THEN RAISE EXCEPTION 'information_not_available'; END IF;
  END IF;
 ELSE
  IF p_action IN ('decide','close','extend','accept_reconsideration','reject_reconsideration') AND r NOT IN ('dean','vice_dean') THEN RAISE EXCEPTION 'decision_authority_required'; END IF;
  IF p_action IN ('acknowledge','classify','refer') AND r NOT IN ('dean','vice_dean','quality') THEN RAISE EXCEPTION 'workflow_authority_required'; END IF;
  IF p_action='archive' AND r<>'quality' THEN RAISE EXCEPTION 'quality_only'; END IF;
  IF p_action NOT IN ('acknowledge','classify','refer','study','decide','close','extend','archive','accept_reconsideration','reject_reconsideration') THEN RAISE EXCEPTION 'invalid_action'; END IF;
  IF c.status='conflict_hold' AND p_action NOT IN ('acknowledge','study') THEN RAISE EXCEPTION 'conflict_prevents_decision'; END IF;
  IF p_action='acknowledge' THEN
   IF c.acknowledged_at IS NOT NULL THEN RAISE EXCEPTION 'already_acknowledged'; END IF;
   UPDATE public.faculty_complaints SET acknowledged_at=now(),status=CASE WHEN status='pending' THEN 'in_progress' ELSE status END,updated_at=now() WHERE id=cid;
  ELSIF p_action='classify' THEN
   IF c.status IN ('closed','decided') OR coalesce(p_payload->>'category','') NOT IN ('academic','administrative','technical','professional') THEN RAISE EXCEPTION 'invalid_classification'; END IF;
   UPDATE public.faculty_complaints SET category=p_payload->>'category',updated_at=now() WHERE id=cid;
  ELSIF p_action='refer' THEN
   IF c.status IN ('closed','decided') OR 'program_manager'=ANY(c.respondent_types) OR notes='' THEN RAISE EXCEPTION 'referral_not_available'; END IF;
   UPDATE public.faculty_complaints SET referred_at=now(),status='in_progress',updated_at=now() WHERE id=cid;
  ELSIF p_action='study' THEN
   IF notes='' OR c.status IN ('closed','decided') OR (r='program_manager' AND c.referred_at IS NULL) THEN RAISE EXCEPTION 'study_not_available'; END IF;
  ELSIF p_action='decide' THEN
   IF notes='' OR c.status NOT IN ('pending','in_progress') THEN RAISE EXCEPTION 'decision_notes_required'; END IF;
   UPDATE public.faculty_complaints SET decision=notes,decided_by=uid,decided_at=now(),status='decided',updated_at=now() WHERE id=cid;
  ELSIF p_action='close' THEN
   IF c.status<>'decided' OR c.decision IS NULL THEN RAISE EXCEPTION 'decision_required_before_close'; END IF;
   UPDATE public.faculty_complaints SET status='closed',closed_at=now(),updated_at=now() WHERE id=cid;
  ELSIF p_action='extend' THEN
   due:=(p_payload->>'due_at')::timestamptz;
   IF notes='' OR due IS NULL OR due<=greatest(now(),coalesce(c.extended_due_at,c.resolution_due_at)) OR c.status IN ('closed','decided') THEN RAISE EXCEPTION 'invalid_extension'; END IF;
   UPDATE public.faculty_complaints SET extended_due_at=due,extension_reason=notes,updated_at=now() WHERE id=cid;
   notes:=notes||' — '||due::text;
  ELSIF p_action='archive' THEN
   IF c.status<>'closed' OR c.archived_at IS NOT NULL THEN RAISE EXCEPTION 'closed_required_before_archive'; END IF;
   UPDATE public.faculty_complaints SET archived_at=now(),updated_at=now() WHERE id=cid;
  ELSIF p_action IN ('accept_reconsideration','reject_reconsideration') THEN
   IF NOT c.reconsideration_pending OR notes='' THEN RAISE EXCEPTION 'reconsideration_reason_required'; END IF;
   UPDATE public.faculty_complaints SET reconsideration_pending=false,status=CASE WHEN p_action='accept_reconsideration' THEN 'in_progress' ELSE status END,archived_at=CASE WHEN p_action='accept_reconsideration' THEN NULL ELSE archived_at END,closed_at=CASE WHEN p_action='accept_reconsideration' THEN NULL ELSE closed_at END,updated_at=now() WHERE id=cid;
  END IF;
 END IF;
 INSERT INTO public.faculty_complaint_events(complaint_id,action,notes,is_public,actor_id) VALUES(cid,p_action,notes,CASE WHEN secret_valid THEN true ELSE p_action NOT IN ('study','refer') OR coalesce((p_payload->>'is_public')::boolean,false) END,CASE WHEN secret_valid THEN NULL ELSE uid END) RETURNING id INTO eid;
 RETURN jsonb_build_object('id',cid,'event_id',eid);
END $$;

CREATE TABLE public.faculty_complaint_notification_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.faculty_complaint_events(id),
 requested integer NOT NULL, queued integer NOT NULL, failed integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.faculty_complaint_notification_attempts FROM anon,authenticated;
GRANT ALL ON public.faculty_complaint_notification_attempts TO service_role;
ALTER TABLE public.faculty_complaint_notification_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX faculty_notification_event_idx ON public.faculty_complaint_notification_attempts(event_id,created_at);
CREATE TRIGGER faculty_notification_immutable BEFORE UPDATE OR DELETE ON public.faculty_complaint_notification_attempts FOR EACH ROW EXECUTE FUNCTION public.faculty_complaint_no_delete();
