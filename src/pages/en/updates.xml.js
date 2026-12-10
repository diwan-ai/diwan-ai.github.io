// RSS 2.0 feed of the last 50 updates (English).
import { rssFeed } from '../../lib/feeds.js';
export async function GET() {
  return new Response(await rssFeed('en'), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
