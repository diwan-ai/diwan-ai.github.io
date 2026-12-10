// Markdown twin of /en/about/ for AI agents.
import { aboutMd } from '../../lib/machine.js';
export async function GET() {
  return new Response(await aboutMd('en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
