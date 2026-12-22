import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'

const actions = ['access','submit','list','stats','export','detail','prepare_file','finalize_file','download_file','add_information','remind','request_reconsideration','acknowledge','classify','refer','study','decide','close','extend','archive','accept_reconsideration','reject_reconsideration'] as const
const schema = z.object({ action: z.enum(actions), payload: z.record(z.unknown()).default({}), token: z.string().regex(/^[0-9a-f]{64}$/).optional() })
const publicActions = new Set(['submit','detail','prepare_file','finalize_file','download_file','add_information','remind','request_reconsideration'])
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

Deno.serve(async req => {
 if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
 if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
 try {
  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return json({ error: 'invalid_request' }, 400)
  const { action, payload, token } = parsed.data
  const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!
  const header = req.headers.get('Authorization') || `Bearer ${anon}`
  const client = createClient(url, anon, { global: { headers: { Authorization: header } }, auth: { persistSession: false } })
  if (!token || !publicActions.has(action)) {
   const { data: { user }, error } = await client.auth.getUser()
   if (error || !user) return json({ error: 'sign_in_required' }, 401)
  }
  const { data, error } = await client.rpc('faculty_complaint_api', { p_action: action, p_payload: payload, p_token: token || null })
  if (error) return json({ error: error.message }, error.code === '42501' ? 403 : 400)
  // Only create a privileged client after the caller's RPC has authorized the operation.
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  if (action === 'prepare_file') {
   const f = data.file
   const { data: signed, error: signError } = await admin.storage.from('faculty-complaint-attachments').createSignedUploadUrl(f.path, { upsert: false })
   if (signError) return json({ error: 'upload_url_unavailable', file_id: f.id }, 500)
   return json({ ...data, upload: { path: f.path, token: signed.token } })
  }
  if (action === 'download_file') {
   const f = data.file
   const { data: signed, error: signError } = await admin.storage.from('faculty-complaint-attachments').createSignedUrl(f.path, 30, { download: f.name })
   if (signError) return json({ error: 'download_unavailable' }, 500)
   return json({ url: signed.signedUrl })
  }
  let notifications: { requested: number; queued: number; failed: number } | undefined
  if (data?.event_id) {
   // Targets are recomputed for each event using the live module roles and exclusions.
   const { data: targets, error: targetError } = await admin.rpc('faculty_complaint_notification_targets', { p_event: data.event_id })
   notifications = { requested: 0, queued: 0, failed: 0 }
   if (targetError) notifications.failed++
   else if (targets?.event_id) {
    const messages = (targets.recipients || []).map((r: { user_id: string; email: string }) => ({ key: r.user_id, email: r.email, link: `https://quality-hss.ly/faculty-complaints?id=${targets.complaint_id}` }))
    if (targets.complainant_email) messages.push({ key: 'complainant', email: targets.complainant_email, link: 'https://quality-hss.ly/faculty-complaints/track' })
    for (const m of messages) {
     if (m.key !== 'complainant') {
      const { data: liveRole, error: roleError } = await admin.rpc('faculty_complaint_role', { p_user: m.key, p_complaint: targets.complaint_id })
      if (roleError || !liveRole) continue
     }
     notifications.requested++
     const { data: sent, error: sendError } = await admin.functions.invoke('send-transactional-email', { body: {
      templateName: 'faculty-complaint-event', recipientEmail: m.email, idempotencyKey: `faculty-${targets.event_id}-${m.key}`,
      templateData: { reference: targets.reference, complaintUrl: m.link, action: targets.action },
     } })
     if (sendError || sent?.error || sent?.success === false) notifications.failed++
     else notifications.queued++
    }
   }
  }
  if (notifications && data?.event_id) {
   await admin.from('faculty_complaint_notification_attempts').insert({ event_id: data.event_id, ...notifications })
  }
  return json({ ...data, notifications })
 } catch {
  // Do not log complaint contents, identifiers, tokens or recipients.
  return json({ error: 'request_failed' }, 400)
 }
})
