import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
const Workspace=lazy(()=>import('@/components/calendar/workspace').then(m=>({default:m.Workspace})));

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head:()=>({meta:[{title:'Daylight · Calendar & AI Assistant'},{name:'description',content:'Plan your days with Daylight, a calm calendar with an intelligent scheduling assistant.'},{property:'og:title',content:'Daylight · Calendar & AI Assistant'},{property:'og:description',content:'Make room for what matters with a calendar and AI scheduling assistant.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <ClientOnly fallback={<div className="loading-screen">Opening Daylight…</div>}><Suspense fallback={<div className="loading-screen">Opening Daylight…</div>}><Workspace demo/></Suspense></ClientOnly>;
}
