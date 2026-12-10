// Markdown twin of /en/communities/ for AI agents.
import { communitiesMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await communitiesMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
