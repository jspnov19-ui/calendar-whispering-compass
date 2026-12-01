import { useState } from 'react';
import { Clock3, Globe2, Target, Settings2, LogOut, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { categories } from '@/lib/calendar-model';
import { dayNames, preferencesSchema, type Preferences } from '@/lib/scheduling-preferences';

const views = [['dayGridMonth', 'Month'], ['timeGridWeek', 'Week'], ['timeGridDay', 'Day'], ['listMonth', 'Agenda']] as const;
export function PreferencesPanel({ preferences, onClose, onSave, onSignOut }: {
  preferences: Preferences; onClose: () => void; onSave: (next: Preferences) => Promise<void>; onSignOut: () => Promise<void>;
}) {
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [draft, setDraft] = useState<Preferences>({ ...preferences, timezone: preferences.timezone || deviceZone });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const zoneOptions = [...new Set([draft.timezone, deviceZone, 'UTC', ...Intl.supportedValuesOf('timeZone')])].sort();
  async function submit() {
    setError('');
    const validated = preferencesSchema.safeParse(draft);
    if (!validated.success) { setError(validated.error.issues[0]?.message ?? 'Please check your preferences.'); return; }
    setBusy(true);
    try { await onSave(validated.data); onClose(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Preferences were not saved.'); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent className="preferences-dialog">
      <DialogTitle className="flex items-center gap-2 tracking-normal"><Settings2 size={19} className="text-primary"/>Settings</DialogTitle>
      <DialogDescription className="sr-only">Account and scheduling preferences</DialogDescription>
      <form onSubmit={e => { e.preventDefault(); void submit(); }} className="min-w-0">
        <fieldset disabled={busy} className="min-w-0">
          <Tabs defaultValue="preferences">
            <TabsList className="mb-5 w-full"><TabsTrigger value="general" className="flex-1">General</TabsTrigger><TabsTrigger value="preferences" className="flex-1">Preferences</TabsTrigger></TabsList>
            <TabsContent value="general" className="space-y-5">
              <label className="form-label">Display name<Input value={draft.display_name} maxLength={100} onChange={e => setDraft({ ...draft, display_name: e.target.value })}/></label>
              <label className="form-label">Default view<select className="form-select" value={draft.default_view} onChange={e => { const view = views.find(v => v[0] === e.target.value); if (view) setDraft({ ...draft, default_view: view[0] }); }}>{views.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <div className="flex items-center justify-between gap-4 text-sm"><label htmlFor="auto-apply">Auto-apply AI changes without conflicts</label><Switch id="auto-apply" checked={draft.auto_apply} onCheckedChange={auto_apply => setDraft({ ...draft, auto_apply })}/></div>
            </TabsContent>
            <TabsContent value="preferences" className="space-y-6">
              <section className="space-y-3"><h2 className="preferences-section-title"><Clock3 size={16}/>Work hours</h2>
                <div className="form-grid"><label className="form-label">Start time<Input type="time" required value={draft.work_start} onChange={e => setDraft({ ...draft, work_start: e.target.value })}/></label><label className="form-label">End time<Input type="time" required value={draft.work_end} onChange={e => setDraft({ ...draft, work_end: e.target.value })}/></label></div>
                <div className="form-label">Workdays<div className="workday-selector">{[1, 2, 3, 4, 5, 6, 0].map(day => <Button type="button" key={day} variant="outline" aria-label={dayNames[day]} aria-pressed={draft.work_days.includes(day)} className={draft.work_days.includes(day) ? 'workday selected' : 'workday'} onClick={() => setDraft({ ...draft, work_days: draft.work_days.includes(day) ? draft.work_days.filter(d => d !== day) : [...draft.work_days, day] })}>{dayNames[day]?.slice(0, 3)}</Button>)}</div></div>
              </section>
              <section className="space-y-3"><h2 className="preferences-section-title"><Target size={16}/>Focus categories</h2><div className="grid grid-cols-2 gap-x-4 gap-y-3">{categories.map(category => <label key={category} className={`flex items-center gap-2 text-sm category-${category}`}><Checkbox checked={draft.focus_categories.includes(category)} onCheckedChange={checked => setDraft({ ...draft, focus_categories: checked === true ? [...draft.focus_categories, category] : draft.focus_categories.filter(c => c !== category) })}/><span className="category-dot"/>{category}</label>)}</div></section>
              <section className="space-y-3"><h2 className="preferences-section-title"><Globe2 size={16}/>Time zone</h2><label className="form-label"><span className="sr-only">Scheduling time zone</span><select className="form-select" value={draft.timezone} onChange={e => setDraft({ ...draft, timezone: e.target.value })}>{zoneOptions.map(zone => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}</option>)}</select></label></section>
            </TabsContent>
          </Tabs>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <div className="preferences-footer"><Button type="button" size="icon" variant="ghost" aria-label="Sign out" title="Sign out" onClick={() => { setBusy(true); void onSignOut().catch(() => { setError('Sign out failed. Please try again.'); setBusy(false); }); }}><LogOut/></Button><div className="flex gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">{busy ? <Loader2 className="animate-spin"/> : <Save/>}{busy ? 'Saving…' : 'Save preferences'}</Button></div></div>
        </fieldset>
      </form>
    </DialogContent>
  </Dialog>;
}