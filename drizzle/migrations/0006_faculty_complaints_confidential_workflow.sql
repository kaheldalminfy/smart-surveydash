CREATE TABLE public.faculty_complaint_permissions (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id), role text NOT NULL CHECK(role IN ('dean','vice_dean','quality'))
);
GRANT SELECT ON public.faculty_complaint_permissions TO authenticated;
GRANT ALL ON public.faculty_complaint_permissions TO service_role;
ALTER TABLE public.faculty_complaint_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own faculty permission" ON public.faculty_complaint_permissions FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
INSERT INTO public.faculty_complaint_permissions(user_id,role)
SELECT id, CASE lower(email) WHEN 'ahmed.alfaitory@limu.edu.ly' THEN 'vice_dean' WHEN 'huda.alomami@limu.edu.ly' THEN 'quality' ELSE 'dean' END
FROM public.profiles WHERE lower(email) IN ('ahmed.alfaitory@limu.edu.ly','huda.alomami@limu.edu.ly','mohammed.benseleem@limu.edu.ly');

CREATE TABLE public.faculty_complaints (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), reference text NOT NULL UNIQUE,
 program_id uuid NOT NULL REFERENCES public.programs(id), complainant_name text NOT NULL, complainant_email text NOT NULL,
 phone text NOT NULL, course text NOT NULL, category text NOT NULL CHECK(category IN ('academic','administrative','technical','professional')),
 subject text NOT NULL, description text NOT NULL, respondent_name text NOT NULL, respondent_types text[] NOT NULL,
 excluded_user_ids uuid[] NOT NULL DEFAULT '{}', status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_progress','decided','closed','conflict_hold')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 acknowledgment_due_at timestamptz NOT NULL DEFAULT (now()+interval '24 hours'), resolution_due_at timestamptz NOT NULL DEFAULT (now()+interval '240 hours'),
 acknowledged_at timestamptz, referred_at timestamptz, decision text, decided_by uuid REFERENCES public.profiles(id), decided_at timestamptz,
 closed_at timestamptz, archived_at timestamptz, extended_due_at timestamptz, extension_reason text, reconsideration_pending boolean NOT NULL DEFAULT false
);
CREATE INDEX faculty_complaints_program_created_idx ON public.faculty_complaints(program_id,created_at DESC,id);
CREATE INDEX faculty_complaints_status_created_idx ON public.faculty_complaints(status,created_at DESC,id);
CREATE INDEX faculty_complaints_decided_by_idx ON public.faculty_complaints(decided_by);
GRANT ALL ON public.faculty_complaints TO service_role;
ALTER TABLE public.faculty_complaints ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.faculty_complaint_secrets (
 complaint_id uuid PRIMARY KEY REFERENCES public.faculty_complaints(id), token_hash text NOT NULL UNIQUE
);
GRANT ALL ON public.faculty_complaint_secrets TO service_role;
ALTER TABLE public.faculty_complaint_secrets ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.faculty_complaint_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), complaint_id uuid NOT NULL REFERENCES public.faculty_complaints(id),
 action text NOT NULL, notes text NOT NULL DEFAULT '', is_public boolean NOT NULL DEFAULT false,
 actor_id uuid REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now(), notification_result jsonb
);
CREATE INDEX faculty_events_complaint_created_idx ON public.faculty_complaint_events(complaint_id,created_at,id);
CREATE INDEX faculty_events_actor_idx ON public.faculty_complaint_events(actor_id);
GRANT ALL ON public.faculty_complaint_events TO service_role;
ALTER TABLE public.faculty_complaint_events ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.faculty_complaint_attachments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), complaint_id uuid NOT NULL REFERENCES public.faculty_complaints(id),
 name text NOT NULL, path text NOT NULL UNIQUE, mime_type text NOT NULL, size bigint NOT NULL,
 uploaded boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX faculty_attachments_complaint_idx ON public.faculty_complaint_attachments(complaint_id,created_at,id);
GRANT ALL ON public.faculty_complaint_attachments TO service_role;
ALTER TABLE public.faculty_complaint_attachments ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.faculty_complaint_role(p_user uuid,p_complaint uuid) RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.faculty_complaints; r text; n text;
BEGIN
 IF p_user IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO c FROM public.faculty_complaints WHERE id=p_complaint;
 IF NOT FOUND OR p_user=ANY(c.excluded_user_ids) THEN RETURN NULL; END IF;
 SELECT role INTO r FROM public.faculty_complaint_permissions WHERE user_id=p_user;
 IF r=ANY(c.respondent_types) THEN RETURN NULL; END IF;
 IF c.status='conflict_hold' AND r IS DISTINCT FROM 'quality' THEN RETURN NULL; END IF;
 IF r IS NOT NULL THEN RETURN r; END IF;
 IF 'program_manager'=ANY(c.respondent_types) THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_user AND role='program_manager' AND program_id=c.program_id) THEN RETURN 'program_manager'; END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.faculty_complaint_role(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.faculty_complaint_role(uuid,uuid) TO service_role;

CREATE FUNCTION public.faculty_complaint_no_delete() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN RAISE EXCEPTION 'faculty_history_is_immutable' USING ERRCODE='42501'; END $$;
REVOKE ALL ON FUNCTION public.faculty_complaint_no_delete() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER faculty_no_delete BEFORE DELETE ON public.faculty_complaints FOR EACH ROW EXECUTE FUNCTION public.faculty_complaint_no_delete();
CREATE TRIGGER faculty_events_immutable BEFORE DELETE OR UPDATE ON public.faculty_complaint_events FOR EACH ROW EXECUTE FUNCTION public.faculty_complaint_no_delete();

CREATE FUNCTION public.faculty_complaint_api(p_action text,p_payload jsonb DEFAULT '{}'::jsonb,p_token text DEFAULT NULL) RETURNS jsonb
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
   lower(regexp_replace(coalesce(full_name,''),'[[:space:][:punct:]]','','g'))=lower(regexp_replace(p_payload->>'respondent_name','[[:space:][:punct:]]','','g'))
   OR lower(email)=lower(btrim(p_payload->>'respondent_name'));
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
   SELECT c.id,c.reference,c.subject,c.category,c.status,c.program_id,p.name AS program_name,c.created_at,c.acknowledgment_due_at,c.acknowledged_at,c.resolution_due_at,c.extended_due_at,c.decided_at,c.archived_at,c.closed_at,
    CASE WHEN p_action='export' THEN c.complainant_name END AS complainant_name,CASE WHEN p_action='export' THEN c.decision END AS decision
   FROM public.faculty_complaints c JOIN public.programs p ON p.id=c.program_id WHERE public.faculty_complaint_role(uid,c.id) IS NOT NULL AND (filter_status IS NULL OR c.status=filter_status) AND (filter_program IS NULL OR c.program_id=filter_program) AND (search_text='' OR c.subject ILIKE '%'||search_text||'%' OR c.reference ILIKE '%'||search_text||'%') ORDER BY c.created_at DESC,c.id LIMIT 30 OFFSET page_no*30
  )s;
  IF p_action='export' THEN
   INSERT INTO public.faculty_complaint_events(complaint_id,action,actor_id) SELECT (item->>'id')::uuid,'exported',uid FROM jsonb_array_elements(result)item;
  END IF;
  RETURN jsonb_build_object('items',result,'total',cnt);
 END IF;
 cid:=(p_payload->>'id')::uuid;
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
   IF length(coalesce(p_payload->>'name','')) NOT BETWEEN 1 AND 255 OR coalesce(p_payload->>'mime_type','') NOT IN ('application/pdf','image/jpeg','image/png','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document') OR coalesce((p_payload->>'size')::bigint,0) NOT BETWEEN 1 AND 5242880 OR coalesce(p_payload->>'extension','') NOT IN ('pdf','jpg','jpeg','png','doc','docx') THEN RAISE EXCEPTION 'invalid_file'; END IF;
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
REVOKE ALL ON FUNCTION public.faculty_complaint_api(text,jsonb,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.faculty_complaint_api(text,jsonb,text) TO anon,authenticated,service_role;

CREATE FUNCTION public.faculty_complaint_notification_targets(p_event uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.faculty_complaint_events; c public.faculty_complaints; recipients jsonb;
BEGIN
 SELECT * INTO e FROM public.faculty_complaint_events WHERE id=p_event;
 IF NOT FOUND OR e.action IN ('viewed','file_downloaded','exported') THEN RETURN '{}'::jsonb; END IF;
 SELECT * INTO c FROM public.faculty_complaints WHERE id=e.complaint_id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('user_id',p.id,'email',p.email)),'[]'::jsonb) INTO recipients FROM public.profiles p WHERE public.faculty_complaint_role(p.id,c.id) IS NOT NULL AND p.email IS NOT NULL;
 RETURN jsonb_build_object('event_id',e.id,'action',e.action,'complaint_id',c.id,'reference',c.reference,'recipients',recipients,'complainant_email',CASE WHEN e.is_public AND e.action NOT IN ('remind','add_information','attachment_added') THEN c.complainant_email END);
END $$;
REVOKE ALL ON FUNCTION public.faculty_complaint_notification_targets(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.faculty_complaint_notification_targets(uuid) TO service_role;
