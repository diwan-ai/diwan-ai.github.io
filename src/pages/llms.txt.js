// /llms.txt: a short map of the site for AI tools (llmstxt.org format).
import { llmsTxt } from '../lib/machine.js';
export async function GET() {
  return new Response(await llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
