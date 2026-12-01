import { describe, expect, it } from 'vitest';
import { defaultSchedulingPreferences, preferencesSchema, schedulingContext, schedulingPreferencesSchema, schedulingRange } from './scheduling-preferences';

describe('Saved scheduling preferences', () => {
  it('provides the selected work hours to AI scheduling', () => {
    expect(schedulingContext({ ...defaultSchedulingPreferences, work_start: '09:00', work_end: '17:30' }, 'UTC', new Date('2026-12-01T12:00:00Z')).work_hours).toMatchObject({ start: '09:00', end: '17:30' });
    expect(schedulingPreferencesSchema.safeParse({ ...defaultSchedulingPreferences, work_start: '17:30', work_end: '09:00' }).success).toBe(false);
  });
  it('provides only selected workdays and rejects an empty workweek', () => {
    expect(schedulingContext({ ...defaultSchedulingPreferences, work_days: [1, 3, 5] }, 'UTC', new Date('2026-12-01T12:00:00Z')).work_hours.days).toEqual(['Monday', 'Wednesday', 'Friday']);
    expect(schedulingPreferencesSchema.safeParse({ ...defaultSchedulingPreferences, work_days: [] }).success).toBe(false);
  });
  it('provides selected focus categories without changing them', () => {
    expect(schedulingContext({ ...defaultSchedulingPreferences, focus_categories: ['School', 'Other'] }, 'UTC', new Date('2026-12-01T12:00:00Z')).focus_categories).toEqual(['School', 'Other']);
    expect(schedulingPreferencesSchema.safeParse({ ...defaultSchedulingPreferences, focus_categories: ['Unknown'] }).success).toBe(false);
  });
  it('uses the saved time zone over the device zone for relative dates', () => {
    const context = schedulingContext({ ...defaultSchedulingPreferences, timezone: 'America/Los_Angeles' }, 'Asia/Tokyo', new Date('2026-11-30T06:38:00Z'));
    expect(context.timezone).toBe('America/Los_Angeles');
    expect(context.local_now).toBe('2026-11-29T22:38:00-08:00');
    expect(context.weekday).toBe('Sunday');
    expect(schedulingPreferencesSchema.safeParse({ ...defaultSchedulingPreferences, timezone: 'Invalid/Zone' }).success).toBe(false);
  });
  it('converts the scheduling range in the saved time zone across DST', () => {
    expect(schedulingRange('2026-03-08', '2026-03-08', 'America/Los_Angeles')).toEqual({ range_start: '2026-03-08T08:00:00.000Z', range_end: '2026-03-09T06:59:59.999Z' });
    expect(() => schedulingRange('2026-12-02', '2026-12-01', 'UTC')).toThrow();
  });
  it('validates work hours on the account save path', () => {
    const account = { display_name: '', theme: 'light', auto_apply: false, hidden_categories: [], default_view: 'timeGridWeek', ...defaultSchedulingPreferences };
    expect(preferencesSchema.safeParse(account).success).toBe(true);
    expect(preferencesSchema.safeParse({ ...account, work_start: '20:00', work_end: '08:00' }).success).toBe(false);
  });
});