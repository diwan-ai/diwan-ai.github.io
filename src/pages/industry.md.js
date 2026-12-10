// Markdown twin of /industry/ for AI agents.
import { industriesMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await industriesMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
