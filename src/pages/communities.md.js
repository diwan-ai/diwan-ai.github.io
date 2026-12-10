// Markdown twin of /communities/ for AI agents.
import { communitiesMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await communitiesMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
