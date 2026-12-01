import { z } from 'zod';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { categories } from './calendar-model';

export function isTimeZone(value: string) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: value }); return true; }
  catch { return false; }
}
const clockSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a valid time.');
export const schedulingFields = {
  work_start: clockSchema,
  work_end: clockSchema,
  work_days: z.array(z.number().int().min(0).max(6)).min(1, 'Choose at least one workday.').max(7).refine(days => new Set(days).size === days.length, 'Choose each day only once.'),
  focus_categories: z.array(z.enum(categories)).max(categories.length).refine(items => new Set(items).size === items.length, 'Choose each category only once.'),
  timezone: z.string().max(100).refine(value => value === '' || isTimeZone(value), 'Choose a valid time zone.'),
};
export const schedulingPreferencesSchema = z.object(schedulingFields).refine(p => p.work_end > p.work_start, { message: 'Work hours must end after they start.', path: ['work_end'] });
export type SchedulingPreferences = z.infer<typeof schedulingPreferencesSchema>;
export const defaultSchedulingPreferences: SchedulingPreferences = {
  work_start: '08:00', work_end: '20:00', work_days: [1, 2, 3, 4, 5], focus_categories: ['Other'], timezone: '',
};
export const preferencesSchema = z.object({
  display_name: z.string().max(100), theme: z.enum(['light', 'dark']), auto_apply: z.boolean(),
  hidden_categories: z.array(z.string()), default_view: z.enum(['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listMonth']),
  ...schedulingFields,
}).refine(p => p.work_end > p.work_start, { message: 'Work hours must end after they start.', path: ['work_end'] });
export type Preferences = z.infer<typeof preferencesSchema>;
export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function schedulingContext(preferences: SchedulingPreferences, deviceZone: string, now: Date) {
  const saved = schedulingPreferencesSchema.parse(preferences);
  const timezone = saved.timezone || (isTimeZone(deviceZone) ? deviceZone : 'UTC');
  return {
    timezone,
    local_now: formatInTimeZone(now, timezone, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    weekday: formatInTimeZone(now, timezone, 'EEEE'),
    work_hours: { start: saved.work_start, end: saved.work_end, days: saved.work_days.map(day => dayNames[day]) },
    focus_categories: saved.focus_categories,
  };
}
export function schedulingRange(from: string, to: string, timezone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || !isTimeZone(timezone)) throw new Error('Choose valid scheduling dates and a time zone.');
  const start = fromZonedTime(`${from}T00:00:00`, timezone);
  const end = fromZonedTime(`${to}T23:59:59.999`, timezone);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) throw new Error('The end date must follow the start date.');
  return { range_start: start.toISOString(), range_end: end.toISOString() };
}