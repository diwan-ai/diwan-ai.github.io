// Small helpers to reuse the markdown texts from the Diwan repos on the site.
import { marked } from 'marked';

/**
 * Clean a repo markdown file for the web:
 * remove the banner image, the <div dir="rtl"> wrapper and the language link line,
 * and turn relative links into full GitHub links.
 * Returns { title, body } where title is the first "# " heading.
 */
export function cleanDoc(md, repoBlob) {
  let text = md
    .replace(/<p[^>]*>\s*<img[^>]*>\s*<\/p>/gi, '')
    // Badge lines ([![label](image)](link)) and the <p align="center"> that wraps them are for GitHub only.
    .replace(/^\s*\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\s*$/gm, '')
    .replace(/<\/?p[^>]*>/gi, '')
    .replace(/<\/?div[^>]*>/gi, '')
    .replace(/^\[(English|العربية)\]\([^)]*\)\s*$/gm, '');
  // Relative links such as (METHOD.md) or (data/targets.yaml) point to the repo on GitHub.
  text = text.replace(/\]\((?!https?:|#|mailto:)([^)]+)\)/g, (_, href) => `](${repoBlob}${href.replace(/^\.\//, '')})`);
  const m = text.match(/^#\s+(.+)$/m);
  const title = m ? m[1].trim() : '';
  if (m) text = text.replace(m[0], '');
  return { title, body: text.trim() };
}

/** Split a body into its intro (text before the first "## ") and its "## " sections. */
export function sections(body) {
  const parts = body.split(/^##\s+/m);
  const intro = parts.shift().trim();
  return {
    intro,
    list: parts.map((p) => {
      const nl = p.indexOf('\n');
      return { title: p.slice(0, nl).trim(), body: p.slice(nl + 1).trim() };
    }),
  };
}

/** The paragraphs of a markdown block (split on blank lines). */
export function paragraphs(md) {
  return md.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** List items like "- **Title:** text" -> [{ title, text }]. */
export function boldList(md) {
  return md
    .split('\n')
    .map((l) => l.match(/^\s*(?:[-*]|\d+\.)\s+\*\*(.+?)\*\*\s*(.*)$/))
    .filter(Boolean)
    .map(([, title, text]) => ({ title: title.replace(/[:.]\s*$/, ''), text: text.trim() }));
}

/** Markdown to HTML. Tables get a wrapper so they can scroll or turn into cards. */
export function render(md) {
  return marked.parse(md, { gfm: true }).replace(/<table>([\s\S]*?)<\/table>/g, (_, inner) => {
    // Copy each header text into data-label on its cells, so small screens can show rows as cards.
    const heads = [...inner.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;'));
    const body = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (row, cells) => {
      let i = 0;
      return `<tr>${cells.replace(/<td([^>]*)>/g, (m, attrs) => `<td${attrs} data-label="${heads[i++] ?? ''}">`)}</tr>`;
    });
    return `<div class="table-wrap"><table>${body}</table></div>`;
  });
}

/** Markdown inline text (no <p>) to HTML. */
export function inline(md) {
  return marked.parseInline(md);
}

/** Plain text from markdown, for meta descriptions. */
export function plain(md) {
  return md
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cut text at a word edge for meta descriptions. */
export function clip(text, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[،,;:]$/, '') + '…';
}

/**
 * A meta description of 120-160 characters: short texts get the filler sentences added, long texts are clipped.
 */
export function fitDesc(text, fillers = []) {
  let out = String(text || '').trim();
  for (const f of fillers) {
    if (out.length >= 120) break;
    out = `${out.replace(/[.。]?$/, '.')} ${f}`.replace(/\.\./g, '.').replace(/:\./g, ':').trim();
  }
  return clip(out, 158);
}

/** A <title> of 60 characters at most: with the site name when it fits, else without, else clipped. */
export function fitTitle(title, siteName) {
  const full = `${title} | ${siteName}`;
  if (full.length <= 60) return full;
  if (title.length <= 60) return title;
  return clip(title, 59);
}
