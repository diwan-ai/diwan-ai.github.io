// Markdown twin of /en/events/ for AI agents.
import { eventsMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await eventsMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
