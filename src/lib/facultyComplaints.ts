import { supabase } from '@/integrations/supabase/client';
export type FacultyRole = 'dean' | 'vice_dean' | 'quality' | 'program_manager' | 'complainant';
export interface FacultyComplaint {
 id: string; reference: string; subject: string; category: string; status: string; program_id: string; program_name?: string;
 complainant_name: string; complainant_email: string; phone: string; course: string; description: string;
 respondent_name: string; respondent_types: string[]; created_at: string; acknowledgment_due_at: string; acknowledged_at: string | null;
 resolution_due_at: string; extended_due_at: string | null; extension_reason?: string; decision?: string; decided_at?: string;
 closed_at?: string; archived_at?: string; referred_at?: string; reconsideration_pending?: boolean;
}
export interface FacultyFile { id: string; name: string; size: number; mime_type: string; uploaded: boolean }
export interface FacultyEvent { id: string; action: string; notes: string; is_public: boolean; created_at: string; actor_name?: string }
export interface FacultyDetail { complaint: FacultyComplaint; events: FacultyEvent[]; files: FacultyFile[]; role: FacultyRole }
export const categories = { academic: ['أكاديمية','Academic'], administrative: ['إدارية','Administrative'], technical: ['فنية وتقنية','Technical'], professional: ['سلوكية ومهنية','Professional conduct'] };
export const statuses = { pending: ['جديدة','New'], in_progress: ['قيد الإجراء','In progress'], decided: ['تم القرار','Decision issued'], closed: ['مغلقة','Closed'], conflict_hold: ['معلّقة بسبب تعارض المصالح','On hold: conflict of interest'] };
export const respondentTypes = { dean: ['العميد','Dean'], vice_dean: ['وكيل الكلية','Vice dean'], quality: ['مسؤولة الجودة هدى','Quality administrator Huda'], program_manager: ['مدير البرنامج','Program manager'], student: ['طالب','Student'], faculty: ['عضو هيئة تدريس','Faculty member'], staff: ['موظف','Staff'], other: ['غير ذلك','Other'] };
export const actions = { submitted: ['حفظ الشكوى','Submitted'], acknowledge: ['تأكيد الاستلام','Acknowledge receipt'], classify: ['تحديث التصنيف','Update category'], refer: ['إحالة لمدير البرنامج','Refer to program manager'], study: ['إضافة إفادة للدراسة','Add study note'], decide: ['إصدار القرار','Issue decision'], close: ['إغلاق الشكوى','Close complaint'], extend: ['تمديد المهلة','Extend deadline'], archive: ['أرشفة الشكوى','Archive complaint'], add_information: ['إضافة معلومات','Add information'], remind: ['تذكير بعد تجاوز المهلة','Send overdue reminder'], request_reconsideration: ['طلب إعادة النظر','Request reconsideration'], accept_reconsideration: ['قبول إعادة النظر','Accept reconsideration'], reject_reconsideration: ['رفض إعادة النظر','Reject reconsideration'], attachment_added: ['إضافة مرفق','Attachment added'] };
export function label(map: Record<string,string[]>, value: string, language: string) { return map[value]?.[language==='ar'?0:1] || value; }
export const dateLabel = (date: string | null | undefined, language: string) => date ? new Date(date).toLocaleString(language==='ar'?'ar-LY':'en-GB', { timeZone:'Africa/Tripoli', hour12:false }) : '—';
export function isOverdue(c: Pick<FacultyComplaint,'status'|'resolution_due_at'|'extended_due_at'>, now=Date.now()) { return !['decided','closed'].includes(c.status) && now>new Date(c.extended_due_at || c.resolution_due_at).getTime(); }
export function canRemind(c: FacultyComplaint, now=Date.now()) { return !['decided','closed'].includes(c.status) && ((!c.acknowledged_at && now>new Date(c.acknowledgment_due_at).getTime()) || isOverdue(c,now)); }
export function availableActions(c: FacultyComplaint, role: FacultyRole) {
 if(role==='complainant') return ['decided','closed'].includes(c.status) ? (c.reconsideration_pending?[]:['request_reconsideration']) : ['add_information',...(canRemind(c)?['remind']:[])];
 const decisionRole = role==='dean'||role==='vice_dean';
 if(c.status==='conflict_hold') return [...(!c.acknowledged_at&&role==='quality'?['acknowledge']:[]),'study'];
 if(c.status==='closed') return [...(role==='quality'&&!c.archived_at?['archive']:[]),...(decisionRole&&c.reconsideration_pending?['accept_reconsideration','reject_reconsideration']:[])];
 if(c.status==='decided') return decisionRole ? ['close',...(c.reconsideration_pending?['accept_reconsideration','reject_reconsideration']:[])] : [];
 if(role==='program_manager') return c.referred_at?['study']:[];
 return [...(!c.acknowledged_at?['acknowledge']:[]),'classify',...(!c.respondent_types.includes('program_manager')?['refer']:[]),'study',...(decisionRole?['decide','extend']:[])];
}
const errors: Record<string,string[]> = { access_denied:['لا تملك صلاحية الاطلاع أو بيانات المتابعة غير صحيحة.','Access denied or incorrect tracking details.'], sign_in_required:['يرجى تسجيل الدخول.','Please sign in.'], invalid_complaint_fields:['راجع البيانات والبريد الجامعي والحقول المطلوبة.','Check required fields and university email.'], five_files_maximum:['يسمح بخمسة مرفقات كحد أقصى.','At most five attachments are allowed.'], upload_not_verified:['تعذر التحقق من الملف؛ أعد المحاولة.','Upload could not be verified; retry.'], reminder_already_sent:['تم إرسال التذكير لهذه المهلة بالفعل.','A reminder has already been sent for this deadline.'], decision_authority_required:['القرار من صلاحية العميد أو الوكيل غير المتعارض فقط.','Only a non-conflicted dean or vice dean can decide.'], deadline_not_exceeded:['لم تنته المهلة بعد.','The deadline has not passed.'], conflict_prevents_decision:['البت معلّق بسبب تعارض المصالح.','Adjudication is suspended due to conflict of interest.'] };
export async function facultyCall<T=Record<string,any>>(action: string, payload: Record<string,unknown>={}, token?: string): Promise<T> {
 const {data,error}=await supabase.functions.invoke('faculty-complaints',{body:{action,payload,...(token?{token}:{})}});
 if(error || data?.error) { let message=data?.error || error?.message; try { if(error && 'context' in error) message=(await (error.context as Response).json()).error || message; } catch {} throw new Error(message || 'request_failed'); }
 return data as T;
}
export function facultyError(error: unknown, language: string) { const key=error instanceof Error?error.message:''; return label(errors,key,language)===key ? (language==='ar'?'تعذر تنفيذ الإجراء. راجع البيانات والصلاحيات ثم حاول مجددًا.':'The action failed. Check the details and access, then retry.') : label(errors,key,language); }
export function newTrackingToken() { return Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''); }
export const fileMime: Record<string,string> = {pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
export function validFacultyFiles(files: File[]) { return files.length<=5 && files.every(f=>{const ext=f.name.split('.').pop()?.toLowerCase()||'';return fileMime[ext] && f.size>0 && f.size<=5242880 && (!f.type||f.type===fileMime[ext]);}); }
export async function uploadFacultyFile(id: string, token: string, file: File) {
 const ext=file.name.split('.').pop()!.toLowerCase();
 const prepared=await facultyCall('prepare_file',{id,name:file.name,size:file.size,mime_type:fileMime[ext],extension:ext},token);
 const {error}=await supabase.storage.from('faculty-complaint-attachments').uploadToSignedUrl(prepared.upload.path,prepared.upload.token,file,{contentType:fileMime[ext]});
 if(error && !/already exists|duplicate/i.test(error.message||'')) throw new Error('upload_failed');
 await facultyCall('finalize_file',{id,file_id:prepared.file.id},token);
}
