import { describe,expect,it,vi } from 'vitest';
vi.mock('@/integrations/supabase/client',()=>({supabase:{}}));
import { availableActions,canRemind,isOverdue,type FacultyComplaint } from './facultyComplaints';
const c={status:'pending',resolution_due_at:'2026-12-27T12:00:00Z',extended_due_at:null,acknowledgment_due_at:'2026-12-18T12:00:00Z',acknowledged_at:null,respondent_types:['faculty']} as FacultyComplaint;
describe('faculty complaint rules',()=>{
 it('counts holidays and weekends in deadlines',()=>{expect(isOverdue(c,Date.parse('2026-12-27T12:00:01Z'))).toBe(true); expect(isOverdue(c,Date.parse('2026-12-27T12:00:00Z'))).toBe(false);});
 it('allows a reminder only after receipt or resolution is overdue',()=>{expect(canRemind(c,Date.parse('2026-12-18T11:59:00Z'))).toBe(false); expect(canRemind(c,Date.parse('2026-12-18T12:00:01Z'))).toBe(true);});
 it('uses approved extension while keeping original deadline',()=>{expect(isOverdue({...c,extended_due_at:'2026-12-30T12:00:00Z'},Date.parse('2026-12-28T12:00:00Z'))).toBe(false);});
 it('does not remind after a decision or closure',()=>{expect(canRemind({...c,status:'closed'},Date.parse('2027-01-01'))).toBe(false);});
 it('reserves adjudication for dean and vice dean',()=>{expect(availableActions(c,'dean')).toContain('decide');expect(availableActions(c,'vice_dean')).toContain('decide');expect(availableActions(c,'quality')).not.toContain('decide');expect(availableActions(c,'program_manager')).not.toContain('decide');});
 it('does not allow referral to an accused program manager',()=>{expect(availableActions({...c,respondent_types:['program_manager']},'quality')).not.toContain('refer');});
 it('keeps a joint conflict suspended without decision',()=>{expect(availableActions({...c,status:'conflict_hold'},'quality')).not.toContain('decide');});
 it('reserves archive for Huda and only after closure',()=>{expect(availableActions({...c,status:'closed'},'quality')).toContain('archive');expect(availableActions({...c,status:'closed'},'dean')).not.toContain('archive');expect(availableActions(c,'quality')).not.toContain('archive');});
 it('does not reopen on a request alone',()=>{expect(availableActions({...c,status:'closed',reconsideration_pending:true},'complainant')).toEqual([]);});
});
