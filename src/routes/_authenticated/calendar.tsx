import { lazy, Suspense } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { calendarQuery } from '@/lib/calendar-query';
const Workspace=lazy(()=>import('@/components/calendar/workspace').then(m=>({default:m.Workspace})));
export const Route=createFileRoute('/_authenticated/calendar')({
 head:()=>({meta:[{title:'My Calendar · Daylight'},{name:'description',content:'Your private Daylight calendar and AI scheduling assistant.'},{property:'og:title',content:'My Calendar · Daylight'},{property:'og:description',content:'Make room for what matters with your Daylight calendar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 loader:({context})=>context.queryClient.ensureQueryData(calendarQuery),
 component:Calendar,
});
function Calendar(){const {data}=useSuspenseQuery(calendarQuery);return <Suspense fallback={<div className="loading-screen">Opening your calendar…</div>}><Workspace initialEvents={data.events} profile={data.profile}/></Suspense>;}
