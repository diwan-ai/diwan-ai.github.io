// Share images for hub, door, company and topic pages (/og/page/<lang>/<key>.png). See lib/og.js.
import { pageCards, cardResponse } from '../../../../lib/og.js';

export async function getStaticPaths() {
  return (await pageCards()).map((card) => ({ params: { lang: card.lang, key: card.key }, props: { card } }));
}

export function GET({ props }) {
  return cardResponse(props.card);
}
