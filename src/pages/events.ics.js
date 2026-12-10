// One calendar feed with every upcoming event (iCal). Subscribe to it in any calendar app.
import { icsFeed } from '../lib/feeds.js';
export async function GET() {
  return new Response(await icsFeed(), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
