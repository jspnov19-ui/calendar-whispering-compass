import { z } from 'zod';
import { RRule } from 'rrule';
import { addDays, addHours, startOfWeek } from 'date-fns';

export const categories = ['School', 'Personal', 'Clubs', 'Other', 'Homework'] as const;
const legacyCategoryNames: Record<string, typeof categories[number]> = { Work: 'School', Health: 'Clubs', Focus: 'Other' };
export const normalizeCategory = (category: string): string => legacyCategoryNames[category] ?? category;
export const eventSchema = z.object({
  id: z.string().uuid(), title: z.string().trim().min(1).max(200),
  starts_at: z.string().datetime({ offset: true }), ends_at: z.string().datetime({ offset: true }),
  all_day: z.boolean(), category: z.enum(categories), location: z.string().max(1000), notes: z.string().max(10000),
  series_id: z.string().uuid().nullable(), recurrence_rule: z.string().max(1000),
});
export type CalendarEvent = z.infer<typeof eventSchema>;
export type Change = (CalendarEvent & { action: 'create' | 'update' }) | { action: 'delete'; id: string };
export const changesSchema = z.array(z.union([
  eventSchema.extend({ action: z.enum(['create', 'update']) }).refine(e => Date.parse(e.ends_at) > Date.parse(e.starts_at), 'End must be after start'),
  z.object({ action: z.literal('delete'), id: z.string().uuid() }),
])).min(1).max(400);

export function applyChanges(events: CalendarEvent[], changes: Change[]) {
  const result = new Map(events.map(e => [e.id, e]));
  for (const change of changes) {
    if (change.action === 'delete') result.delete(change.id);
    else { const { action: _action, ...event } = change; result.set(event.id, event); }
  }
  return [...result.values()];
}
export function inverseChanges(events: CalendarEvent[], changes: Change[]): Change[] {
  return [...changes].reverse().flatMap<Change>(change => {
    const prior = events.find(e => e.id === change.id);
    if (change.action === 'create') return [{ action: 'delete' as const, id: change.id }];
    return prior ? [{ ...prior, action: change.action === 'delete' ? 'create' as const : 'update' as const }] : [];
  });
}
export function conflictCount(events: CalendarEvent[], changes: Change[]) {
  const affected = new Set(changes.map(c => c.id));
  const untouched = events.filter(e => !affected.has(e.id));
  const proposed = changes.filter(c => c.action !== 'delete');
  return proposed.filter((a, i) => [...untouched, ...proposed.slice(0, i)].some(b =>
    !a.all_day && !b.all_day && Date.parse(a.starts_at) < Date.parse(b.ends_at) && Date.parse(b.starts_at) < Date.parse(a.ends_at)
  )).length;
}

export type RepeatMode = 'none' | 'daily' | 'weekly' | 'monthly';
// RRule's floating UTC dates represent local wall-clock components, so recurrence
// stays at the same local hour across daylight-saving changes.
export function expandRecurrence(event: CalendarEvent, mode: RepeatMode, weekdays: number[], until: Date): CalendarEvent[] {
  if (mode === 'none') return [event];
  const start = new Date(event.starts_at);
  const floating = (d: Date) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()));
  const days = [RRule.SU, RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA];
  const rule = new RRule({ freq: mode === 'daily' ? RRule.DAILY : mode === 'weekly' ? RRule.WEEKLY : RRule.MONTHLY,
    dtstart: floating(start), until: floating(until), ...(mode === 'weekly' ? { byweekday: weekdays.flatMap(d => days[d] ? [days[d]] : []) } : {}),
  });
  const dates = rule.all((_date, i) => i < 400);
  const series = event.series_id ?? crypto.randomUUID();
  const duration = Date.parse(event.ends_at) - Date.parse(event.starts_at);
  return dates.map((d, i) => {
    const local = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes());
    return { ...event, id: i === 0 ? event.id : crypto.randomUUID(), series_id: series, recurrence_rule: rule.toString(), starts_at: local.toISOString(), ends_at: new Date(local.getTime() + duration).toISOString() };
  });
}

const starter: [string, number, number, number, typeof categories[number], string][] = [
 ['Morning focus',0,9,1.5,'Other',''],['Weekly team sync',0,11,1,'School','Google Meet'],['Lunch with Sarah',0,13,1,'Personal','Little Collins'],['Product planning',0,15,1.5,'School','Studio'],
 ['Deep work',1,9,2,'Other',''],['Design review',1,12,1,'School','Google Meet'],['Strength training',1,16,1,'Clubs',''],
 ['Morning focus',2,9,1.5,'Other',''],['Coffee with Alex',2,11,1,'Personal',''],['Website exploration',2,14,2,'School',''],
 ['Deep work',3,9,2,'Other',''],['Project check-in',3,12,1,'School','Google Meet'],['Evening run',3,16,1,'Clubs',''],
 ['Morning focus',4,9,1.5,'Other',''],['Weekly wrap-up',4,12,1,'School',''],['Dinner with friends',4,17,1.5,'Personal',''],
];
export function demoEvents(now: Date): CalendarEvent[] {
  const monday = startOfWeek(now, { weekStartsOn: 1 });
  return starter.map(([title, day, hour, duration, category, location], i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12,'0')}`, title,
    starts_at: addHours(addDays(monday,day),hour).toISOString(), ends_at: addHours(addDays(monday,day),hour+duration).toISOString(),
    all_day: false, category, location, notes: '', series_id: null, recurrence_rule: '',
  }));
}
