// Markdown twin of /agent-ready-index/ for AI agents.
import { indexMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await indexMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
