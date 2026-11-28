// Gera uma variante do Worker com o frontend embutido (para deploy a partir de ambientes onde o upload de
// Static Assets não é possível, ex.: atrás de proxy que reescreve Authorization). O deploy padrão (CI/Workers Builds) usa Static Assets.
import { readdirSync, statSync, mkdirSync, rmSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
const OUT = '.local/embedded'; rmSync(OUT, { recursive: true, force: true }); mkdirSync(join(OUT, 'files'), { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain' };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk('dist').filter((p) => !p.endsWith('_headers'));
let imports = '', map = '';
files.forEach((p, i) => { const rel = '/' + relative('dist', p).split('\\').join('/'); copyFileSync(p, join(OUT, 'files', `f${i}.bin`)); imports += `import f${i} from './files/f${i}.bin';\n`; map += `  ${JSON.stringify(rel)}: [f${i}, ${JSON.stringify(types[extname(p)] ?? 'application/octet-stream')}],\n`; });
writeFileSync(join(OUT, 'entry.ts'), `import api from '../../worker/index';
${imports}
const FILES: Record<string, [ArrayBuffer, string]> = {
${map}};
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" };
export default {
  fetch(req: Request, env: never, ctx: ExecutionContext) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return api.fetch(req, env, ctx);
    const hit = FILES[url.pathname] ?? (url.pathname.startsWith('/assets/') ? undefined : FILES['/index.html']);
    if (!hit) return new Response('Not found', { status: 404 });
    const cache = url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
    return new Response(hit[0], { headers: { 'content-type': hit[1], 'cache-control': cache, ...SEC } });
  },
};
`);
console.log(`embedded ${files.length} arquivos`);
