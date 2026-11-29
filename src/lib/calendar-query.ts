import { queryOptions } from '@tanstack/react-query';
import { loadCalendar } from './calendar.functions';
export const calendarQuery = queryOptions({ queryKey: ['calendar'], queryFn: () => loadCalendar(), staleTime: 30_000 });
