// "Add to calendar": one .ics file per event.
import { getFeed } from '../../lib/updates.js';
import { icsFeed } from '../../lib/feeds.js';
export async function getStaticPaths() {
  return (await getFeed()).events.map((e) => ({ params: { id: e.id } }));
}
export async function GET({ params }) {
  return new Response(await icsFeed(params.id), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
