/**
 * Renderizador de markdown seguro: gera elementos React (nunca injeta HTML bruto vindo da IA ou do banco),
 * exceto a saída do KaTeX (trust: false, gerada localmente a partir do LaTeX). Proteção contra XSS por construção.
 */
import { Fragment, type ReactNode, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function Tex({ src, block }: { src: string; block?: boolean }) {
  const html = useMemo(() => { try { return katex.renderToString(src, { displayMode: block, throwOnError: false, trust: false, strict: 'ignore', output: 'html' }); } catch { return null; } }, [src, block]);
  if (!html) return <code>{src}</code>;
  return <span className={block ? 'block my-2 overflow-x-auto' : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}
export function Latex({ src, block }: { src: string; block?: boolean }) { return <Tex src={src} block={block} />; }

function inline(text: string, key = 0): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\$\$[^$]+\$\$|\$[^$\n]+\$|\\\([^)]*\\\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)|\[\d+\])/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0]; const k = `${key}-${i++}`;
    if (t.startsWith('$$')) out.push(<Tex key={k} src={t.slice(2, -2)} block />);
    else if (t.startsWith('$')) out.push(<Tex key={k} src={t.slice(1, -1)} />);
    else if (t.startsWith('\\(')) out.push(<Tex key={k} src={t.slice(2, -2)} />);
    else if (t.startsWith('`')) out.push(<code key={k}>{t.slice(1, -1)}</code>);
    else if (t.startsWith('**')) out.push(<strong key={k}>{inline(t.slice(2, -2), i)}</strong>);
    else if (/^\[\d+\]$/.test(t)) out.push(<sup key={k} className="text-primary font-semibold">{t}</sup>);
    else if (t.startsWith('[')) { const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t)!; out.push(<a key={k} href={mm[2]} target={mm[2].startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer nofollow">{mm[1]}</a>); }
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = useMemo(() => {
    const lines = text.replace(/\r/g, '').split('\n');
    const nodes: ReactNode[] = [];
    let i = 0; let k = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^```/.test(line)) { const buf: string[] = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; nodes.push(<pre key={k++}><code>{buf.join('\n')}</code></pre>); continue; }
      if (/^\$\$\s*$/.test(line) || /^\\\[\s*$/.test(line)) { const buf: string[] = []; i++; while (i < lines.length && !/^(\$\$|\\\])\s*$/.test(lines[i])) buf.push(lines[i++]); i++; nodes.push(<Tex key={k++} src={buf.join('\n')} block />); continue; }
      const h = /^(#{1,4})\s+(.*)/.exec(line);
      if (h) { const Tag = (`h${Math.min(3, h[1].length)}`) as 'h1'; nodes.push(<Tag key={k++}>{inline(h[2], k)}</Tag>); i++; continue; }
      if (/^\s*[-*•]\s+/.test(line)) { const items: string[] = []; while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*•]\s+/, '')); nodes.push(<ul key={k++}>{items.map((it, j) => <li key={j}>{inline(it, j)}</li>)}</ul>); continue; }
      if (/^\s*\d+[.)]\s+/.test(line)) { const items: string[] = []; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, '')); nodes.push(<ol key={k++}>{items.map((it, j) => <li key={j}>{inline(it, j)}</li>)}</ol>); continue; }
      if (/^\|.*\|\s*$/.test(line)) {
        const rows: string[][] = [];
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) { if (!/^\|[\s:|-]+\|\s*$/.test(lines[i])) rows.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim())); i++; }
        nodes.push(<table key={k++}><thead><tr>{rows[0]?.map((c, j) => <th key={j}>{inline(c, j)}</th>)}</tr></thead><tbody>{rows.slice(1).map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j}>{inline(c, j)}</td>)}</tr>)}</tbody></table>);
        continue;
      }
      if (/^>\s?/.test(line)) { const buf: string[] = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); nodes.push(<blockquote key={k++}>{inline(buf.join(' '), k)}</blockquote>); continue; }
      if (!line.trim()) { i++; continue; }
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*[-*•]\s|\s*\d+[.)]\s|\||>|\$\$)/.test(lines[i])) buf.push(lines[i++]);
      if (!buf.length) { buf.push(lines[i++]); }
      nodes.push(<p key={k++}>{buf.map((b, j) => <Fragment key={j}>{j > 0 && <br />}{inline(b, j)}</Fragment>)}</p>);
    }
    return nodes;
  }, [text]);
  return <div className={`prose-pa ${className ?? ''}`}>{blocks}</div>;
}
