// Markdown twin of /en/agent-ready-index/ for AI agents.
import { indexMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await indexMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
