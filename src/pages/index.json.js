// /index.json: a copy of the directory data (same as index.json in the diwan repo).
import { getIndex } from '../lib/data.js';
export async function GET() {
  return new Response(JSON.stringify(await getIndex(), null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
