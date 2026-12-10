// Markdown twin of /en/company/ for AI agents.
import { companiesMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await companiesMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
