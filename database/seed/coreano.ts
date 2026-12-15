/**
 * Área de Idiomas — Coreano (do Hangul à conversação, nível A1–A2).
 * Conteúdo ORIGINAL do Projeto Aprovação. Romanização no padrão Revised Romanization (baseada na pronúncia).
 * Unidades definidas pelo usuário para o coreano: Hangul, fundamentos, gramática, vocabulário, K-dramas/K-pop/filmes e gírias (sem esportes e finanças).
 */
type Ex = { en: string; pt: string; rom: string };
type L = { intro: string; points: string[]; examples: Ex[]; tip?: string };

export const KO_SLUG = 'coreano';

export const KO_CONTEST = {
  slug: KO_SLUG,
  name: 'Coreano — do Hangul à conversação',
  shortName: 'Coreano',
  kind: 'idioma',
  organization: 'Idiomas',
  position: 'Coreano (A1 → A2)',
  board: null as string | null,
  examDate: null as string | null,
  logo: '/coreano-icon.svg',
  icon: '/coreano-icon.svg',
  sort: 3,
  theme: {
    primary: '#0047a0', primaryDark: '#003478', accent: '#ff7b86', accentSoft: '#ffd6da', navy: '#0b1d4a', petrol: '#003478', onAccent: '#0b1d4a',
    headline: 'Rumo ao coreano', disclaimer: 'Área de idiomas do Projeto Aprovação: conteúdo original, sem vínculo com cursos ou escolas.',
  },
  info: {
    lang: 'ko-KR', langName: 'coreano', niveis: 'A1 → A2', foco: ['Hangul', 'fala', 'vocabulário', 'gramática', 'K-dramas', 'K-pop', 'filmes'],
    writingPrompts: [
      'Apresente-se em coreano: nome, de onde você é e por que estuda coreano (use 저는 … 이에요/예요).',
      'Escreva 3 frases sobre a sua rotina usando o presente polido (-아요/-어요).',
      'Conte o que você fez ontem usando o passado (-았어요/-었어요).',
      'Descreva o seu K-drama ou cantor favorito e diga por quê.',
      'Escreva sobre a sua comida favorita e onde você costuma comer.',
      'Conte qual música ou cantor de K-pop você mais gosta e por quê.',
      'Recomende um filme ou drama: do que se trata e qual é a melhor cena (sem spoiler!).',
    ],
    chatSuggestions: ['Me ensine as vogais do Hangul com exemplos', 'Qual a diferença entre 은/는 e 이/가?', 'Como falar a idade e as horas em coreano?', 'Crie 15 flashcards de vocabulário de K-dramas', 'Crie um diálogo curto num restaurante em Seul', 'Explique 존댓말 e 반말 com exemplos'],
  },
};

const ex = (en: string, rom: string, pt: string): Ex => ({ en, rom, pt });

export const KO_UNITS: Array<{ slug: string; name: string; block: string; color: string; icon: string; lessons: Array<{ name: string; lesson: L }> }> = [
  {
    slug: 'ko-hangul', name: 'Hangul: o alfabeto', block: 'Nível A1', color: '#0047a0', icon: 'sparkles',
    lessons: [
      { name: 'Vogais básicas', lesson: {
        intro: 'O Hangul é um alfabeto: cada símbolo é um som. Comece pelas vogais — elas são traços simples.',
        points: ['ㅏ a · ㅓ eo (entre “ó” e “â”) · ㅗ o · ㅜ u · ㅡ eu (um “u” sem arredondar os lábios) · ㅣ i.', 'ㅐ ae e ㅔ e: hoje soam quase iguais, como um “é”.', 'Com som de “i” antes: ㅑ ya · ㅕ yeo · ㅛ yo · ㅠ yu.', 'Toda sílaba escrita começa com consoante. Para escrever só a vogal, usa-se ㅇ (mudo) antes: 아 (a), 오 (o), 우 (u).'],
        examples: [ex('아이', 'ai', 'criança'), ex('오이', 'oi', 'pepino'), ex('우유', 'uyu', 'leite'), ex('여우', 'yeou', 'raposa'), ex('이유', 'iyu', 'motivo')],
        tip: 'Repare: os traços curtos “apontam” para o som. ㅏ (traço para a direita) = a; ㅓ (traço para a esquerda) = eo.',
      } },
      { name: 'Consoantes', lesson: {
        intro: 'São 14 consoantes básicas, e várias têm versões “com sopro” ou “tensas”.',
        points: ['Básicas: ㄱ g/k · ㄴ n · ㄷ d/t · ㄹ r/l · ㅁ m · ㅂ b/p · ㅅ s · ㅇ (mudo no início; “ng” no fim) · ㅈ j · ㅎ h.', 'Aspiradas (com sopro de ar): ㅋ k · ㅌ t · ㅍ p · ㅊ ch.', 'Tensas (mais fortes, sem sopro): ㄲ kk · ㄸ tt · ㅃ pp · ㅆ ss · ㅉ jj.'],
        examples: [ex('나무', 'namu', 'árvore'), ex('바다', 'bada', 'mar'), ex('가방', 'gabang', 'bolsa'), ex('커피', 'keopi', 'café'), ex('토마토', 'tomato', 'tomate')],
        tip: 'Coloque a mão na frente da boca: em ㅋ ㅌ ㅍ ㅊ você sente o ar sair; em ㄲ ㄸ ㅃ ㅉ, não.',
      } },
      { name: 'Montando sílabas', lesson: {
        intro: 'As letras se juntam em blocos. Cada bloco é uma sílaba.',
        points: ['Bloco = consoante + vogal (+ consoante final, chamada 받침 “batchim”).', 'Vogais “em pé” (ㅏ ㅓ ㅣ) ficam à direita: 가 ga, 나 na. Vogais “deitadas” (ㅗ ㅜ ㅡ) ficam embaixo: 고 go, 누 nu.', 'O batchim fica embaixo: 한 = ㅎ+ㅏ+ㄴ (han); 국 = ㄱ+ㅜ+ㄱ (guk).', 'Se a sílaba seguinte começa com ㅇ, o batchim “passa” para ela na fala: 한국어 soa como [한구거] hangugeo.'],
        examples: [ex('한국', 'Hanguk', 'Coreia'), ex('한국어', 'hangugeo', 'língua coreana'), ex('사람', 'saram', 'pessoa'), ex('이름', 'ireum', 'nome'), ex('음식', 'eumsik', 'comida')],
      } },
      { name: 'Sons finais (batchim)', lesson: {
        intro: 'No fim da sílaba, muitas consoantes se reduzem a apenas 7 sons.',
        points: ['ㄱ ㅋ ㄲ → k.', 'ㄷ ㅌ ㅅ ㅆ ㅈ ㅊ ㅎ → t.', 'ㅂ ㅍ → p.', 'ㄴ → n · ㄹ → l · ㅁ → m · ㅇ → ng.'],
        examples: [ex('옷', 'ot', 'roupa'), ex('밥', 'bap', 'arroz / refeição'), ex('부엌', 'bueok', 'cozinha'), ex('꽃', 'kkot', 'flor'), ex('강', 'gang', 'rio')],
        tip: 'Por isso 옷 (roupa) e 옫 soariam iguais: o que importa no fim da sílaba é o som, não a letra.',
      } },
    ],
  },
  {
    slug: 'ko-fundamentos', name: 'Fundamentos', block: 'Nível A1', color: '#cd2e3a', icon: 'message-circle',
    lessons: [
      { name: 'Cumprimentos e apresentações', lesson: {
        intro: 'As primeiras frases para cumprimentar, se apresentar e agradecer — sempre na forma polida.',
        points: ['안녕하세요 (annyeonghaseyo) = olá. Serve para quase qualquer situação.', '저는 ___이에요/예요 = eu sou ___ (이에요 depois de consoante; 예요 depois de vogal).', '만나서 반가워요 = prazer em conhecer · 감사합니다 = obrigado(a) · 죄송합니다 = desculpe (formal).', 'Despedidas: 안녕히 가세요 (para quem vai embora) · 안녕히 계세요 (para quem fica).'],
        examples: [ex('안녕하세요!', 'annyeonghaseyo', 'Olá!'), ex('저는 브라질 사람이에요.', 'jeoneun beurajil saramieyo', 'Eu sou brasileiro(a).'), ex('제 이름은 안나예요.', 'je ireumeun annayeyo', 'Meu nome é Ana.'), ex('만나서 반가워요.', 'mannaseo bangawoyo', 'Prazer em conhecer.'), ex('감사합니다!', 'gamsahamnida', 'Obrigado(a)!')],
        tip: 'Use a forma polida (com -요) com desconhecidos e pessoas mais velhas. A fala informal (반말) é só para amigos próximos.',
      } },
      { name: 'Ordem da frase e partículas', lesson: {
        intro: 'O verbo vem no fim da frase, e pequenas partículas dizem quem faz o quê.',
        points: ['Ordem: sujeito + objeto + verbo (SOV) → 저는 커피를 마셔요 = “eu café bebo”.', 'Tópico: 은 (depois de consoante) / 는 (depois de vogal) → 저는, 이름은.', 'Sujeito: 이 / 가 → 이름이, 친구가.', 'Objeto: 을 / 를 → 밥을, 커피를.'],
        examples: [ex('저는 커피를 마셔요.', 'jeoneun keopireul masyeoyo', 'Eu bebo café.'), ex('친구가 와요.', 'chinguga wayo', 'Meu amigo vem.'), ex('저는 밥을 먹어요.', 'jeoneun babeul meogeoyo', 'Eu como (uma refeição).'), ex('이름이 뭐예요?', 'ireumi mwoyeyo', 'Qual é o seu nome?')],
        tip: '은/는 apresenta o assunto (“quanto a mim…”); 이/가 destaca quem faz a ação ou dá uma informação nova.',
      } },
      { name: 'Ser, ter e haver', lesson: {
        intro: 'Três verbos que aparecem em quase todas as conversas.',
        points: ['이에요/예요 = ser (com substantivos): 학생이에요 (sou estudante), 의사예요 (sou médico).', '있어요 = ter, haver, estar (em um lugar) · 없어요 = não ter, não haver.', 'Negativo de ser: ___이/가 아니에요 → 학생이 아니에요 (não sou estudante).'],
        examples: [ex('저는 학생이에요.', 'jeoneun haksaengieyo', 'Eu sou estudante.'), ex('시간 있어요?', 'sigan isseoyo', 'Você tem tempo?'), ex('돈이 없어요.', 'doni eopseoyo', 'Não tenho dinheiro.'), ex('화장실이 어디에 있어요?', 'hwajangsiri eodie isseoyo', 'Onde fica o banheiro?'), ex('저는 의사가 아니에요.', 'jeoneun uisaga anieyo', 'Eu não sou médico(a).')],
      } },
      { name: 'Como ler números: os dois sistemas', lesson: {
        intro: 'O coreano tem DOIS sistemas de números. Saber quando usar cada um é a regra mais importante.',
        points: ['Sino-coreano: 일 1 · 이 2 · 삼 3 · 사 4 · 오 5 · 육 6 · 칠 7 · 팔 8 · 구 9 · 십 10 · 백 100 · 천 1.000 · 만 10.000.', 'Monta-se “dois-dez-cinco”: 25 = 이십오; 300 = 삼백; 5.000 = 오천; 10.000 = 만 (sem 일 na frente).', 'Use o sino-coreano para dinheiro (원), datas, minutos, telefone (o zero vira 공), andares e episódios (화).', 'Nativo (1–99): 하나 1 · 둘 2 · 셋 3 · 넷 4 · 다섯 5 · 여섯 6 · 일곱 7 · 여덟 8 · 아홉 9 · 열 10 · 스물 20 · 서른 30 · 마흔 40 · 쉰 50.', 'Use o nativo para contar coisas, idade (살) e horas (시). Antes de um contador: 하나→한, 둘→두, 셋→세, 넷→네, 스물→스무.'],
        examples: [ex('오천 원이에요.', 'ocheon wonieyo', 'São 5.000 wons.'), ex('저는 스물다섯 살이에요.', 'jeoneun seumuldaseot sarieyo', 'Tenho 25 anos.'), ex('세 시 삼십 분이에요.', 'se si samsip bunieyo', 'São 3h30.'), ex('커피 두 잔 주세요.', 'keopi du jan juseyo', 'Dois cafés, por favor.'), ex('제 전화번호는 공일공이에요.', 'je jeonhwabeonhoneun gongilgongieyo', 'Meu telefone começa com 010.')],
        tip: 'Nas horas: o número da HORA é nativo (세 시) e o dos MINUTOS é sino-coreano (삼십 분).',
      } },
      { name: 'Dias, horas e datas', lesson: {
        intro: 'Dias da semana, meses e expressões de tempo.',
        points: ['월요일 segunda · 화요일 terça · 수요일 quarta · 목요일 quinta · 금요일 sexta · 토요일 sábado · 일요일 domingo.', 'Meses: número sino-coreano + 월 → 일월 (janeiro) … 십이월 (dezembro). Atenção: 유월 (junho) e 시월 (outubro).', 'Data: 년 (ano), 월 (mês), 일 (dia) → 2026년 12월 14일.', '오늘 hoje · 내일 amanhã · 어제 ontem · 지금 agora.'],
        examples: [ex('오늘은 월요일이에요.', 'oneureun woryoirieyo', 'Hoje é segunda-feira.'), ex('내일 만나요!', 'naeil mannayo', 'Até amanhã! (nos vemos amanhã)'), ex('지금 몇 시예요?', 'jigeum myeot siyeyo', 'Que horas são agora?'), ex('제 생일은 유월이에요.', 'je saengireun yuworieyo', 'Meu aniversário é em junho.')],
      } },
    ],
  },
  {
    slug: 'ko-gramatica', name: 'Gramática essencial', block: 'Nível A1–A2', color: '#7c3aed', icon: 'book-open',
    lessons: [
      { name: 'Presente polido (-아요/-어요/-해요)', lesson: {
        intro: 'A forma do dia a dia para falar com educação. Tire o 다 do verbo e acrescente a terminação.',
        points: ['Última vogal ㅏ ou ㅗ → + 아요: 가다 → 가요 (vou), 오다 → 와요 (venho), 보다 → 봐요 (vejo).', 'Outras vogais → + 어요: 먹다 → 먹어요 (como), 마시다 → 마셔요 (bebo), 배우다 → 배워요 (aprendo).', 'Verbos com 하다 → 해요: 공부하다 → 공부해요 (estudo), 일하다 → 일해요 (trabalho).'],
        examples: [ex('저는 한국어를 배워요.', 'jeoneun hangugeoreul baewoyo', 'Eu aprendo coreano.'), ex('매일 공부해요.', 'maeil gongbuhaeyo', 'Estudo todo dia.'), ex('어디에 가요?', 'eodie gayo', 'Aonde você vai?'), ex('물을 마셔요.', 'mureul masyeoyo', 'Bebo água.')],
        tip: 'A mesma forma serve para afirmar e perguntar: só a entonação muda (가요. / 가요?).',
      } },
      { name: 'Passado (-았어요/-었어요/-했어요)', lesson: {
        intro: 'Para contar o que aconteceu.',
        points: ['ㅏ/ㅗ → 았어요: 갔어요 (fui), 봤어요 (vi), 만났어요 (encontrei).', 'Outras vogais → 었어요: 먹었어요 (comi), 마셨어요 (bebi).', '하다 → 했어요: 공부했어요 (estudei).'],
        examples: [ex('어제 영화를 봤어요.', 'eoje yeonghwareul bwasseoyo', 'Ontem vi um filme.'), ex('점심 먹었어요?', 'jeomsim meogeosseoyo', 'Você almoçou?'), ex('많이 공부했어요.', 'mani gongbuhaesseoyo', 'Estudei muito.'), ex('친구를 만났어요.', 'chingureul mannasseoyo', 'Encontrei um amigo.')],
      } },
      { name: 'Negação: 안 e 못', lesson: {
        intro: 'Dois jeitos de dizer “não”: por escolha ou por impossibilidade.',
        points: ['안 + verbo = não (por escolha): 안 가요 (não vou).', '못 + verbo = não consigo/não posso: 못 가요 (não posso ir).', 'Forma alternativa, mais formal: -지 않아요 → 가지 않아요.', 'Com verbos em 하다, o 안 fica antes de 하다: 공부 안 해요.'],
        examples: [ex('저는 고기를 안 먹어요.', 'jeoneun gogireul an meogeoyo', 'Eu não como carne.'), ex('오늘은 못 가요.', 'oneureun mot gayo', 'Hoje não posso ir.'), ex('운동 안 해요.', 'undong an haeyo', 'Não faço exercício.'), ex('커피를 마시지 않아요.', 'keopireul masiji anayo', 'Não bebo café.')],
      } },
      { name: 'Querer, poder e pedir', lesson: {
        intro: 'Expressões para dizer o que você quer, o que consegue e para pedir com educação.',
        points: ['-고 싶어요 = quero (fazer): 먹고 싶어요 (quero comer).', '-(으)ㄹ 수 있어요 = posso/consigo: 할 수 있어요; 먹을 수 있어요. Negativo: -(으)ㄹ 수 없어요.', 'Pedido educado: -아/어 주세요 → 도와주세요 (me ajude, por favor), 말해 주세요 (diga, por favor).'],
        examples: [ex('한국에 가고 싶어요.', 'hanguge gago sipeoyo', 'Quero ir à Coreia.'), ex('한국어 할 수 있어요?', 'hangugeo hal su isseoyo', 'Você fala coreano?'), ex('조금 할 수 있어요.', 'jogeum hal su isseoyo', 'Consigo um pouco.'), ex('천천히 말해 주세요.', 'cheoncheonhi malhae juseyo', 'Fale devagar, por favor.')],
      } },
    ],
  },
  {
    slug: 'ko-vocabulario', name: 'Vocabulário essencial', block: 'Nível A1–A2', color: '#0e9f6e', icon: 'library',
    lessons: [
      { name: 'Família e pessoas', lesson: {
        intro: 'Como chamar a família — em coreano, depende de quem está falando.',
        points: ['엄마/어머니 mãe · 아빠/아버지 pai · 가족 família · 친구 amigo · 사람 pessoa.', 'Irmãos mais velhos: a mulher chama o irmão de 오빠 e a irmã de 언니; o homem diz 형 e 누나. Mais novo(a): 동생.', 'Esses termos também são usados com pessoas próximas mais velhas, não só com irmãos.'],
        examples: [ex('우리 가족은 네 명이에요.', 'uri gajogeun ne myeongieyo', 'Minha família tem quatro pessoas.'), ex('언니가 있어요.', 'eonniga isseoyo', 'Tenho uma irmã mais velha.'), ex('제 친구는 한국 사람이에요.', 'je chinguneun hanguk saramieyo', 'Meu amigo é coreano.')],
      } },
      { name: 'Comida e restaurante', lesson: {
        intro: 'Para pedir comida e elogiar o prato.',
        points: ['밥 arroz/refeição · 물 água · 커피 café · 김치 kimchi · 고기 carne · 맛있어요 está gostoso · 매워요 é apimentado.', '저기요! / 여기요! = com licença (para chamar o atendente) · 이거 주세요 = quero isto, por favor · 계산해 주세요 = a conta, por favor.'],
        examples: [ex('저기요! 물 좀 주세요.', 'jeogiyo! mul jom juseyo', 'Com licença! Uma água, por favor.'), ex('이거 맛있어요!', 'igeo masisseoyo', 'Isto está gostoso!'), ex('계산해 주세요.', 'gyesanhae juseyo', 'A conta, por favor.'), ex('김치찌개 하나 주세요.', 'gimchijjigae hana juseyo', 'Um kimchi-jjigae, por favor.')],
      } },
      { name: 'Compras e preços', lesson: {
        intro: 'Perguntar preço, pedir desconto e pagar.',
        points: ['얼마예요? = quanto custa? · 비싸요 caro · 싸요 barato · 깎아 주세요 = me dá um desconto?', '원 = won (moeda) · 현금 dinheiro vivo · 카드 cartão · 영수증 recibo.'],
        examples: [ex('이거 얼마예요?', 'igeo eolmayeyo', 'Quanto custa isto?'), ex('너무 비싸요. 좀 깎아 주세요.', 'neomu bissayo. jom kkakka juseyo', 'Está caro demais. Me dá um desconto?'), ex('카드 돼요?', 'kadeu dwaeyo', 'Aceita cartão?'), ex('영수증 주세요.', 'yeongsujeung juseyo', 'O recibo, por favor.')],
      } },
      { name: 'Lugares e transporte', lesson: {
        intro: 'Para se localizar na cidade.',
        points: ['집 casa · 학교 escola · 회사 empresa · 병원 hospital · 은행 banco · 화장실 banheiro · 지하철 metrô · 버스 ônibus · 역 estação.', '어디예요? = onde fica? · 왼쪽 esquerda · 오른쪽 direita · 앞 frente · 뒤 atrás.'],
        examples: [ex('지하철역이 어디예요?', 'jihacheollyeogi eodiyeyo', 'Onde fica a estação de metrô?'), ex('오른쪽으로 가세요.', 'oreunjjogeuro gaseyo', 'Vá para a direita.'), ex('회사에 버스로 가요.', 'hoesae beoseuro gayo', 'Vou para o trabalho de ônibus.')],
      } },
    ],
  },
  {
    slug: 'ko-cultura', name: 'K-dramas, K-pop e filmes', block: 'Nível A1–A2', color: '#9333ea', icon: 'clapperboard',
    lessons: [
      { name: 'Frases que todo K-drama tem', lesson: {
        intro: 'Expressões curtas que aparecem em quase todo episódio. Reconhecer essas frases já muda a experiência de assistir.',
        points: ['Sentimentos: 사랑해 (eu te amo) · 보고 싶어 (sinto sua falta / quero te ver) · 좋아해 (gosto de você).', 'Pedidos e reações: 가지 마 (não vá) · 잠깐만 (espera aí) · 괜찮아? (você está bem?) · 진짜? (sério?).', 'Desculpas e promessas: 미안해 (desculpa, informal) · 약속해 (eu prometo) · 믿어 줘 (acredite em mim).', 'Essas formas são 반말 (informais): nos dramas, aparecem entre pessoas próximas.'],
        examples: [ex('사랑해.', 'saranghae', 'Eu te amo.'), ex('보고 싶어.', 'bogo sipeo', 'Sinto sua falta.'), ex('가지 마!', 'gaji ma', 'Não vá!'), ex('잠깐만!', 'jamkkanman', 'Espera aí!'), ex('약속해.', 'yaksokae', 'Eu prometo.')],
        tip: 'Na forma polida, acrescente -요: 미안해 → 미안해요, 고마워 → 고마워요.',
      } },
      { name: 'Música e K-pop', lesson: {
        intro: 'Vocabulário para falar de música, cantores e shows — e entender programas de K-pop.',
        points: ['노래 música/canção · 가수 cantor(a) · 아이돌 idol · 그룹 grupo · 팬 fã · 팬덤 fandom.', '콘서트 show · 앨범 álbum · 무대 palco/apresentação · 춤 dança · 안무 coreografia · 컴백 lançamento de um novo trabalho (comeback).', '응원봉 lightstick (bastão de luz dos fãs) · 떼창 a plateia cantando junto.'],
        examples: [ex('이 노래 정말 좋아요.', 'i norae jeongmal joayo', 'Esta música é muito boa.'), ex('제일 좋아하는 가수가 누구예요?', 'jeil joahaneun gasuga nuguyeyo', 'Quem é o seu cantor favorito?'), ex('콘서트에 가고 싶어요.', 'konseoteue gago sipeoyo', 'Quero ir a um show.'), ex('춤을 배우고 있어요.', 'chumeul baeugo isseoyo', 'Estou aprendendo a dançar.')],
      } },
      { name: 'Filmes e séries', lesson: {
        intro: 'Para conversar sobre o que você assiste, pedir recomendações e evitar spoilers.',
        points: ['영화 filme · 드라마 série/drama · 배우 ator/atriz · 주인공 protagonista · 장면 cena · 결말 final · 자막 legenda.', 'Episódios: número sino-coreano + 화 → 1화 (episódio 1), 16화 (episódio 16). Temporada: 시즌.', 'Gírias de fã: 정주행 (maratonar) · 스포 (spoiler) · 최애 (favorito absoluto) · 명장면 (cena marcante).'],
        examples: [ex('이 드라마 정주행했어요.', 'i deurama jeongjuhaengesseoyo', 'Maratonei este drama.'), ex('스포하지 마세요!', 'seuphohaji maseyo', 'Não dê spoiler!'), ex('자막 없이 보고 싶어요.', 'jamak eopsi bogo sipeoyo', 'Quero assistir sem legenda.'), ex('영화 추천해 주세요.', 'yeonghwa chucheonhae juseyo', 'Me recomende um filme.'), ex('주인공이 너무 멋있어요.', 'juingongi neomu meosisseoyo', 'O protagonista é muito legal/bonito.')],
        tip: 'Diga o episódio com números sino-coreanos: 십육 화 (16º episódio).',
      } },
    ],
  },
  {
    slug: 'ko-girias', name: 'Gírias e fala informal', block: 'Nível A2', color: '#db2777', icon: 'flame',
    lessons: [
      { name: 'Polido × informal (존댓말 e 반말)', lesson: {
        intro: 'Em coreano, o jeito de falar muda conforme a intimidade e a idade. Isso aparece o tempo todo nos K-dramas.',
        points: ['존댓말 = fala polida (-요, -습니다): use com desconhecidos, mais velhos e no trabalho.', '반말 = fala informal (sem -요): só com amigos próximos e pessoas mais novas. 고마워요 → 고마워 (valeu).', 'Passar ao 반말 sem combinar pode soar grosseiro. Para perguntar: 말 놓아도 돼요? (posso falar informalmente?).'],
        examples: [ex('고마워!', 'gomawo', 'Valeu! (informal)'), ex('뭐 해?', 'mwo hae', 'O que você está fazendo? (informal)'), ex('밥 먹었어?', 'bap meogeosseo', 'Já comeu? (informal — também é um “tudo bem?”)'), ex('말 놓아도 돼요?', 'mal noado dwaeyo', 'Posso falar com você informalmente?')],
      } },
      { name: 'Gírias e expressões de K-dramas', lesson: {
        intro: 'As expressões que mais aparecem em séries, programas e nas redes.',
        points: ['대박 = incrível/top · 헐 = nossa! o quê?! · 짱 = o melhor · 진짜? = sério? · 아이고 = ai, nossa (cansaço, susto).', '화이팅 = força! · 꿀잼 = muito divertido · 노잼 = sem graça · 열공 = estudar muito · 치맥 = frango frito + cerveja.', '선배 = veterano(a), colega mais antigo(a) · 오빠/언니/형/누나 também servem para amigos mais velhos.'],
        examples: [ex('헐, 진짜?', 'heol, jinjja', 'Nossa, sério?'), ex('이 드라마 꿀잼이에요.', 'i deurama kkuljaemieyo', 'Este drama é muito divertido.'), ex('오늘도 열공!', 'oneuldo yeolgong', 'Hoje também: estudar muito!'), ex('치맥 먹을래?', 'chimaek meogeullae', 'Bora comer frango com cerveja?'), ex('대박!', 'daebak', 'Incrível!')],
        tip: 'Gírias são informais: use com amigos, não com o chefe.',
      } },
      { name: 'Linguagem forte: reconhecer, não usar', lesson: {
        intro: 'Dramas e filmes têm cenas de briga. Entender o tom ajuda — mas evite usar essas expressões.',
        points: ['짜증 나 = que irritante · 미쳤어? = ficou louco? · 젠장 = droga · 닥쳐 = cala a boca (muito rude).', 'Palavrões fortes costumam aparecer censurados nas legendas (com ○○ ou bipe).', 'No dia a dia, prefira: 아이고 (ai, nossa) · 어떡해 (e agora?) · 괜찮아요 (tudo bem).'],
        examples: [ex('아, 짜증 나!', 'a, jjajeung na', 'Ah, que irritante!'), ex('너 미쳤어?', 'neo michyeosseo', 'Você ficou louco?'), ex('어떡해!', 'eotteokae', 'E agora?! (o que eu faço?)'), ex('괜찮아요.', 'gwaenchanayo', 'Tudo bem.')],
      } },
    ],
  },
];

const v = (term: string, pt: string, example: string, category: string, unit: string) => ({ term, pt, example, category, unit });
const group = (category: string, unit: string, rows: Array<[string, string, string]>) => rows.map(([t, p, e]) => v(t, p, e, category, unit));

export const KO_VOCAB = [
  ...group('Cumprimentos e básicos', 'ko-fundamentos', [
    ['안녕하세요', 'olá (annyeonghaseyo)', '안녕하세요, 저는 민수예요. — Olá, eu sou o Minsu.'],
    ['감사합니다', 'obrigado(a) (gamsahamnida)', '정말 감사합니다. — Muito obrigado.'],
    ['죄송합니다', 'desculpe, formal (joesonghamnida)', '늦어서 죄송합니다. — Desculpe o atraso.'],
    ['네', 'sim (ne)', '네, 맞아요. — Sim, está certo.'],
    ['아니요', 'não (aniyo)', '아니요, 괜찮아요. — Não, tudo bem.'],
    ['괜찮아요', 'tudo bem, está ok (gwaenchanayo)', '괜찮아요? — Você está bem?'],
    ['이름', 'nome (ireum)', '이름이 뭐예요? — Qual é o seu nome?'],
    ['사람', 'pessoa (saram)', '저는 브라질 사람이에요. — Sou brasileiro(a).'],
  ]),
  ...group('Família e pessoas', 'ko-vocabulario', [
    ['엄마', 'mãe (eomma)', '엄마가 요리해요. — A mamãe está cozinhando.'],
    ['아빠', 'pai (appa)', '아빠는 회사원이에요. — O papai é funcionário de empresa.'],
    ['가족', 'família (gajok)', '가족이 몇 명이에요? — Quantas pessoas há na sua família?'],
    ['친구', 'amigo(a) (chingu)', '친구를 만나요. — Vou encontrar um amigo.'],
    ['오빠', 'irmão mais velho, dito por mulher (oppa)', '오빠가 한 명 있어요. — Tenho um irmão mais velho.'],
    ['언니', 'irmã mais velha, dito por mulher (eonni)', '언니는 학생이에요. — Minha irmã mais velha é estudante.'],
    ['형', 'irmão mais velho, dito por homem (hyeong)', '형이랑 축구를 해요. — Jogo futebol com meu irmão mais velho.'],
    ['누나', 'irmã mais velha, dito por homem (nuna)', '누나가 서울에 살아요. — Minha irmã mais velha mora em Seul.'],
    ['동생', 'irmão(ã) mais novo(a) (dongsaeng)', '동생이 귀여워요. — Meu irmão mais novo é fofo.'],
  ]),
  ...group('Comida', 'ko-vocabulario', [
    ['밥', 'arroz, refeição (bap)', '밥 먹었어요? — Você já comeu?'],
    ['물', 'água (mul)', '물 주세요. — Água, por favor.'],
    ['커피', 'café (keopi)', '커피 한 잔 주세요. — Um café, por favor.'],
    ['고기', 'carne (gogi)', '고기를 좋아해요. — Gosto de carne.'],
    ['김치', 'kimchi (gimchi)', '김치가 매워요. — O kimchi é apimentado.'],
    ['맛있어요', 'está gostoso (masisseoyo)', '정말 맛있어요! — Está muito gostoso!'],
    ['매워요', 'é apimentado (maewoyo)', '이거 매워요? — Isto é apimentado?'],
    ['주세요', 'por favor, me dê (juseyo)', '이거 주세요. — Quero isto, por favor.'],
  ]),
  ...group('Lugares e transporte', 'ko-vocabulario', [
    ['집', 'casa (jip)', '집에 가요. — Vou para casa.'],
    ['학교', 'escola (hakgyo)', '학교에 가요. — Vou à escola.'],
    ['회사', 'empresa, trabalho (hoesa)', '회사에서 일해요. — Trabalho numa empresa.'],
    ['화장실', 'banheiro (hwajangsil)', '화장실이 어디예요? — Onde fica o banheiro?'],
    ['지하철', 'metrô (jihacheol)', '지하철을 타요. — Pego o metrô.'],
    ['버스', 'ônibus (beoseu)', '버스가 와요. — O ônibus está vindo.'],
    ['역', 'estação (yeok)', '역이 가까워요. — A estação é perto.'],
    ['왼쪽', 'esquerda (oenjjok)', '왼쪽으로 가세요. — Vá para a esquerda.'],
    ['오른쪽', 'direita (oreunjjok)', '오른쪽에 있어요. — Fica à direita.'],
  ]),
  ...group('Tempo', 'ko-fundamentos', [
    ['오늘', 'hoje (oneul)', '오늘 바빠요. — Hoje estou ocupado.'],
    ['내일', 'amanhã (naeil)', '내일 만나요. — Até amanhã.'],
    ['어제', 'ontem (eoje)', '어제 공부했어요. — Ontem estudei.'],
    ['지금', 'agora (jigeum)', '지금 뭐 해요? — O que você está fazendo agora?'],
    ['시간', 'tempo, hora (sigan)', '시간이 없어요. — Não tenho tempo.'],
    ['월요일', 'segunda-feira (woryoil)', '월요일에 시작해요. — Começa na segunda.'],
    ['주말', 'fim de semana (jumal)', '주말에 뭐 해요? — O que você faz no fim de semana?'],
  ]),
  ...group('Números', 'ko-fundamentos', [
    ['하나', 'um, nativo (hana)', '하나, 둘, 셋! — Um, dois, três!'],
    ['둘', 'dois, nativo (dul)', '사과 두 개 주세요. — Duas maçãs, por favor.'],
    ['셋', 'três, nativo (set)', '우리는 세 명이에요. — Somos três.'],
    ['일', 'um, sino-coreano (il)', '일 층에 있어요. — Fica no primeiro andar.'],
    ['십', 'dez, sino-coreano (sip)', '십 분만 기다려 주세요. — Espere só dez minutos.'],
    ['백', 'cem (baek)', '백 원이에요. — São cem wons.'],
    ['천', 'mil (cheon)', '천 원만 있어요. — Só tenho mil wons.'],
    ['만', 'dez mil (man)', '만 원이에요. — São dez mil wons.'],
    ['살', 'anos de idade (sal)', '스무 살이에요. — Tenho 20 anos.'],
  ]),
  ...group('Verbos', 'ko-gramatica', [
    ['가다', 'ir (gada)', '학교에 가요. — Vou à escola.'],
    ['오다', 'vir (oda)', '친구가 와요. — Meu amigo vem.'],
    ['먹다', 'comer (meokda)', '밥을 먹어요. — Como.'],
    ['마시다', 'beber (masida)', '커피를 마셔요. — Bebo café.'],
    ['보다', 'ver, assistir (boda)', '드라마를 봐요. — Assisto a um drama.'],
    ['하다', 'fazer (hada)', '운동을 해요. — Faço exercício.'],
    ['공부하다', 'estudar (gongbuhada)', '한국어를 공부해요. — Estudo coreano.'],
    ['배우다', 'aprender (baeuda)', '춤을 배워요. — Aprendo a dançar.'],
    ['좋아하다', 'gostar (joahada)', '음악을 좋아해요. — Gosto de música.'],
    ['알다', 'saber, conhecer (alda)', '알아요. — Eu sei.'],
    ['모르다', 'não saber (moreuda)', '잘 몰라요. — Não sei bem.'],
    ['있다', 'ter, haver (itda)', '시간 있어요? — Você tem tempo?'],
    ['없다', 'não ter, não haver (eopda)', '돈이 없어요. — Não tenho dinheiro.'],
    ['사다', 'comprar (sada)', '옷을 사요. — Compro roupa.'],
    ['만나다', 'encontrar (mannada)', '친구를 만나요. — Encontro um amigo.'],
  ]),
  ...group('Compras', 'ko-vocabulario', [
    ['돈', 'dinheiro (don)', '돈이 없어요. — Não tenho dinheiro.'],
    ['원', 'won, moeda coreana (won)', '오천 원이에요. — São 5.000 wons.'],
    ['현금', 'dinheiro vivo (hyeongeum)', '현금으로 낼게요. — Vou pagar em dinheiro.'],
    ['카드', 'cartão (kadeu)', '카드 돼요? — Aceita cartão?'],
    ['얼마예요', 'quanto custa? (eolmayeyo)', '이거 얼마예요? — Quanto custa isto?'],
    ['비싸요', 'é caro (bissayo)', '너무 비싸요. — Está caro demais.'],
    ['싸요', 'é barato (ssayo)', '여기 정말 싸요. — Aqui é muito barato.'],
    ['영수증', 'recibo (yeongsujeung)', '영수증 주세요. — O recibo, por favor.'],
  ]),
  ...group('K-dramas, K-pop e filmes', 'ko-cultura', [
    ['사랑해', 'eu te amo, informal (saranghae)', '사랑해, 진짜로. — Eu te amo, de verdade.'],
    ['보고 싶어', 'sinto sua falta (bogo sipeo)', '벌써 보고 싶어. — Já sinto sua falta.'],
    ['미안해', 'desculpa, informal (mianhae)', '정말 미안해. — Me desculpa mesmo.'],
    ['잠깐만', 'espera aí (jamkkanman)', '잠깐만, 어디 가? — Espera aí, aonde você vai?'],
    ['약속', 'promessa (yaksok)', '약속 지켜! — Cumpra a promessa!'],
    ['노래', 'música, canção (norae)', '이 노래 좋아해요. — Gosto desta música.'],
    ['가수', 'cantor(a) (gasu)', '그 가수는 목소리가 좋아요. — Aquele cantor tem uma voz boa.'],
    ['아이돌', 'idol (aidol)', '그 아이돌은 춤을 잘 춰요. — Aquele idol dança bem.'],
    ['콘서트', 'show (konseoteu)', '콘서트 표를 샀어요. — Comprei ingresso para o show.'],
    ['춤', 'dança (chum)', '춤을 배우고 싶어요. — Quero aprender a dançar.'],
    ['무대', 'palco, apresentação (mudae)', '오늘 무대 대박이었어요! — A apresentação de hoje foi incrível!'],
    ['컴백', 'comeback, novo lançamento (keombaek)', '다음 달에 컴백해요. — Eles voltam com lançamento no mês que vem.'],
    ['영화', 'filme (yeonghwa)', '같이 영화 볼래요? — Quer ver um filme comigo?'],
    ['드라마', 'drama, série (deurama)', '요즘 이 드라마를 봐요. — Ultimamente assisto a este drama.'],
    ['배우', 'ator, atriz (baeu)', '그 배우 연기 잘해요. — Aquele ator atua bem.'],
    ['주인공', 'protagonista (juingong)', '주인공이 너무 멋있어요. — O protagonista é muito legal.'],
    ['자막', 'legenda (jamak)', '자막 없이 볼 수 있어요? — Consegue assistir sem legenda?'],
    ['장면', 'cena (jangmyeon)', '이 장면에서 울었어요. — Chorei nesta cena.'],
    ['정주행', 'maratonar (jeongjuhaeng)', '주말에 정주행했어요. — Maratonei no fim de semana.'],
    ['스포', 'spoiler (seupo)', '스포 금지! — Proibido spoiler!'],
    ['최애', 'favorito absoluto (choeae)', '제 최애는 이 배우예요. — Meu favorito é este ator.'],
  ]),
  ...group('Gírias e expressões', 'ko-girias', [
    ['대박', 'incrível, top (daebak)', '이 노래 대박이에요! — Esta música é incrível!'],
    ['헐', 'nossa! o quê?! (heol)', '헐, 진짜? — Nossa, sério?'],
    ['짱', 'o melhor, demais (jjang)', '엄마 음식이 짱이에요. — A comida da mamãe é a melhor.'],
    ['진짜', 'sério, de verdade (jinjja)', '진짜 맛있어요. — É gostoso de verdade.'],
    ['아이고', 'ai, nossa (aigo)', '아이고, 피곤해. — Ai, que cansaço.'],
    ['화이팅', 'força! vamos! (hwaiting)', '시험 화이팅! — Boa sorte na prova!'],
    ['꿀잼', 'muito divertido (kkuljaem)', '이 게임 꿀잼이야. — Este jogo é muito divertido.'],
    ['노잼', 'sem graça (nojaem)', '그 영화 노잼이었어. — Aquele filme foi sem graça.'],
    ['열공', 'estudar muito (yeolgong)', '오늘도 열공! — Hoje também: estudar muito!'],
    ['치맥', 'frango frito + cerveja (chimaek)', '금요일엔 치맥이지! — Sexta é dia de frango com cerveja!'],
    ['선배', 'veterano(a), colega mais antigo(a) (seonbae)', '선배, 도와주세요! — Veterano(a), me ajuda!'],
    ['반말', 'fala informal (banmal)', '반말해도 돼요. — Pode falar informalmente comigo.'],
    ['존댓말', 'fala polida (jondaenmal)', '처음에는 존댓말을 써요. — No começo, use a fala polida.'],
    ['짜증 나', 'que irritante (jjajeung na)', '아, 짜증 나! — Ah, que irritante!'],
    ['어떡해', 'e agora?! (eotteokae)', '어떡해, 늦었어! — E agora, me atrasei!'],
  ]),
];

export const KO_PHRASES: Array<{ en: string; pt: string; rom: string; unit: string; level: 1 | 2 | 3 }> = [
  { en: '안녕하세요, 만나서 반가워요.', rom: 'annyeonghaseyo, mannaseo bangawoyo', pt: 'Olá, prazer em conhecer.', unit: 'ko-fundamentos', level: 1 },
  { en: '저는 브라질 사람이에요.', rom: 'jeoneun beurajil saramieyo', pt: 'Eu sou brasileiro(a).', unit: 'ko-fundamentos', level: 1 },
  { en: '제 이름은 안나예요.', rom: 'je ireumeun annayeyo', pt: 'Meu nome é Ana.', unit: 'ko-fundamentos', level: 1 },
  { en: '감사합니다.', rom: 'gamsahamnida', pt: 'Obrigado(a).', unit: 'ko-fundamentos', level: 1 },
  { en: '화장실이 어디예요?', rom: 'hwajangsiri eodiyeyo', pt: 'Onde fica o banheiro?', unit: 'ko-vocabulario', level: 1 },
  { en: '이거 얼마예요?', rom: 'igeo eolmayeyo', pt: 'Quanto custa isto?', unit: 'ko-vocabulario', level: 1 },
  { en: '물 좀 주세요.', rom: 'mul jom juseyo', pt: 'Água, por favor.', unit: 'ko-vocabulario', level: 1 },
  { en: '천천히 말해 주세요.', rom: 'cheoncheonhi malhae juseyo', pt: 'Fale devagar, por favor.', unit: 'ko-gramatica', level: 2 },
  { en: '한국어를 공부해요.', rom: 'hangugeoreul gongbuhaeyo', pt: 'Eu estudo coreano.', unit: 'ko-gramatica', level: 1 },
  { en: '저는 커피를 마셔요.', rom: 'jeoneun keopireul masyeoyo', pt: 'Eu bebo café.', unit: 'ko-fundamentos', level: 1 },
  { en: '어제 영화를 봤어요.', rom: 'eoje yeonghwareul bwasseoyo', pt: 'Ontem eu vi um filme.', unit: 'ko-gramatica', level: 2 },
  { en: '한국에 가고 싶어요.', rom: 'hanguge gago sipeoyo', pt: 'Quero ir à Coreia.', unit: 'ko-gramatica', level: 2 },
  { en: '오늘은 못 가요.', rom: 'oneureun mot gayo', pt: 'Hoje não posso ir.', unit: 'ko-gramatica', level: 2 },
  { en: '저는 스물다섯 살이에요.', rom: 'jeoneun seumuldaseot sarieyo', pt: 'Tenho 25 anos.', unit: 'ko-fundamentos', level: 2 },
  { en: '지금 몇 시예요?', rom: 'jigeum myeot siyeyo', pt: 'Que horas são agora?', unit: 'ko-fundamentos', level: 2 },
  { en: '내일 만나요!', rom: 'naeil mannayo', pt: 'Até amanhã!', unit: 'ko-fundamentos', level: 1 },
  { en: '정말 맛있어요!', rom: 'jeongmal masisseoyo', pt: 'Está muito gostoso!', unit: 'ko-vocabulario', level: 1 },
  { en: '계산해 주세요.', rom: 'gyesanhae juseyo', pt: 'A conta, por favor.', unit: 'ko-vocabulario', level: 1 },
  { en: '너무 비싸요. 좀 깎아 주세요.', rom: 'neomu bissayo. jom kkakka juseyo', pt: 'Está caro demais. Me dá um desconto?', unit: 'ko-vocabulario', level: 3 },
  { en: '사랑해.', rom: 'saranghae', pt: 'Eu te amo.', unit: 'ko-cultura', level: 1 },
  { en: '보고 싶어.', rom: 'bogo sipeo', pt: 'Sinto sua falta.', unit: 'ko-cultura', level: 1 },
  { en: '이 노래 정말 좋아요.', rom: 'i norae jeongmal joayo', pt: 'Esta música é muito boa.', unit: 'ko-cultura', level: 2 },
  { en: '콘서트에 가고 싶어요.', rom: 'konseoteue gago sipeoyo', pt: 'Quero ir a um show.', unit: 'ko-cultura', level: 2 },
  { en: '스포하지 마세요!', rom: 'seupohaji maseyo', pt: 'Não dê spoiler!', unit: 'ko-cultura', level: 2 },
  { en: '자막 없이 보고 싶어요.', rom: 'jamak eopsi bogo sipeoyo', pt: 'Quero assistir sem legenda.', unit: 'ko-cultura', level: 3 },
  { en: '이 드라마 정주행했어요.', rom: 'i deurama jeongjuhaengesseoyo', pt: 'Maratonei este drama.', unit: 'ko-cultura', level: 3 },
  { en: '헐, 진짜?', rom: 'heol, jinjja', pt: 'Nossa, sério?', unit: 'ko-girias', level: 1 },
  { en: '대박!', rom: 'daebak', pt: 'Incrível!', unit: 'ko-girias', level: 1 },
  { en: '시험 화이팅!', rom: 'siheom hwaiting', pt: 'Boa sorte na prova!', unit: 'ko-girias', level: 1 },
  { en: '밥 먹었어?', rom: 'bap meogeosseo', pt: 'Já comeu? (informal)', unit: 'ko-girias', level: 2 },
  { en: '말 놓아도 돼요?', rom: 'mal noado dwaeyo', pt: 'Posso falar informalmente com você?', unit: 'ko-girias', level: 3 },
];

export const KO_GAPS = [
  { sentence: '저___ 학생이에요. (tópico)', answer: '는', options: ['는', '은', '가', '를'], explanation: '저 termina em vogal → 는.', unit: 'ko-fundamentos' },
  { sentence: '이름___ 뭐예요? (sujeito)', answer: '이', options: ['이', '가', '는', '를'], explanation: '이름 termina em consoante (ㅁ) → 이.', unit: 'ko-fundamentos' },
  { sentence: '커피___ 마셔요. (objeto)', answer: '를', options: ['를', '을', '는', '이'], explanation: '커피 termina em vogal → 를.', unit: 'ko-fundamentos' },
  { sentence: '밥___ 먹어요. (objeto)', answer: '을', options: ['을', '를', '은', '가'], explanation: '밥 termina em consoante (ㅂ) → 을.', unit: 'ko-fundamentos' },
  { sentence: '저는 학생___. (ser)', answer: '이에요', options: ['이에요', '예요', '있어요', '해요'], explanation: '학생 termina em consoante → 이에요.', unit: 'ko-fundamentos' },
  { sentence: '저는 의사___. (ser)', answer: '예요', options: ['예요', '이에요', '있어요', '아니요'], explanation: '의사 termina em vogal → 예요.', unit: 'ko-fundamentos' },
  { sentence: '학교에 ___. (ir, presente polido)', answer: '가요', options: ['가요', '가어요', '갔어요', '가다'], explanation: '가다: vogal ㅏ → 가 + 아요 = 가요.', unit: 'ko-gramatica' },
  { sentence: '물을 ___. (beber, presente polido)', answer: '마셔요', options: ['마셔요', '마시요', '마셨어요', '마시다'], explanation: '마시다 → 마시 + 어요 = 마셔요.', unit: 'ko-gramatica' },
  { sentence: '어제 영화를 ___. (ver, passado)', answer: '봤어요', options: ['봤어요', '봐요', '보았요', '볼래요'], explanation: '보다 → 봤어요 (passado).', unit: 'ko-gramatica' },
  { sentence: '어제 많이 ___. (estudar, passado)', answer: '공부했어요', options: ['공부했어요', '공부해요', '공부하었어요', '공부하고 싶어요'], explanation: '하다 → 했어요.', unit: 'ko-gramatica' },
  { sentence: '저는 고기를 ___ 먹어요. (não, por escolha)', answer: '안', options: ['안', '못', '지', '도'], explanation: '안 = não (por escolha).', unit: 'ko-gramatica' },
  { sentence: '오늘은 ___ 가요. (não consigo)', answer: '못', options: ['못', '안', '를', '는'], explanation: '못 = não consigo/não posso.', unit: 'ko-gramatica' },
  { sentence: '한국에 가고 ___. (quero)', answer: '싶어요', options: ['싶어요', '있어요', '해요', '주세요'], explanation: '-고 싶어요 = quero (fazer).', unit: 'ko-gramatica' },
  { sentence: '천천히 말해 ___. (por favor)', answer: '주세요', options: ['주세요', '싶어요', '있어요', '봐요'], explanation: '-아/어 주세요 = faça … por favor.', unit: 'ko-gramatica' },
  { sentence: '저는 스물다섯 ___이에요. (idade)', answer: '살', options: ['살', '시', '분', '원'], explanation: 'Idade: número nativo + 살.', unit: 'ko-fundamentos' },
  { sentence: '세 ___ 삼십 분이에요. (hora)', answer: '시', options: ['시', '살', '원', '번'], explanation: 'Hora: número nativo + 시.', unit: 'ko-fundamentos' },
  { sentence: '오천 ___이에요. (moeda)', answer: '원', options: ['원', '살', '시', '명'], explanation: 'Dinheiro: sino-coreano + 원.', unit: 'ko-vocabulario' },
  { sentence: '이 드라마 1___까지 봤어요. (episódio)', answer: '화', options: ['화', '살', '시', '원'], explanation: 'Episódio: número sino-coreano + 화.', unit: 'ko-cultura' },
  { sentence: '자막 ___ 보고 싶어요. (sem)', answer: '없이', options: ['없이', '있어', '하고', '처럼'], explanation: '없이 = sem: 자막 없이 = sem legenda.', unit: 'ko-cultura' },
  { sentence: '제일 좋아하는 가수가 ___예요? (quem)', answer: '누구', options: ['누구', '어디', '얼마', '언제'], explanation: '누구 = quem.', unit: 'ko-cultura' },
];

export const KO_TRUE_FALSE = [
  { statement: 'O coreano é escrito com o alfabeto Hangul, criado no século XV.', answer: true, explanation: 'Criado sob o rei Sejong e promulgado em 1446.' },
  { statement: 'Em coreano, o verbo costuma ficar no fim da frase.', answer: true, explanation: 'Ordem SOV: 저는 커피를 마셔요.' },
  { statement: 'ㅇ no início da sílaba tem som de “ng”.', answer: false, explanation: 'No início é mudo (아 = a); no fim da sílaba soa “ng” (강 = gang).', trap: true },
  { statement: '은/는 marca o tópico da frase.', answer: true, explanation: '저는 = quanto a mim / eu.' },
  { statement: '을 vem depois de vogal e 를 depois de consoante.', answer: false, explanation: 'É o contrário: 을 depois de consoante (밥을), 를 depois de vogal (커피를).', trap: true },
  { statement: 'A idade é dita com os números nativos: 스무 살 = 20 anos.', answer: true, explanation: 'Idade usa o sistema nativo + 살.' },
  { statement: 'Os minutos são ditos com os números nativos.', answer: false, explanation: 'Minutos usam sino-coreano (삼십 분); as horas usam o nativo (세 시).', trap: true },
  { statement: '만 significa 10.000.', answer: true, explanation: '만 원 = 10.000 wons.' },
  { statement: '안녕히 가세요 é dito para quem fica.', answer: false, explanation: 'É para quem vai embora. Para quem fica: 안녕히 계세요.', trap: true },
  { statement: '반말 é a fala informal, usada com amigos próximos.', answer: true, explanation: 'Com desconhecidos e mais velhos, use 존댓말.' },
  { statement: '대박 significa algo incrível.', answer: true, explanation: 'Gíria muito usada: 대박! = incrível!' },
  { statement: '오빠 é usado por homens para chamar o irmão mais velho.', answer: false, explanation: 'Homens dizem 형; 오빠 é usado por mulheres.', trap: true },
  { statement: '못 indica que você não consegue fazer algo.', answer: true, explanation: '못 가요 = não posso ir.' },
  { statement: '감사합니다 é uma forma informal de agradecer.', answer: false, explanation: 'É polida/formal. Informal: 고마워.', trap: true },
  { statement: '맛있어요 significa “está gostoso”.', answer: true, explanation: '정말 맛있어요! = está muito gostoso!' },
  { statement: '사랑해 é uma forma informal de dizer “eu te amo”.', answer: true, explanation: 'Forma polida: 사랑해요.' },
  { statement: '자막 significa “capítulo”.', answer: false, explanation: '자막 = legenda. Episódio = 화.', trap: true },
  { statement: '정주행 é gíria para maratonar uma série.', answer: true, explanation: '주말에 정주행했어요 = maratonei no fim de semana.' },
  { statement: 'Episódios são contados com números nativos: 하나 화.', answer: false, explanation: 'Usam sino-coreano: 1화 (일 화), 16화 (십육 화).', trap: true },
];

export const KO_TRANSLATE = [
  { pt: 'Eu sou estudante.', en: '저는 학생이에요.', wrong: ['저는 학생예요.', '저를 학생이에요.', '저는 학생 있어요.'], explanation: '학생 termina em consoante → 이에요; tópico com 는.' },
  { pt: 'Eu bebo café.', en: '저는 커피를 마셔요.', wrong: ['저는 커피을 마셔요.', '저는 마셔요 커피를.', '저는 커피가 마셔요.'], explanation: 'Ordem SOV e 를 depois de vogal.' },
  { pt: 'Não tenho dinheiro.', en: '돈이 없어요.', wrong: ['돈이 있어요.', '돈이 아니에요.', '돈를 없어요.'], explanation: '없어요 = não ter; 돈 termina em consoante → 이.' },
  { pt: 'Quero ir à Coreia.', en: '한국에 가고 싶어요.', wrong: ['한국에 가 싶어요.', '한국을 가고 있어요.', '한국에 가고 주세요.'], explanation: '-고 싶어요 = querer fazer.' },
  { pt: 'Ontem eu comi.', en: '어제 밥을 먹었어요.', wrong: ['어제 밥을 먹어요.', '어제 밥을 먹을 거예요.', '어제 밥이 먹었어요.'], explanation: 'Passado: 먹었어요.' },
  { pt: 'Tenho 20 anos.', en: '스무 살이에요.', wrong: ['이십 살이에요.', '스물 살이에요.', '스무 시예요.'], explanation: 'Idade: nativo; 스물 vira 스무 antes de 살.' },
  { pt: 'Sinto sua falta.', en: '보고 싶어.', wrong: ['보고 있어.', '보고 주세요.', '봐 싶어.'], explanation: '보다 + -고 싶다 = querer ver; usado como “sinto sua falta”.' },
  { pt: 'Não dê spoiler!', en: '스포하지 마세요!', wrong: ['스포해 주세요!', '스포 있어요!', '스포하고 싶어요!'], explanation: '-지 마세요 = não faça (pedido educado).' },
  { pt: 'Quanto custa?', en: '얼마예요?', wrong: ['몇 시예요?', '뭐예요?', '어디예요?'], explanation: '얼마 = quanto (preço).' },
];

/** Leitura do Hangul: sílabas e palavras → romanização (jogo “O Que Significa?”). */
const HANGUL: Array<[string, string]> = [
  ['가', 'ga'], ['나', 'na'], ['다', 'da'], ['라', 'ra'], ['마', 'ma'], ['바', 'ba'], ['사', 'sa'], ['아', 'a'], ['자', 'ja'], ['하', 'ha'],
  ['고', 'go'], ['누', 'nu'], ['미', 'mi'], ['소', 'so'], ['커', 'keo'], ['토', 'to'], ['파', 'pa'], ['치', 'chi'], ['한', 'han'], ['국', 'guk'],
  ['밥', 'bap'], ['김치', 'gimchi'], ['서울', 'seoul'], ['사랑', 'sarang'], ['친구', 'chingu'],
];
export const KO_HANGUL_QUIZ = HANGUL.map(([h, r], i) => {
  const pool = HANGUL.map((x) => x[1]).filter((x) => x !== r);
  const wrong = [pool[(i * 7 + 3) % pool.length], pool[(i * 11 + 5) % pool.length], pool[(i * 13 + 9) % pool.length]];
  const uniq = [...new Set(wrong)];
  for (let k = 0; uniq.length < 3; k++) { const c = pool[(i + k + 1) % pool.length]; if (!uniq.includes(c)) uniq.push(c); }
  return { gameSlug: 'desafio-das-siglas', prompt: `Como se lê **${h}**?`, answer: r, options: [r, ...uniq], explanation: `${h} = ${r}`, unit: 'ko-hangul', difficulty: 1 };
});

export const KO_QUOTES = [
  'Dez palavras por dia viram trezentas em um mês. 화이팅!',
  'O Hangul foi criado para que qualquer pessoa aprendesse a ler em poucos dias. Você também consegue.',
  'Cada cena de K-drama que você entende sem legenda é uma vitória.',
  'Errar a partícula faz parte. Quem fala, aprende.',
  'Leia em voz alta: o coreano entra pelo ouvido e sai pela boca.',
  'A romanização é a rodinha da bicicleta: use no começo e solte quando o Hangul ficar natural.',
];
