"""Converte caderno Cesgranrio (2 colunas) + gabarito oficial em JSON do importador. Uso: parse_exam.py config.json"""
import sys, re, json, pymupdf, unicodedata
cfg = json.load(open(sys.argv[1]))
doc = pymupdf.open(cfg['prova'])
HEADER = [re.compile(p) for p in cfg.get('header_patterns', [])] + [re.compile(r'^_{5,}$'), re.compile(r'^RASCUNHO$'), re.compile(r'^GABARITO \d$')]
lines = []  # (texto, pagina, pagina_tem_imagem)
SYM = str.maketrans({'\uf02b': '+', '\uf02d': '−', '\uf03d': '=', '\uf0b4': '×', '\uf0b8': '÷', '\uf0a3': '≤', '\uf0b3': '≥', '\uf0b1': '±', '\uf028': '(', '\uf029': ')', '\uf0d7': '·', '\uf0e5': 'Σ', '\uf070': 'π', '\uf0ae': '→', '\uf0b0': '°'})
for pno in range(cfg.get('first_page', 2), len(doc)):
    page = doc[pno]; W = page.rect.width
    has_img = len(page.get_images()) > 0 or len(page.get_drawings()) > 60
    raw = page.get_text('dict')['blocks']
    blocks = []
    for b in raw:
        if b.get('type') != 0: continue
        txt_lines = []
        for ln in b['lines']:
            t = ''; sup = ''
            def flush_sup():
                global_t = ''
                v = sup.strip()
                if not v: return ''
                if v in ('a', 'o', 'os', 'as'): return {'a': 'ª', 'o': 'º', 'os': 'ºs', 'as': 'ªs'}[v]
                if v in ('th', 'st', 'nd', 'rd'): return v
                return '^' + v if len(v) == 1 else '^(' + v + ')'
            for sp in ln['spans']:
                st = sp['text']
                if (sp['flags'] & 1) and st.strip(): sup += st
                else:
                    if sup: t += flush_sup(); sup = ''
                    t += st
            if sup: t += flush_sup()
            t = t.translate(SYM)
            txt_lines.append(t)
        blocks.append((b['bbox'][0], b['bbox'][1], '\n'.join(txt_lines)))
    for col in (sorted([b for b in blocks if b[0] < W/2 - 10], key=lambda b: (b[1], b[0])), sorted([b for b in blocks if b[0] >= W/2 - 10], key=lambda b: (b[1], b[0]))):
        for b in col:
            for ln in b[2].split('\n'):
                ln = ln.replace('\t', ' ').strip()
                ln = re.sub('\u00ad$', '\x01', ln).replace('\u00ad', '')
                if not ln or any(h.search(ln) for h in HEADER): continue
                lines.append((ln, pno + 1, has_img))
# remove números de página isolados que seguem rodapé (já removido) — tratados pela lógica sequencial
N = cfg['total']
opt_re = re.compile(r'^\(([A-E])\)\s*(.*)')
idx_A = [i for i, (l, _, _) in enumerate(lines) if l.startswith('(A)')]
questions = []; expected = 1; prev_end = 0; passage = None
def join(ls):
    s = ''
    for l in ls:
        if s.endswith('\x01'): s = s[:-1] + l
        elif re.search(r'[a-zà-ú]-$', s) and re.match(r'[a-zà-ú]', l): s = s[:-1] + l
        else: s = (s + ' ' + l) if s else l
    return re.sub(r'\s+', ' ', s.replace('\x01', '')).strip()
for k, ia in enumerate(idx_A):
    # número da questão: última linha == expected antes de (A), depois de prev_end
    qi = None
    for j in range(ia - 1, prev_end - 1, -1):
        if lines[j][0] == str(expected): qi = j; break
    if qi is None: continue
    gap = [l for l, _, _ in lines[prev_end:qi]]
    # filtra números de linha/parágrafo/página isolados do texto-base
    gap_txt = [l for l in gap if not re.fullmatch(r'\d{1,3}', l)]
    if len(' '.join(gap_txt)) > 250: passage = join(gap_txt)
    stmt = join([l for l, _, _ in lines[qi + 1:ia]])
    # alternativas
    opts = {}; cur = None; j = ia; dados = None; end_limit = idx_A[k + 1] if k + 1 < len(idx_A) else len(lines)
    stop = j
    while j < end_limit:
        l = lines[j][0]; m = opt_re.match(l)
        if m: cur = m.group(1); opts[cur] = [m.group(2)]; stop = j
        elif cur == 'E' and re.match(r'^(Dados|Considere|Use|Utilize)\b.*:', l):
            extra = []
            while j < end_limit and not re.fullmatch(r'\d{1,3}', lines[j][0]) and len(extra) < 12: extra.append(lines[j][0]); j += 1
            dados = join(extra); stop = j - 1; break
        elif cur == 'E' and (re.fullmatch(r'\d{1,3}', l) or l.isupper() and len(l) > 6 or len(opts['E']) >= 6): break
        elif cur: opts[cur].append(l); stop = j
        j += 1
    prev_end = stop + 1
    pages = {lines[x][1] for x in range(qi, stop + 1)}; img = any(lines[x][2] for x in range(qi, stop + 1))
    questions.append({'number': expected, 'statement': stmt + (('\n\n' + dados) if dados else ''), 'options': {k2: join(v) for k2, v in opts.items()}, 'passage': passage, 'pages': sorted(pages), 'img': img})
    expected += 1
    if expected > N: break
# gabarito
gt = open(cfg['gabarito_txt']).read()
blocks = re.split(r'GABARITO\s+(\d)', gt)
key = {}
if cfg.get('gabarito_n') is None: key = {int(n): a for n, a in re.findall(r'(\d{1,2})\s*-\s*([A-E]|X|\*|N)', gt)}
for i in range(1, len(blocks), 2):
    if cfg.get('gabarito_n') is not None and int(blocks[i]) == cfg.get('gabarito_n'): key = {int(n): a for n, a in re.findall(r'(\d{1,2})\s*-\s*([A-E]|X|\*|N)', blocks[i + 1])}; break
def subject(n):
    for s in cfg['sections']:
        if s['from'] <= n <= s['to']: return s['subject']
out_q = []; problems = []; drafts = 0
uses_passage = re.compile(r'\btexto\b|\btext\b|\bpassage\b|according to|de acordo com o texto|no texto', re.I)
figure = re.compile(r'\bfigura\b|\bimagem\b|planilha|gráfico|ilustra|tabela a seguir|quadro a seguir|mostrad[ao] a seguir|apresentad[ao] a seguir|exibid[ao]|tela', re.I)
for q in questions:
    n = q['number']; ans = key.get(n)
    for old, new in cfg.get('overrides', {}).get(str(n), []):
        assert old in q['statement'], f'override Q{n} não encontrado: {old}'
        q['statement'] = q['statement'].replace(old, new)
    if len(q['options']) != 5: problems.append(f'Q{n}: {len(q["options"])} alternativas')
    shared = q['passage'] if (q['passage'] and (subject(n) in ('lingua-portuguesa', 'lingua-inglesa') or uses_passage.search(q['statement']))) else None
    needs_fig = (q['img'] and bool(figure.search(q['statement']))) or n in cfg.get('needs_figure', [])
    garbled = any((not v.strip()) or re.match(r'^\^', v) or re.fullmatch(r'\(?\d+\)?\s+\d+', v.strip()) or re.match(r'^[+−]\s', v) for v in q['options'].values())
    needs_fig = needs_fig or garbled
    if needs_fig: drafts += 1
    out_q.append({'number': n, 'subject': subject(n), 'statement': q['statement'], 'options': q['options'], 'answer': ans if ans in 'ABCDE' and ans else None,
                  'annulled': ans not in list('ABCDE') if ans else False, 'sharedText': shared, 'needsFigure': needs_fig})
    if not ans: problems.append(f'Q{n}: sem gabarito')
missing = sorted(set(range(1, N + 1)) - {q['number'] for q in questions})
if missing: problems.append(f'faltando: {missing}')
json.dump({'exam': cfg['exam'], 'position': cfg['position'], 'paper': {**cfg['paper'], 'finalKey': cfg.get('final_key', False)}, 'questions': out_q}, open(cfg['out'], 'w'), ensure_ascii=False, indent=1)
print(f"{cfg['out']}: {len(out_q)}/{N} questões, {drafts} dependem de figura, problemas: {problems[:12]}")
