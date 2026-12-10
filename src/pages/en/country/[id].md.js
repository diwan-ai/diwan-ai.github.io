// Markdown twin of a country page, for AI agents.
import { getCountries } from '../../../lib/data.js';
import { countryMd } from '../../../lib/machine.js';
export async function getStaticPaths() {
  return (await getCountries()).map((c) => ({ params: { id: c.id } }));
}
export async function GET({ params }) {
  return new Response(await countryMd(params.id, 'en'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
