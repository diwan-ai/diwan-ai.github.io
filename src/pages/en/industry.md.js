// Markdown twin of /en/industry/ for AI agents.
import { industriesMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await industriesMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
