// Markdown twin of /about/ for AI agents.
import { aboutMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await aboutMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
