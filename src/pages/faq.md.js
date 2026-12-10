// Markdown twin of /faq/ for AI agents.
import { faqMd } from '../lib/machine.js';
export async function GET() {
  return new Response(await faqMd('ar'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
