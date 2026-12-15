import { describe, it, expect } from 'vitest';
import { numberToWords, makeNumberItems, compareWords, ordinalWords, ordinalShort, yearWords, scoreUK } from '../src/lib/english';
import { sinoKorean, nativeKorean, makeKoreanNumberItems } from '../src/lib/korean';
import { gradePlacement, placementBank, blockMaxLevel } from '../worker/lib/placement';
import { pickModel, isReasoningModel } from '../worker/lib/openai';
import { parseNewsRss, parseOfficialPage, decodeHtml, NEWS_CONFIG } from '../worker/lib/contest-news';
import { review, preview, retrievability } from '../worker/lib/fsrs';
import { chunkPages, cleanText } from '../worker/lib/chunk';
import { levelForXp, xpForLevel, gameXp } from '../worker/lib/gamification';
import { costBrl, type AiConfig } from '../worker/lib/budget';
import { buildSimulationReport } from '../worker/lib/services';
import { todayBR, weekStartBR, addDays } from '../worker/lib/dates';

const fresh = { due: new Date(), stability: 0, difficulty: 0, elapsedDays: 0, scheduledDays: 0, learningSteps: 0, reps: 0, lapses: 0, state: 0, lastReview: null };

describe('FSRS', () => {
  it('ordena intervalos Esqueci < Difícil < Bom < Fácil', () => {
    const p = preview(fresh, new Date('2026-01-01T12:00:00Z'));
    expect(p[1]).toBeLessThanOrEqual(p[2]); expect(p[2]).toBeLessThanOrEqual(p[3]); expect(p[3]).toBeLessThan(p[4]);
  });
  it('cartão maduro: "Bom" aumenta o intervalo e "Esqueci" registra lapso', () => {
    let s = review(fresh, 3, new Date('2026-01-01T12:00:00Z'));
    s = review(s, 3, new Date(s.due)); s = review(s, 3, new Date(s.due));
    const good = review(s, 3, new Date(s.due)); const again = review(s, 1, new Date(s.due));
    expect(good.scheduledDays).toBeGreaterThan(s.scheduledDays);
    expect(again.lapses).toBe(s.lapses + 1);
    expect(retrievability(good, new Date(good.due))).toBeGreaterThan(0.8);
  });
});

describe('segmentação de texto', () => {
  it('gera trechos com páginas e limite de tamanho', () => {
    const text = Array.from({ length: 60 }, (_, i) => `Parágrafo ${i} sobre o Conselho Monetário Nacional e a política monetária brasileira.`).join('\n\n');
    const chunks = chunkPages([{ n: 1, text }, { n: 2, text }], 300, 40);
    expect(chunks.length).toBeGreaterThan(3);
    for (const c of chunks) { expect(c.tokenCount).toBeLessThanOrEqual(400); expect(c.pageStart).toBeLessThanOrEqual(c.pageEnd); }
    expect(chunks.at(-1)!.pageEnd).toBe(2);
  });
  it('limpa hifenização e espaços', () => { expect(cleanText('finan-\nceiro   nacional')).toBe('financeiro nacional'); });
});

describe('gamificação', () => {
  it('XP da Arena é proporcional e tem teto', () => { expect(gameXp(0, 0)).toBe(10); expect(gameXp(11, 8)).toBe(70); expect(gameXp(40, 40)).toBe(80); });
  it('curva de níveis é monotônica', () => {
    expect(levelForXp(0)).toBe(1); expect(levelForXp(xpForLevel(5))).toBe(5); expect(levelForXp(xpForLevel(5) - 1)).toBe(4);
  });
});

describe('custos', () => {
  it('converte tokens em BRL com cache', () => {
    const cfg = { usdBrlRate: 5, prices: { m: { in: 1, cached: 0.1, out: 4 } } } as unknown as AiConfig;
    const c = costBrl(cfg, 'm', 1_000_000, 500_000, 250_000);
    expect(c.usd).toBeCloseTo(0.5 + 0.05 + 1, 6); expect(c.brl).toBeCloseTo(7.75, 6);
  });
});

describe('relatório de simulado', () => {
  it('aponta prioridades e pontos fortes', () => {
    const r = buildSimulationReport({ 'Conhecimentos Bancários': { correct: 2, total: 10 }, 'Informática': { correct: 9, total: 10 } }, { correct: 11, wrong: 9, blank: 0, annulled: 0, total: 20, durationSeconds: 1800 });
    expect(r).toContain('Prioridades de estudo: Conhecimentos Bancários (20%)'); expect(r).toContain('Pontos fortes: Informática');
  });
});

describe('datas (America/Sao_Paulo)', () => {
  it('semana começa na segunda', () => { expect(weekStartBR(new Date('2026-11-28T15:00:00Z'))).toBe('2026-11-23'); expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); });
  it('dia local antes da meia-noite UTC', () => { expect(todayBR(new Date('2026-11-29T01:30:00Z'))).toBe('2026-11-28'); });
});

describe('novidades do concurso (parsers)', () => {
  const rss = (titles: Array<[string, string, string]>) => `<rss><channel>${titles.map(([t, s, d]) => `<item><title>${t} - ${s}</title><link>https://news.google.com/rss/articles/${encodeURIComponent(t)}</link><pubDate>${d}</pubDate><source url="https://x">${s}</source></item>`).join('')}</channel></rss>`;
  const now = Date.parse('2026-12-12T12:00:00Z');
  it('Santa Luzia: aceita MG e descarta homônimos e outras prefeituras', () => {
    const xml = rss([
      ['Concurso Prefeitura de Santa Luzia MG: edital publicado', 'Nova Concursos', 'Wed, 02 Dec 2026 08:00:00 GMT'],
      ['Prefeitura de Santa Luzia - PB abre concurso', 'PCI Concursos', 'Wed, 02 Dec 2026 08:00:00 GMT'],
      ['Concurso Santa Luzia d&apos;Oeste tem vagas', 'X', 'Wed, 02 Dec 2026 08:00:00 GMT'],
      ['Prefeitura de Pedro Leopoldo - MG abre processo seletivo', 'PCI Concursos', 'Wed, 02 Dec 2026 08:00:00 GMT'],
      ['Santa Luzia inaugura praça', 'Jornal', 'Wed, 02 Dec 2026 08:00:00 GMT'],
    ]);
    const r = parseNewsRss(xml, NEWS_CONFIG['prefeitura-santa-luzia'], now);
    expect(r.map((i) => i.title)).toEqual(['Concurso Prefeitura de Santa Luzia MG: edital publicado']);
    expect(r[0].source).toBe('Nova Concursos'); expect(r[0].publishedAt).toBe('2026-12-02T08:00:00.000Z');
  });
  it('Bancário: BB e Caixa, ignora notícias antigas', () => {
    const xml = rss([
      ['Concurso Banco do Brasil 2027: novo edital em estudo', 'A', 'Wed, 02 Dec 2026 08:00:00 GMT'],
      ['Concurso Caixa: técnico bancário tem gabarito divulgado', 'B', 'Wed, 02 Dec 2026 08:00:00 GMT'],
      ['Concurso Banco do Brasil 2023: inscrições abertas', 'C', 'Mon, 02 Jan 2023 08:00:00 GMT'],
      ['Concurso do INSS abre vagas', 'D', 'Wed, 02 Dec 2026 08:00:00 GMT'],
    ]);
    expect(parseNewsRss(xml, NEWS_CONFIG['banco-do-brasil'], now).map((i) => i.source)).toEqual(['A', 'B']);
  });
  it('página oficial: documentos com data', () => {
    const off = NEWS_CONFIG['prefeitura-santa-luzia'].official!;
    const html = '<a href="https://anexos-r2.selecao.net.br/uploads/846/concursos/36/anexos/abc.pdf"><b>1ª Retificação</b> <span>11/11/2026</span></a><a href="/faleconosco/">Fale Conosco</a>';
    expect(parseOfficialPage(html, off)).toEqual([{ title: '1ª Retificação', url: 'https://anexos-r2.selecao.net.br/uploads/846/concursos/36/anexos/abc.pdf', source: off.source, official: true, publishedAt: '2026-11-11T12:00:00-03:00' }]);
  });
  it('decodifica Windows-1252 (travessão) quando não é UTF-8', () => {
    expect(decodeHtml(new Uint8Array([0x56, 0x49, 0x20, 0x96, 0x20, 0x45]).buffer)).toBe('VI – E');
  });
  it('decodifica Latin-1 quando não é UTF-8', () => {
    expect(decodeHtml(new Uint8Array([0x45, 0x53, 0x50, 0x45, 0x43, 0xcd, 0x46, 0x49, 0x43, 0x41, 0xc7, 0xc3, 0x4f]).buffer)).toBe('ESPECÍFICAÇÃO');
  });
});

describe('modelos da OpenAI (troca automática)', () => {
  const ids = ['gpt-4o-mini', 'gpt-4.1-nano', 'gpt-4.1-mini', 'gpt-5-mini', 'gpt-5-nano-2025-08-07', 'gpt-5.1-mini', 'gpt-4o-realtime-preview', 'text-embedding-3-small', 'gpt-image-1', 'o4-mini'];
  it('escolhe o equivalente mais novo da faixa', () => {
    expect(pickModel(ids, 'chat')).toBe('gpt-5.1-mini');
    expect(pickModel(ids, 'cheap')).toBe('gpt-4.1-nano');
    expect(pickModel(ids, 'chat', ['gpt-5.1-mini'])).toBe('gpt-5-mini');
    expect(pickModel(['text-embedding-3-small'], 'cheap')).toBeNull();
  });
  it('só envia reasoning para modelos de raciocínio', () => {
    expect(isReasoningModel('gpt-5-nano')).toBe(true); expect(isReasoningModel('o4-mini')).toBe(true); expect(isReasoningModel('gpt-4.1-nano')).toBe(false);
  });
});

describe('inglês (algorítmico)', () => {
  it('números por extenso', () => {
    expect(numberToWords(0)).toBe('zero'); expect(numberToWords(14)).toBe('fourteen'); expect(numberToWords(40)).toBe('forty'); expect(numberToWords(45)).toBe('forty-five');
    expect(numberToWords(350)).toBe('three hundred and fifty'); expect(numberToWords(1500)).toBe('one thousand five hundred'); expect(numberToWords(2005)).toBe('two thousand and five');
    const items = makeNumberItems(40);
    expect(items.every((x) => x.options.length === 4 && x.options.includes(x.answer) && new Set(x.options).size === 4)).toBe(true);
  });
  it('ordinais, anos e placares de futebol', () => {
    expect([1, 2, 3, 4, 5, 8, 9, 12, 20, 21, 22, 90].map(ordinalWords)).toEqual(['first', 'second', 'third', 'fourth', 'fifth', 'eighth', 'ninth', 'twelfth', 'twentieth', 'twenty-first', 'twenty-second', 'ninetieth']);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23].map(ordinalShort)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd']);
    expect(yearWords(1998)).toBe('nineteen ninety-eight'); expect(yearWords(2026)).toBe('twenty twenty-six'); expect(yearWords(2005)).toBe('two thousand and five');
    expect(yearWords(1905)).toBe('nineteen oh-five'); expect(yearWords(1900)).toBe('nineteen hundred'); expect(yearWords(2000)).toBe('two thousand');
    expect(scoreUK(2, 0)).toBe('two-nil'); expect(scoreUK(1, 1)).toBe('one all'); expect(scoreUK(0, 0)).toBe('nil-nil'); expect(scoreUK(3, 1)).toBe('three-one');
  });
  it('compara a fala palavra por palavra (contrações e pontuação)', () => {
    expect(compareWords("I'm studying right now.", 'I am studying right now').score).toBe(1);
    const r = compareWords('She works at a bank.', 'she work at the bank');
    expect(r.words.map((w) => w.ok)).toEqual([true, false, true, false, true]);
    expect(r.score).toBeLessThan(0.8);
    expect(compareWords('Let\'s take a break.', '').score).toBe(0);
  });
});

describe('coreano e nivelamento (algorítmico)', () => {
  it('números sino-coreanos e nativos', () => {
    expect(sinoKorean(25).ko).toBe('이십오'); expect(sinoKorean(10).ko).toBe('십'); expect(sinoKorean(16).ko).toBe('십육');
    expect(sinoKorean(5000).ko).toBe('오천'); expect(sinoKorean(10000).ko).toBe('만'); expect(sinoKorean(12000).ko).toBe('만이천'); expect(sinoKorean(0).ko).toBe('영');
    expect(nativeKorean(3).ko).toBe('셋'); expect(nativeKorean(25).ko).toBe('스물다섯'); expect(nativeKorean(25, true).ko).toBe('스물다섯');
    expect(nativeKorean(20, true).ko).toBe('스무'); expect(nativeKorean(21, true).ko).toBe('스물한'); expect(nativeKorean(1, true).ko).toBe('한'); expect(nativeKorean(4, true).ko).toBe('네');
    const items = makeKoreanNumberItems(40);
    expect(items.every((x) => x.options.length === 4 && x.options.includes(x.answer) && new Set(x.options).size === 4)).toBe(true);
  });
  it('fala em coreano é comparada sílaba por sílaba (espaços não importam)', () => {
    expect(compareWords('만나서 반가워요.', '만나서반가워요').score).toBe(1);
    expect(compareWords('감사합니다.', '감사함니다').score).toBeLessThan(1);
  });
  it('nivelamento: nível = último nível aprovado em sequência (≥ 60%)', () => {
    const bank = placementBank('ingles')!; const ans = (levels: string[]) => Object.fromEntries(bank.filter((q) => levels.includes(q.level)).map((q) => [q.id, q.answer]));
    expect(gradePlacement('ingles', {})!.level).toBe('Iniciante');
    expect(gradePlacement('ingles', ans(['A1']))!.level).toBe('A1');
    expect(gradePlacement('ingles', ans(['A1', 'A2']))!.level).toBe('A2');
    expect(gradePlacement('ingles', ans(['A2', 'B1']))!.level).toBe('Iniciante');
    expect(gradePlacement('ingles', ans(['A1', 'A2', 'B1', 'B2']))!.level).toBe('B2');
    expect(blockMaxLevel('Nível A1–A2')).toBe('A2'); expect(gradePlacement('coreano', ans([]))!.total).toBe(15);
    for (const slug of ['ingles', 'coreano']) for (const q of placementBank(slug)!) expect(new Set(q.options).size).toBe(4);
  });
});
