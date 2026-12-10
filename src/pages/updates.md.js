// Markdown twin of /updates/ for AI agents.
import { updatesMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await updatesMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
