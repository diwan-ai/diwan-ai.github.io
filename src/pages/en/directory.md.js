// Markdown twin of /en/directory/ for AI agents.
import { directoryMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await directoryMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
