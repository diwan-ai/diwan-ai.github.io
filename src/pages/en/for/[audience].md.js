// Markdown twin of a door page, for AI agents.
import { getCatalog } from '../../../lib/catalog.js';
import { doorMd } from '../../../lib/machine.js';
export async function getStaticPaths() {
  return (await getCatalog()).doors.map((d) => ({ params: { audience: d.id } }));
}
export async function GET({ params }) {
  return new Response(await doorMd(params.audience, 'en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
