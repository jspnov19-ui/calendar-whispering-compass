import { useState } from 'react';
import { addWeeks, startOfDay, endOfDay, format } from 'date-fns';
import { Sparkles, X, ArrowUp, CalendarPlus, Clock3, ArrowRight, Loader2 } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { scheduleWithAI } from '@/lib/calendar.functions';
import { conflictCount, type CalendarEvent, type Change } from '@/lib/calendar-model';
const suggestions=[{icon:CalendarPlus,text:'Schedule deep work Monday, Wednesday, and Friday, 9–11am for 4 weeks, except next Wednesday.'},{icon:Clock3,text:'Find a 1-hour slot for gym tomorrow.'},{icon:ArrowRight,text:'Move my Thursday afternoon meetings to Friday morning.'}];
export function AIPanel({events,onClose,onApply,autoApply,signedIn,onSignIn}:{events:CalendarEvent[];onClose:()=>void;onApply:(changes:Change[])=>Promise<void>;autoApply:boolean;signedIn:boolean;onSignIn:()=>void}) {
 const schedule=useServerFn(scheduleWithAI); const [prompt,setPrompt]=useState('');const [messages,setMessages]=useState<{role:string;text:string}[]>([]); const [proposal,setProposal]=useState<{summary:string;changes:Change[]}|null>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [from,setFrom]=useState(format(new Date(),'yyyy-MM-dd'));const [to,setTo]=useState(format(addWeeks(new Date(),8),'yyyy-MM-dd'));
 async function send(text=prompt) {
  if(!text.trim()||busy)return;if(!signedIn){onSignIn();return;}
  setBusy(true);setError('');setProposal(null);setMessages(m=>[...m,{role:'user',text}]);setPrompt('');
  try {
   const now=new Date(); const start=startOfDay(new Date(`${from}T00:00:00`));const end=endOfDay(new Date(`${to}T00:00:00`));if(end<start)throw new Error('The end date must follow the start date.');
   const result=await schedule({data:{prompt:text,local_now:format(now,"yyyy-MM-dd'T'HH:mm:ssXXX"),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,weekday:format(now,'EEEE'),range_start:start.toISOString(),range_end:end.toISOString()}});
   if(autoApply&&result.changes.length&&conflictCount(events,result.changes)===0){await onApply(result.changes);setMessages(m=>[...m,{role:'assistant',text:`Applied: ${result.summary}`}]);}
   else if(result.changes.length)setProposal(result);else setMessages(m=>[...m,{role:'assistant',text:result.summary}]);
  }catch(e){setError(e instanceof Error?e.message:'The assistant could not complete your request.');setPrompt(text);}finally{setBusy(false);}
 }
 async function apply(){if(!proposal)return;setBusy(true);setError('');try{await onApply(proposal.changes);setMessages(m=>[...m,{role:'assistant',text:`Applied: ${proposal.summary}`}]);setProposal(null);}catch(e){setError(e instanceof Error?e.message:'Changes were not saved.');}finally{setBusy(false);}}
 const conflicts=proposal?conflictCount(events,proposal.changes):0;
 return <aside className="ai-panel" aria-label="AI Assistant"><header className="ai-panel-header"><div className="ai-title"><Sparkles size={18}/>AI Assistant</div><Button variant="ghost" size="icon" title="Close assistant" aria-label="Close assistant" onClick={onClose}><X/></Button></header><div className="ai-content" aria-live="polite">
  {messages.length===0&&<><div className="ai-welcome"><div className="ai-spark"><Sparkles size={23}/></div><h2>A little more space<br/>for what matters.</h2></div><div className="suggestion-label">SUGGESTIONS</div>{suggestions.map(({icon:Icon,text})=><Button key={text} variant="outline" className="ai-suggestion" onClick={()=>setPrompt(text)}><Icon size={16}/><span>{text}</span></Button>)}</>}
  {messages.map((m,i)=><div key={i} className={`chat-message ${m.role}`}><div className="mb-1 text-[10px] font-medium text-muted-foreground">{m.role==='user'?'YOU':'DAYLIGHT'}</div>{m.text}</div>)}
  {busy&&<div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="animate-spin" size={15}/>Working on your schedule…</div>}
  {proposal&&<div className="proposal"><strong>{['create','update','delete'].map(action=>{const n=proposal.changes.filter(c=>c.action===action).length;return n?`${n} ${action==='create'?'adding':action==='update'?'updating':'deleting'}`:'';}).filter(Boolean).join(' · ')}</strong><p className="mt-2">{proposal.summary}</p><div className="proposal-list">{proposal.changes.map((c,i)=><div key={i} className={`proposal-row category-${c.action==='delete'?'School':c.category}`}><div className="flex items-center gap-2"><span className="category-dot"/>{c.action==='delete'?events.find(e=>e.id===c.id)?.title??'Event':c.title}</div><small>{c.action==='delete'?'Delete':`${c.action==='create'?'Add':'Move'} · ${format(new Date(c.starts_at),'EEE, MMM d · h:mm a')}`}</small></div>)}</div>{conflicts>0&&<p className="mb-3 text-destructive">{conflicts} proposed events overlap. Review before applying.</p>}<div className="flex gap-2"><Button disabled={busy} onClick={()=>void apply()}>Apply</Button><Button disabled={busy} variant="outline" onClick={()=>{setProposal(null);setMessages(m=>[...m,{role:'assistant',text:'Proposal cancelled. Your calendar is unchanged.'}]);}}>Cancel</Button></div></div>}
  {error&&<p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
 </div><form className="ai-composer" onSubmit={e=>{e.preventDefault();void send();}}><textarea aria-label="Message AI Assistant" placeholder="What’s on your mind?" value={prompt} maxLength={6000} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void send();}}}/><div className="composer-footer"><span>Daylight AI</span><Button size="icon" aria-label="Send message" disabled={busy||!prompt.trim()}><ArrowUp/></Button></div><details className="mt-2 text-[10px] text-muted-foreground"><summary className="cursor-pointer">Scheduling date range</summary><div className="mt-2 grid grid-cols-2 gap-2"><Input aria-label="Scheduling from" type="date" value={from} onChange={e=>setFrom(e.target.value)}/><Input aria-label="Scheduling through" type="date" value={to} onChange={e=>setTo(e.target.value)}/></div></details></form></aside>;
}
