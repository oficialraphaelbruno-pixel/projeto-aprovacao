import { describe, it, expect } from 'vitest';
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
