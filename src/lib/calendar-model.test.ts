import { describe, expect, it } from 'vitest';
import { applyChanges, inverseChanges, expandRecurrence, demoEvents, conflictCount, type Change } from './calendar-model';
describe('Calendar scheduling', () => {
 it('undo restores a multi-event create/update/delete proposal', () => {
  const events = demoEvents(new Date('2026-11-29T12:00:00Z'));
  const first = events[0]; const second = events[1];
  if (!first || !second) throw new Error('Missing fixtures');
  const changes: Change[] = [{...first,action:'update',title:'Moved meeting'},{action:'delete',id:second.id},{...first,action:'create',id:crypto.randomUUID()}];
  expect(applyChanges(applyChanges(events,changes),inverseChanges(events,changes)).sort((a,b)=>a.id.localeCompare(b.id))).toEqual([...events].sort((a,b)=>a.id.localeCompare(b.id)));
 });
 it('creates Monday Wednesday Friday deep work across four weeks', () => {
  const first = demoEvents(new Date(2026,10,30))[0];
  if (!first) throw new Error('Missing fixture');
  const events = expandRecurrence({...first, starts_at:new Date(2026,10,30,9).toISOString(), ends_at:new Date(2026,10,30,11).toISOString()},'weekly',[1,3,5],new Date(2026,11,27,23,59));
  expect(events).toHaveLength(12);
  expect(events.filter(e=>new Date(e.starts_at).getDay()===3)).toHaveLength(4);
 });
 it('detects overlaps and excludes deleted events', () => {
  const first=demoEvents(new Date(2026,10,30))[0];
  if(!first) throw new Error('Missing fixture');
  const create: Change={...first,action:'create',id:crypto.randomUUID()};
  expect(conflictCount([first],[create])).toBe(1);
  expect(conflictCount([first],[{action:'delete',id:first.id},create])).toBe(0);
 });
});