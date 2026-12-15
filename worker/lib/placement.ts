/**
 * Teste de nivelamento por idioma. Itens originais, correção algorítmica (sem IA).
 * Regra: o aluno “passa” num nível se acertar ≥ 60% dele E tiver passado em todos os anteriores.
 * O nível final é o último aprovado (ou “Iniciante” se não passar no A1).
 */
export type Level = 'A1' | 'A2' | 'B1' | 'B2';
export interface PlacementItem { id: string; level: Level; prompt: string; options: string[]; answer: string; tip: string }

const it = (id: string, level: Level, prompt: string, answer: string, wrong: string[], tip: string): PlacementItem => ({ id, level, prompt, options: [answer, ...wrong], answer, tip });

const EN: PlacementItem[] = [
  it('en1', 'A1', 'She ___ a doctor.', 'is', ['are', 'am', 'be'], 'He/she/it + is.'),
  it('en2', 'A1', 'I ___ from Brazil.', 'am', ['is', 'are', 'be'], 'I + am.'),
  it('en3', 'A1', '___ you like coffee?', 'Do', ['Does', 'Are', 'Is'], 'Pergunta no presente com you: Do.'),
  it('en4', 'A1', 'There ___ two cats in the house.', 'are', ['is', 'be', 'am'], 'Plural: there are.'),
  it('en5', 'A1', 'Como se diz “obrigado” em inglês?', 'Thank you', ['Please', 'Sorry', 'Welcome'], 'Thank you / thanks.'),
  it('en6', 'A1', 'My brother ___ in São Paulo.', 'lives', ['live', 'living', 'is live'], 'He/she/it: verbo + s.'),
  it('en7', 'A2', 'Yesterday I ___ to the cinema.', 'went', ['go', 'gone', 'goes'], 'Passado de go: went.'),
  it('en8', 'A2', 'She ___ TV right now.', 'is watching', ['watches', 'watched', 'watch'], 'Agora: present continuous.'),
  it('en9', 'A2', 'I ___ visit my parents next weekend.', 'am going to', ['going to', 'will to', 'go to'], 'Plano: be going to.'),
  it('en10', 'A2', 'This is the ___ movie I have ever seen.', 'best', ['better', 'good', 'most good'], 'Superlativo de good: the best.'),
  it('en11', 'A2', 'How ___ money do you have?', 'much', ['many', 'more', 'lot'], 'Incontável (money): much.'),
  it('en12', 'A2', "He didn't ___ the email.", 'send', ['sent', 'sends', 'sending'], "Depois de didn't, verbo no infinitivo."),
  it('en13', 'B1', 'I have lived here ___ 2019.', 'since', ['for', 'from', 'during'], 'Ponto de início: since.'),
  it('en14', 'B1', 'If it rains, we ___ at home.', 'will stay', ['would stay', 'stayed', 'stay will'], 'Primeira condicional: if + presente, will + verbo.'),
  it('en15', 'B1', 'The report ___ by the manager yesterday.', 'was written', ['wrote', 'is writing', 'has write'], 'Voz passiva no passado: was + particípio.'),
  it('en16', 'B1', 'She asked me where I ___.', 'lived', ['do live', 'living', 'does live'], 'Discurso indireto: o tempo “recua” (lived).'),
  it('en17', 'B1', "You ___ smoke here. It's forbidden.", "mustn't", ["don't have to", "needn't", 'may'], "Proibição: mustn't."),
  it('en18', 'B2', 'If I ___ known, I would have helped you.', 'had', ['have', 'would have', 'was'], 'Terceira condicional: if + had + particípio.'),
  it('en19', 'B2', "I'm not used to ___ up so early.", 'getting', ['get', 'got', 'have got'], 'Be used to + -ing.'),
  it('en20', 'B2', 'Hardly ___ arrived when the meeting started.', 'had I', ['I had', 'did I', 'I have'], 'Inversão após “hardly”.'),
];

const KO: PlacementItem[] = [
  it('ko1', 'A1', 'Como se lê 한국?', 'Hanguk', ['Hangul', 'Hanbok', 'Hangang'], '한 (han) + 국 (guk).'),
  it('ko2', 'A1', 'Como se lê 사랑?', 'sarang', ['saram', 'sarim', 'sorang'], '사 (sa) + 랑 (rang).'),
  it('ko3', 'A1', 'O que significa 안녕하세요?', 'Olá', ['Obrigado', 'Desculpe', 'Bom apetite'], '안녕하세요 = olá (polido).'),
  it('ko4', 'A1', 'O que significa 감사합니다?', 'Obrigado(a)', ['Com licença', 'Até logo', 'Tudo bem'], '감사합니다 = obrigado(a).'),
  it('ko5', 'A1', 'Complete: 저___ 학생이에요.', '는', ['은', '를', '을'], '저 termina em vogal → 는.'),
  it('ko6', 'A1', 'Qual é o número 3 no sistema NATIVO?', '셋', ['삼', '사', '넷'], 'Nativo: 하나, 둘, 셋.'),
  it('ko7', 'A2', 'Complete: 커피___ 마셔요.', '를', ['을', '이', '은'], '커피 termina em vogal → 를.'),
  it('ko8', 'A2', 'Como se diz “Ontem eu comi”?', '어제 먹었어요', ['어제 먹어요', '어제 먹을 거예요', '어제 먹고 싶어요'], 'Passado: 먹었어요.'),
  it('ko9', 'A2', 'O que significa 스무 살?', '20 anos', ['2 anos', '12 anos', '20 horas'], 'Idade: nativo + 살.'),
  it('ko10', 'A2', 'O que significa 못 가요?', 'Não posso ir', ['Não quero ir', 'Vou sim', 'Eu fui'], '못 = não consigo/não posso.'),
  it('ko11', 'A2', 'Complete: 한국에 가고 ___. (quero)', '싶어요', ['있어요', '주세요', '봐요'], '-고 싶어요 = quero.'),
  it('ko12', 'A2', 'Quanto é 오천 원?', '5.000 wons', ['500 wons', '50.000 wons', '5 wons'], '오천 = 5.000 (sino-coreano).'),
  it('ko13', 'B1', 'Em 비가 오면 집에 있어요, o -(으)면 indica:', 'condição (se/quando)', ['causa (porque)', 'contraste (mas)', 'finalidade (para)'], '-(으)면 = se/quando.'),
  it('ko14', 'B1', 'Em 피곤해서 일찍 잤어요, o -아서/-어서 indica:', 'causa (porque)', ['condição (se)', 'contraste (mas)', 'tempo futuro'], '-아서/-어서 = porque/então.'),
  it('ko15', 'B1', '드세요 é a forma honorífica (respeitosa) de qual verbo?', '먹다 (comer)', ['가다 (ir)', '자다 (dormir)', '보다 (ver)'], '드시다 = comer/beber (honorífico).'),
];

const BANKS: Record<string, PlacementItem[]> = { ingles: EN, coreano: KO };
export const ORDER: Level[] = ['A1', 'A2', 'B1', 'B2'];

export const placementBank = (slug: string) => BANKS[slug] ?? null;

/** Corrige e calcula o nível (algorítmico). */
export function gradePlacement(slug: string, answers: Record<string, string>) {
  const bank = BANKS[slug];
  if (!bank) return null;
  const byLevel: Record<string, { correct: number; total: number }> = {};
  const review: Array<{ id: string; level: Level; prompt: string; answer: string; given: string | null; correct: boolean; tip: string }> = [];
  for (const q of bank) {
    const given = answers[q.id] ?? null; const ok = given === q.answer;
    byLevel[q.level] ??= { correct: 0, total: 0 };
    byLevel[q.level].total++; if (ok) byLevel[q.level].correct++;
    review.push({ id: q.id, level: q.level, prompt: q.prompt, answer: q.answer, given, correct: ok, tip: q.tip });
  }
  let level = 'Iniciante';
  for (const l of ORDER) {
    const r = byLevel[l]; if (!r) break;
    if (r.correct / r.total >= 0.6) level = l; else break;
  }
  const correct = review.filter((r) => r.correct).length;
  return { level, correct, total: bank.length, byLevel, review };
}

/** Nível máximo indicado no bloco de uma unidade (“Nível A1–A2” → A2). */
export function blockMaxLevel(block: string | null): Level | null {
  const m = (block ?? '').match(/[ABC][12]/g);
  return (m?.at(-1) as Level | undefined) ?? null;
}
export const levelRank = (l: string | null) => (l ? ORDER.indexOf(l as Level) : -1);
