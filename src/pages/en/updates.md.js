// Markdown twin of /en/updates/ for AI agents.
import { updatesMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await updatesMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
