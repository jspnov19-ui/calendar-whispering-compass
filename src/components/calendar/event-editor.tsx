import { useState } from 'react';
import { format, addWeeks, startOfDay, addDays } from 'date-fns';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { categories, changesSchema, expandRecurrence, type CalendarEvent, type Change, type RepeatMode } from '@/lib/calendar-model';

export function EventEditor({ event, existing, onClose, onSave }: { event: CalendarEvent; existing: CalendarEvent[]; onClose: () => void; onSave: (changes: Change[]) => Promise<void> }) {
 const editing=existing.some(e=>e.id===event.id);
 const [draft,setDraft]=useState(event); const [repeat,setRepeat]=useState<RepeatMode>('none'); const [days,setDays]=useState([new Date(event.starts_at).getDay()]); const [until,setUntil]=useState(format(addWeeks(new Date(event.starts_at),4),'yyyy-MM-dd')); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [wholeSeries,setWholeSeries]=useState(false);
 async function submit(deleting=false) {
  setError(''); setBusy(true);
  try {
   let changes: Change[];
   if(deleting) changes=(wholeSeries && draft.series_id ? existing.filter(e=>e.series_id===draft.series_id) : [draft]).map(e=>({action:'delete',id:e.id}));
   else {
    const normalized=draft.all_day ? {...draft,starts_at:startOfDay(new Date(draft.starts_at)).toISOString(),ends_at:startOfDay(new Date(draft.ends_at)).getTime()>startOfDay(new Date(draft.starts_at)).getTime()?startOfDay(new Date(draft.ends_at)).toISOString():addDays(startOfDay(new Date(draft.starts_at)),1).toISOString()} : draft;
    changes=editing ? [{...normalized,action:'update'}] : expandRecurrence(normalized,repeat,days,new Date(`${until}T23:59:59`)).map(e=>({...e,action:'create'}));
   }
   changesSchema.parse(changes); await onSave(changes); onClose();
  } catch(e) {setError(e instanceof Error ? e.message : 'Please check your event details.');} finally {setBusy(false);}
 }
 return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}><DialogContent className="event-dialog"><DialogTitle>{editing?'Edit event':'New event'}</DialogTitle><DialogDescription className="sr-only">Event details</DialogDescription><form className="space-y-4" onSubmit={e=>{e.preventDefault();void submit();}}>
  <label className="form-label">Title<Input autoFocus required maxLength={200} placeholder="Event title" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
  <div className="form-grid">{(['starts_at','ends_at'] as const).map((field,i)=><label className="form-label" key={field}>{i===0?'Starts':'Ends'}<Input required type="datetime-local" value={format(new Date(draft[field]),"yyyy-MM-dd'T'HH:mm")} onChange={e=>{if(e.target.value)setDraft({...draft,[field]:new Date(e.target.value).toISOString()});}}/></label>)}</div>
  <div className="flex items-center justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.all_day} onChange={e=>setDraft({...draft,all_day:e.target.checked})}/>All day</label><select className="form-select max-w-40" aria-label="Category" value={draft.category} onChange={e=>{const category=categories.find(c=>c===e.target.value);if(category)setDraft({...draft,category});}}>{categories.map(c=><option key={c}>{c}</option>)}</select></div>
  <label className="form-label">Location<Input placeholder="Add a location" value={draft.location} onChange={e=>setDraft({...draft,location:e.target.value})}/></label>
  <label className="form-label">Notes<textarea className="form-select h-20 py-2" value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})}/></label>
  {!editing&&<><label className="form-label">Repeat<select className="form-select" value={repeat} onChange={e=>setRepeat(e.target.value as RepeatMode)}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>{repeat!=='none'&&<><label className="form-label">Repeat until<Input type="date" required value={until} onChange={e=>setUntil(e.target.value)}/></label>{repeat==='weekly'&&<div className="flex flex-wrap gap-3">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=><label key={d} className="flex items-center gap-1 text-xs"><input type="checkbox" checked={days.includes(i)} onChange={e=>setDays(e.target.checked?[...days,i]:days.filter(day=>day!==i))}/>{d}</label>)}</div>}</>}</>}
  {editing&&draft.series_id&&<label className="flex gap-2 text-sm"><input type="checkbox" checked={wholeSeries} onChange={e=>setWholeSeries(e.target.checked)}/>Delete entire recurring series</label>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  <div className="flex justify-between gap-2">{editing?<Button type="button" variant="ghost" className="text-destructive" disabled={busy} onClick={()=>void submit(true)}><Trash2/>Delete</Button>:<span/>}<div className="flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy}>{busy?'Saving…':'Save event'}</Button></div></div>
 </form></DialogContent></Dialog>;
}
