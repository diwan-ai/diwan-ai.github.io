// /.well-known/security.txt (RFC 9116). Expires one year after the build.
export function GET() {
  const expires = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  const body = [
    'Contact: https://github.com/diwan-ai/.github/issues',
    `Expires: ${expires}`,
    'Preferred-Languages: ar, en',
    'Canonical: https://diwan-ai.github.io/.well-known/security.txt',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
