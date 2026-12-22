// Manual verification authorized by the owner on 2026-12-22. The stable key prevents repeated delivery.
Deno.test({ name: 'authorized faculty email delivery verification (deployed environment only)', ignore: !Deno.env.get('SUPABASE_URL') || !Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), fn: async () => {
 const url = Deno.env.get('SUPABASE_URL')
 const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
 if (!url || !key) throw new Error('Email verification requires the deployed Cloud test environment')
 const response = await fetch(`${url}/functions/v1/send-transactional-email`, {
  method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ templateName: 'faculty-complaint-event', recipientEmail: 'ahmed.alfaitory@limu.edu.ly', idempotencyKey: 'faculty-authorized-verification-2026-12-22', templateData: { reference: 'اختبار إشعارات النظام — لا توجد شكوى فعلية', complaintUrl: 'https://quality-hss.ly/faculty-complaints', action: 'verification' } }),
 })
 const body = await response.json()
 if (!response.ok || body.success === false || body.error) throw new Error('Authorized email verification did not queue successfully')
} })
