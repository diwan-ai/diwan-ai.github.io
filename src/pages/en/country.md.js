// Markdown twin of /en/country/ for AI agents.
import { countriesMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await countriesMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
