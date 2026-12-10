// /llms-full.txt: every directory entry as plain markdown.
import { llmsFullTxt } from '../lib/machine.js';
export async function GET() {
  return new Response(await llmsFullTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
