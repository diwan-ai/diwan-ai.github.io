// Markdown twin of /events/ for AI agents.
import { eventsMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await eventsMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
