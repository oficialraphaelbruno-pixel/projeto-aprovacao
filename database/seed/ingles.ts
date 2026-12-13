/**
 * Área de Idiomas — Inglês (do básico ao intermediário, níveis A1–A2 do Quadro Europeu, CEFR).
 * Todo o conteúdo é ORIGINAL do Projeto Aprovação: explicações, exemplos, vocabulário e exercícios.
 * Nenhuma fala de filme/série é copiada. Foco do aluno: base sólida, escrita e fala.
 */

export const EN_SLUG = 'ingles';

export const EN_CONTEST = {
  slug: EN_SLUG,
  name: 'Inglês — do básico ao intermediário',
  shortName: 'Inglês',
  kind: 'idioma',
  organization: 'Idiomas',
  position: 'Inglês (A1 → B1)',
  board: null as string | null,
  examDate: null as string | null,
  logo: '/ingles-icon.svg',
  icon: '/ingles-icon.svg',
  sort: 2,
  theme: {
    primary: '#2b4a9b', primaryDark: '#1f3878', accent: '#ff6f7f', accentSoft: '#ffd3d8', navy: '#14224d', petrol: '#1f3878', onAccent: '#14224d',
    headline: 'Rumo ao inglês fluente', disclaimer: 'Área de idiomas do Projeto Aprovação: conteúdo original, sem vínculo com cursos ou escolas.',
  },
  info: { niveis: 'A1 → B1 (CEFR)', foco: ['escrita', 'leitura', 'fala', 'vocabulário', 'gramática'] },
};

export interface Lesson { intro: string; points: string[]; examples: Array<{ en: string; pt: string }>; tip?: string }
export interface EnUnit { slug: string; name: string; block: string; color: string; icon: string; lessons: Array<{ name: string; lesson: Lesson }> }

export const EN_UNITS: EnUnit[] = [
  {
    slug: 'en-fundamentos', name: 'Fundamentos', block: 'Nível A1', color: '#2b4a9b', icon: 'sparkles',
    lessons: [
      { name: 'Cumprimentos e apresentações', lesson: {
        intro: 'As primeiras frases de qualquer conversa: cumprimentar, dizer seu nome e perguntar como a pessoa está.',
        points: ['Hello / Hi = olá (Hi é mais informal).', 'Good morning (manhã), good afternoon (tarde), good evening (noite, ao chegar). Good night é só para despedida/dormir.', 'My name is… / I\'m… = Meu nome é… / Eu sou…', 'How are you? → I\'m fine, thanks. And you?', 'Nice to meet you = prazer em conhecer (só no primeiro encontro).'],
        examples: [{ en: 'Hi, my name is Rafael. Nice to meet you.', pt: 'Oi, meu nome é Rafael. Prazer em conhecer você.' }, { en: 'Good morning! How are you?', pt: 'Bom dia! Como você está?' }, { en: 'I\'m fine, thanks. And you?', pt: 'Estou bem, obrigado. E você?' }, { en: 'Where are you from? I\'m from Brazil.', pt: 'De onde você é? Sou do Brasil.' }, { en: 'See you tomorrow!', pt: 'Até amanhã!' }],
        tip: 'Em inglês não se diz “Good night” ao chegar em um lugar à noite — use “Good evening”.',
      } },
      { name: 'Pronomes pessoais', lesson: {
        intro: 'Os pronomes substituem os nomes. Em inglês o sujeito quase nunca é omitido, ao contrário do português.',
        points: ['I (eu) — sempre com letra maiúscula.', 'you (você/vocês), he (ele), she (ela), it (coisa ou animal), we (nós), they (eles/elas).', 'Depois do verbo usamos: me, you, him, her, it, us, them.', 'Não existe “está chovendo” sem sujeito: It is raining.'],
        examples: [{ en: 'She works in a bank.', pt: 'Ela trabalha em um banco.' }, { en: 'They are my friends.', pt: 'Eles são meus amigos.' }, { en: 'It is cold today.', pt: 'Está frio hoje.' }, { en: 'Call me later.', pt: 'Me ligue mais tarde.' }, { en: 'I love them.', pt: 'Eu amo eles.' }],
        tip: '“It” é obrigatório para clima, horas e distâncias: It\'s late. It\'s 10 km.',
      } },
      { name: 'Verbo to be (presente)', lesson: {
        intro: 'O verbo to be significa ser OU estar. É o verbo mais usado do inglês.',
        points: ['I am · you are · he/she/it is · we are · they are.', 'Contrações: I\'m, you\'re, he\'s, she\'s, it\'s, we\'re, they\'re.', 'Negativa: acrescente not → I\'m not, she isn\'t, they aren\'t.', 'Pergunta: inverta → Are you tired? Is he at home?'],
        examples: [{ en: 'I am a student.', pt: 'Eu sou estudante.' }, { en: 'She is at work.', pt: 'Ela está no trabalho.' }, { en: 'We aren\'t late.', pt: 'Nós não estamos atrasados.' }, { en: 'Are you ready?', pt: 'Você está pronto?' }, { en: 'Yes, I am. / No, I\'m not.', pt: 'Sim, estou. / Não, não estou.' }],
        tip: 'Respostas curtas usam o verbo, não só “yes”: Are you Brazilian? — Yes, I am.',
      } },
      { name: 'Artigos a, an e the', lesson: {
        intro: 'A/an = um/uma (algo não específico). The = o/a/os/as (algo específico).',
        points: ['Use a antes de SOM de consoante: a book, a university (som de “iu”).', 'Use an antes de SOM de vogal: an apple, an hour (o h é mudo).', 'The serve para singular e plural: the car, the cars.', 'Profissões levam artigo: She is a doctor (nunca “She is doctor”).'],
        examples: [{ en: 'I have a car and an old bike.', pt: 'Eu tenho um carro e uma bicicleta velha.' }, { en: 'The car is red.', pt: 'O carro é vermelho.' }, { en: 'He is an engineer.', pt: 'Ele é engenheiro.' }, { en: 'Wait an hour.', pt: 'Espere uma hora.' }],
        tip: 'Regra de ouro: o que manda é o SOM, não a letra (a uniform, an honest man).',
      } },
      { name: 'Números', lesson: {
        intro: 'Números aparecem em preços, telefones, horários e datas. Aprenda o padrão e você conta até milhões.',
        points: ['0–10: zero, one, two, three, four, five, six, seven, eight, nine, ten.', '11–19: eleven, twelve, thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen.', 'Dezenas: twenty, thirty, forty (sem u!), fifty, sixty, seventy, eighty, ninety.', '21 = twenty-one (com hífen). 100 = one hundred. 1,000 = one thousand. 1,000,000 = one million.', 'No inglês a vírgula separa milhares e o ponto separa decimais: 1,500.75.'],
        examples: [{ en: 'It costs forty-five dollars.', pt: 'Custa quarenta e cinco dólares.' }, { en: 'I am thirty-two years old.', pt: 'Eu tenho trinta e dois anos.' }, { en: 'My number is nine, eight, seven…', pt: 'Meu número é nove, oito, sete…' }, { en: 'Three hundred and fifty people.', pt: 'Trezentas e cinquenta pessoas.' }],
        tip: 'Idade usa o verbo to be: I am 30 (years old) — nunca “I have 30 years”.',
      } },
      { name: 'Dias, meses e horas', lesson: {
        intro: 'Dias da semana e meses são sempre escritos com letra maiúscula em inglês.',
        points: ['Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.', 'January, February, March, April, May, June, July, August, September, October, November, December.', 'What time is it? → It\'s seven o\'clock / It\'s half past seven (7:30) / It\'s a quarter to eight (7:45).', 'on + dia (on Monday), in + mês (in May), at + hora (at 9 a.m.).'],
        examples: [{ en: 'The meeting is on Friday at 10 a.m.', pt: 'A reunião é na sexta-feira às 10h.' }, { en: 'My birthday is in July.', pt: 'Meu aniversário é em julho.' }, { en: 'It\'s half past six.', pt: 'São seis e meia.' }, { en: 'See you on Sunday.', pt: 'Te vejo no domingo.' }],
        tip: 'a.m. = da meia-noite ao meio-dia; p.m. = do meio-dia à meia-noite.',
      } },
      { name: 'Como ler números: regras', lesson: {
        intro: 'Números aparecem o tempo todo em placares, datas, preços e estatísticas. Cada tipo tem uma regra própria de leitura.',
        points: [
          'Ordinais (posições e datas): 1st first, 2nd second, 3rd third, 4th fourth, 5th fifth, 9th ninth, 12th twelfth, 20th twentieth, 21st twenty-first.',
          'Anos: lidos em pares → 1998 = nineteen ninety-eight; 2026 = twenty twenty-six. De 2000 a 2009: 2005 = two thousand and five. 1905 = nineteen oh-five.',
          'Decimais usam PONTO e se lê “point”: 2.5 = two point five; 0.75 = zero point seven five.',
          'Milhares usam VÍRGULA: 1,500 = one thousand five hundred (também “fifteen hundred”).',
          'Porcentagem: 60% = sixty percent. Preço: $4.99 = four ninety-nine (ou four dollars and ninety-nine cents).',
          'Telefone: dígito por dígito; o zero pode ser “oh” e números repetidos viram “double”: 55 = double five.',
        ],
        examples: [{ en: 'We finished in third place.', pt: 'Terminamos em terceiro lugar.' }, { en: 'I was born in nineteen ninety-five.', pt: 'Eu nasci em 1995.' }, { en: 'The ticket costs twenty-four ninety-nine.', pt: 'O ingresso custa 24,99.' }, { en: 'Our team had sixty percent of possession.', pt: 'Nosso time teve sessenta por cento de posse de bola.' }, { en: 'Today is the twenty-first of June.', pt: 'Hoje é 21 de junho.' }],
        tip: 'Cuidado com a vírgula e o ponto: em inglês, 1.5 é “um e meio” e 1,500 é “mil e quinhentos” — o contrário do português.',
      } },
    ],
  },
  {
    slug: 'en-gramatica', name: 'Gramática essencial', block: 'Nível A1–A2', color: '#c8283c', icon: 'book-open',
    lessons: [
      { name: 'Present simple', lesson: {
        intro: 'Usado para rotinas, hábitos e fatos: o que você faz normalmente.',
        points: ['Afirmativa: I work · she works (he/she/it ganha -s ou -es: watches, goes).', 'Negativa: I don\'t work · she doesn\'t work (depois de doesn\'t o verbo volta ao normal).', 'Pergunta: Do you work? · Does she work?', 'Palavras-chave: always, usually, often, sometimes, never, every day.'],
        examples: [{ en: 'I study English every day.', pt: 'Eu estudo inglês todos os dias.' }, { en: 'She works at a bank.', pt: 'Ela trabalha em um banco.' }, { en: 'He doesn\'t drink coffee.', pt: 'Ele não bebe café.' }, { en: 'Do you live near here?', pt: 'Você mora perto daqui?' }, { en: 'Does it rain a lot in May?', pt: 'Chove muito em maio?' }],
        tip: 'Erro clássico de brasileiro: “She don\'t like”. O certo é “She doesn\'t like”.',
      } },
      { name: 'Present continuous', lesson: {
        intro: 'Ações acontecendo agora ou neste período: to be + verbo com -ing.',
        points: ['I am working · she is reading · they are playing.', 'Negativa: I\'m not sleeping. Pergunta: Are you listening?', 'Regras do -ing: make → making (tira o e), run → running (dobra a consoante).', 'Palavras-chave: now, right now, at the moment, today.'],
        examples: [{ en: 'I am studying right now.', pt: 'Estou estudando agora.' }, { en: 'She is talking on the phone.', pt: 'Ela está falando ao telefone.' }, { en: 'We aren\'t watching TV.', pt: 'Não estamos assistindo TV.' }, { en: 'What are you doing?', pt: 'O que você está fazendo?' }],
        tip: 'Verbos de sentimento/estado (like, want, know) normalmente NÃO usam -ing: I want, não “I am wanting”.',
      } },
      { name: 'Past simple', lesson: {
        intro: 'Ações terminadas no passado. Verbos regulares ganham -ed; os irregulares têm forma própria.',
        points: ['Regulares: work → worked, study → studied, stop → stopped.', 'Irregulares comuns: go → went, have → had, see → saw, make → made.', 'Negativa e pergunta com did: I didn\'t go · Did you go? (o verbo volta ao normal).', 'To be no passado: I/he/she/it was · you/we/they were.'],
        examples: [{ en: 'I worked a lot yesterday.', pt: 'Eu trabalhei muito ontem.' }, { en: 'We went to the beach last weekend.', pt: 'Fomos à praia no último fim de semana.' }, { en: 'She didn\'t call me.', pt: 'Ela não me ligou.' }, { en: 'Did you see the game?', pt: 'Você viu o jogo?' }, { en: 'I was tired last night.', pt: 'Eu estava cansado ontem à noite.' }],
        tip: 'Depois de did/didn\'t nunca use o passado: “Did you went” está errado; o certo é “Did you go”.',
      } },
      { name: 'Futuro: will e going to', lesson: {
        intro: 'Dois jeitos principais de falar do futuro.',
        points: ['will: decisões na hora, promessas e previsões → I\'ll help you.', 'going to: planos já decididos → I\'m going to travel in July.', 'Negativa: won\'t (= will not) · I\'m not going to…', 'Perguntas: Will you come? · Are you going to study?'],
        examples: [{ en: 'I\'ll call you tonight.', pt: 'Eu te ligo hoje à noite.' }, { en: 'I\'m going to take the exam next year.', pt: 'Vou fazer a prova no ano que vem.' }, { en: 'It will be difficult, but we won\'t give up.', pt: 'Vai ser difícil, mas não vamos desistir.' }, { en: 'Are you going to buy a car?', pt: 'Você vai comprar um carro?' }],
      } },
      { name: 'Can e can\'t', lesson: {
        intro: 'Can expressa habilidade, possibilidade e pedido. É igual para todas as pessoas.',
        points: ['I can swim · she can drive (sem -s!).', 'Negativa: can\'t (cannot).', 'Pedidos educados: Can you help me? Could you…? (mais formal).', 'O verbo depois de can fica no infinitivo sem to: can speak, nunca “can to speak”.'],
        examples: [{ en: 'I can speak Spanish.', pt: 'Eu sei falar espanhol.' }, { en: 'She can\'t come today.', pt: 'Ela não pode vir hoje.' }, { en: 'Can you repeat, please?', pt: 'Pode repetir, por favor?' }, { en: 'Could you speak more slowly?', pt: 'Você poderia falar mais devagar?' }],
      } },
      { name: 'There is e there are', lesson: {
        intro: 'Equivale ao “há/tem” do português para dizer que algo existe.',
        points: ['There is + singular: There is a bank near here.', 'There are + plural: There are two banks.', 'Negativa: There isn\'t / There aren\'t any…', 'Pergunta: Is there…? / Are there…?'],
        examples: [{ en: 'There is a problem with my account.', pt: 'Há um problema com a minha conta.' }, { en: 'There are many people here.', pt: 'Tem muita gente aqui.' }, { en: 'Is there a pharmacy nearby?', pt: 'Tem uma farmácia por perto?' }, { en: 'There aren\'t any tickets left.', pt: 'Não sobrou nenhum ingresso.' }],
        tip: 'Nunca use “have” nesse sentido: “Have a bank here” está errado.',
      } },
      { name: 'Possessivos', lesson: {
        intro: 'Indicam a quem algo pertence.',
        points: ['my, your, his (dele), her (dela), its, our, their.', '’s para pessoas: Ana\'s car = o carro da Ana.', 'Pronomes sem substantivo: mine, yours, his, hers, ours, theirs → This book is mine.', 'Cuidado: its (dele/dela, coisa) ≠ it\'s (it is).'],
        examples: [{ en: 'This is my brother.', pt: 'Este é meu irmão.' }, { en: 'Her name is Julia.', pt: 'O nome dela é Julia.' }, { en: 'That is Pedro\'s house.', pt: 'Aquela é a casa do Pedro.' }, { en: 'Is this phone yours?', pt: 'Este celular é seu?' }],
      } },
      { name: 'Preposições in, on e at', lesson: {
        intro: 'As três preposições mais usadas para tempo e lugar.',
        points: ['Tempo: in (meses, anos, períodos: in 2027, in the morning) · on (dias e datas: on Monday) · at (horas: at 8 p.m., at night).', 'Lugar: in (dentro: in the room, in Brazil) · on (sobre/superfície: on the table) · at (ponto/local: at the bank, at home).'],
        examples: [{ en: 'I was born in 1995.', pt: 'Eu nasci em 1995.' }, { en: 'The keys are on the table.', pt: 'As chaves estão na mesa.' }, { en: 'I\'m at home.', pt: 'Estou em casa.' }, { en: 'We meet on Fridays at 7.', pt: 'Nos encontramos às sextas às 7.' }],
      } },
    ],
  },
  {
    slug: 'en-verbos', name: 'Verbos', block: 'Nível A1–A2', color: '#7c3aed', icon: 'zap',
    lessons: [
      { name: 'Verbos irregulares mais usados', lesson: {
        intro: 'Poucos verbos irregulares aparecem na maior parte das conversas. Memorize-os em grupos.',
        points: ['be – was/were – been · have – had – had · do – did – done · go – went – gone.', 'get – got – got/gotten · make – made – made · say – said – said · see – saw – seen.', 'take – took – taken · come – came – come · know – knew – known · think – thought – thought.', 'buy – bought – bought · eat – ate – eaten · write – wrote – written · speak – spoke – spoken.'],
        examples: [{ en: 'I bought a new phone.', pt: 'Comprei um celular novo.' }, { en: 'She said yes.', pt: 'Ela disse sim.' }, { en: 'We ate pizza last night.', pt: 'Comemos pizza ontem à noite.' }, { en: 'He wrote an email to the manager.', pt: 'Ele escreveu um e-mail para o gerente.' }],
        tip: 'Pratique na Arena: os jogos trazem estes verbos de volta na revisão quando você erra.',
      } },
      { name: 'Have, get, make, do e take', lesson: {
        intro: 'Verbos “coringa” que mudam de sentido conforme a palavra que vem depois.',
        points: ['have breakfast/lunch/dinner (tomar café/almoçar/jantar), have a shower.', 'get = conseguir, receber, ficar: get a job, get an email, get tired.', 'make = fazer/criar: make a decision, make money, make a mistake.', 'do = fazer/executar: do homework, do the dishes, do business.', 'take = pegar/levar/tomar: take a bus, take a photo, take a test.'],
        examples: [{ en: 'I made a mistake.', pt: 'Cometi um erro.' }, { en: 'She got a new job.', pt: 'Ela conseguiu um emprego novo.' }, { en: 'Let\'s take a break.', pt: 'Vamos fazer uma pausa.' }, { en: 'Did you do your homework?', pt: 'Você fez sua lição de casa?' }],
      } },
      { name: 'Phrasal verbs básicos', lesson: {
        intro: 'Verbo + partícula que forma um sentido novo. São muito usados no inglês do dia a dia.',
        points: ['wake up (acordar) · get up (levantar) · turn on/off (ligar/desligar).', 'look for (procurar) · find out (descobrir) · give up (desistir).', 'go on (continuar) · come back (voltar) · pick up (buscar/pegar).'],
        examples: [{ en: 'I wake up at six.', pt: 'Eu acordo às seis.' }, { en: 'Turn off the light, please.', pt: 'Apague a luz, por favor.' }, { en: 'I\'m looking for a new job.', pt: 'Estou procurando um emprego novo.' }, { en: 'Don\'t give up!', pt: 'Não desista!' }],
      } },
    ],
  },
  {
    slug: 'en-vocabulario', name: 'Vocabulário essencial', block: 'Nível A1–A2', color: '#0e9f6e', icon: 'library',
    lessons: [
      { name: 'Família e pessoas', lesson: { intro: 'Palavras para falar de você e das pessoas próximas.', points: ['mother, father, parents, brother, sister, son, daughter, husband, wife.', 'friend, neighbor, boss, coworker.'], examples: [{ en: 'My parents live in Minas Gerais.', pt: 'Meus pais moram em Minas Gerais.' }, { en: 'I have two sisters.', pt: 'Eu tenho duas irmãs.' }, { en: 'My boss is very busy.', pt: 'Meu chefe está muito ocupado.' }] } },
      { name: 'Trabalho e escritório', lesson: { intro: 'Vocabulário útil no trabalho e em entrevistas.', points: ['job, work, meeting, deadline, salary, manager, customer, report.', 'to apply for a job (candidatar-se), to hire (contratar), to fire (demitir).'], examples: [{ en: 'The meeting starts at nine.', pt: 'A reunião começa às nove.' }, { en: 'I applied for a new job.', pt: 'Eu me candidatei a um novo emprego.' }, { en: 'The deadline is tomorrow.', pt: 'O prazo é amanhã.' }] } },
      { name: 'Casa e rotina', lesson: { intro: 'Descreva sua casa e o seu dia.', points: ['house, kitchen, bedroom, bathroom, living room.', 'wake up, take a shower, have breakfast, go to work, go to bed.'], examples: [{ en: 'I take a shower every morning.', pt: 'Eu tomo banho toda manhã.' }, { en: 'The kitchen is small.', pt: 'A cozinha é pequena.' }, { en: 'I go to bed at eleven.', pt: 'Eu vou dormir às onze.' }] } },
      { name: 'Comida e restaurante', lesson: { intro: 'Para pedir comida e falar do que você gosta.', points: ['breakfast, lunch, dinner, water, coffee, bread, rice, beans, chicken, beef.', 'the menu, the bill (a conta), a table for two.'], examples: [{ en: 'Can I see the menu, please?', pt: 'Posso ver o cardápio, por favor?' }, { en: 'I\'d like a coffee.', pt: 'Eu gostaria de um café.' }, { en: 'Could we have the bill?', pt: 'Pode trazer a conta?' }] } },
      { name: 'Viagem e cidade', lesson: { intro: 'Vocabulário para viajar e se localizar.', points: ['airport, flight, ticket, passport, hotel, street, station, left, right, straight ahead.'], examples: [{ en: 'Where is the train station?', pt: 'Onde fica a estação de trem?' }, { en: 'Turn left and go straight ahead.', pt: 'Vire à esquerda e siga em frente.' }, { en: 'My flight is delayed.', pt: 'Meu voo está atrasado.' }] } },
    ],
  },
  {
    slug: 'en-conversacao', name: 'Conversação', block: 'Nível A2', color: '#d97706', icon: 'message-circle',
    lessons: [
      { name: 'Pedindo informações e ajuda', lesson: {
        intro: 'Frases para não travar quando você não entende ou precisa de ajuda.',
        points: ['Excuse me… (para chamar a atenção) · Sorry? (não entendi).', 'Could you repeat that, please? · Could you speak more slowly?', 'How do you say … in English? · What does … mean?', 'Can you help me? · Where is…?'],
        examples: [{ en: 'Excuse me, where is the bathroom?', pt: 'Com licença, onde fica o banheiro?' }, { en: 'Sorry, I don\'t understand.', pt: 'Desculpe, não entendo.' }, { en: 'What does “deadline” mean?', pt: 'O que significa “deadline”?' }, { en: 'How do you say “boleto” in English?', pt: 'Como se diz “boleto” em inglês?' }],
        tip: 'Pedir para repetir é normal e educado. Melhor perguntar do que fingir que entendeu.',
      } },
      { name: 'Restaurante e compras', lesson: {
        intro: 'Situações do dia a dia em viagens.',
        points: ['I\'d like… (eu gostaria) é mais educado que I want.', 'How much is it? / How much does it cost?', 'Can I pay by card? · Do you have this in a smaller size?'],
        examples: [{ en: 'I\'d like the chicken, please.', pt: 'Eu gostaria do frango, por favor.' }, { en: 'How much is this jacket?', pt: 'Quanto custa esta jaqueta?' }, { en: 'Can I pay by card?', pt: 'Posso pagar com cartão?' }, { en: 'Just looking, thanks.', pt: 'Só olhando, obrigado.' }],
      } },
      { name: 'Falando sobre você', lesson: {
        intro: 'Apresente-se com mais detalhes: trabalho, hobbies e objetivos.',
        points: ['I work as… / I work in… · I\'m studying for…', 'In my free time, I like… + verbo com -ing (I like reading).', 'My goal is to… (meu objetivo é…).'],
        examples: [{ en: 'I work as a salesperson.', pt: 'Eu trabalho como vendedor.' }, { en: 'In my free time, I like playing soccer.', pt: 'No meu tempo livre, gosto de jogar futebol.' }, { en: 'My goal is to pass a public exam.', pt: 'Meu objetivo é passar em um concurso público.' }, { en: 'I\'m learning English to travel.', pt: 'Estou aprendendo inglês para viajar.' }],
      } },
    ],
  },
  {
    slug: 'en-escrita', name: 'Escrita', block: 'Nível A2–B1', color: '#0891b2', icon: 'pen-line',
    lessons: [
      { name: 'Ordem das palavras na frase', lesson: {
        intro: 'A frase em inglês segue quase sempre: sujeito + verbo + complemento (SVO).',
        points: ['I (sujeito) drink (verbo) coffee (complemento).', 'O adjetivo vem ANTES do substantivo: a big house (não “a house big”).', 'Advérbios de frequência antes do verbo principal: I always study at night.', 'Lugar antes de tempo no fim da frase: I go to work every day.'],
        examples: [{ en: 'She has a beautiful voice.', pt: 'Ela tem uma voz bonita.' }, { en: 'I usually wake up early.', pt: 'Eu geralmente acordo cedo.' }, { en: 'We study English at home on Saturdays.', pt: 'Estudamos inglês em casa aos sábados.' }],
      } },
      { name: 'Conectores', lesson: {
        intro: 'Conectores ligam ideias e deixam o texto mais natural.',
        points: ['and (e) · but (mas) · or (ou) · because (porque) · so (então/por isso).', 'also (também) · however (no entanto) · first, then, finally (primeiro, depois, por fim).'],
        examples: [{ en: 'I was tired, but I studied.', pt: 'Eu estava cansado, mas estudei.' }, { en: 'I study every day because I want a better job.', pt: 'Estudo todo dia porque quero um emprego melhor.' }, { en: 'It was raining, so we stayed home.', pt: 'Estava chovendo, então ficamos em casa.' }, { en: 'First, read the text. Then, answer the questions.', pt: 'Primeiro, leia o texto. Depois, responda às perguntas.' }],
      } },
      { name: 'Mensagens e e-mails curtos', lesson: {
        intro: 'Estrutura simples para escrever mensagens profissionais ou pessoais.',
        points: ['Abertura: Hi Ana, / Dear Mr. Smith,', 'Motivo: I\'m writing to… (escrevo para…)', 'Pedido: Could you please…? · I would like to…', 'Fechamento: Thank you, / Best regards, + seu nome.'],
        examples: [{ en: 'Hi John, I\'m writing to confirm our meeting on Monday.', pt: 'Oi John, escrevo para confirmar nossa reunião na segunda.' }, { en: 'Could you please send me the report?', pt: 'Você poderia me enviar o relatório?' }, { en: 'Thank you for your help. Best regards, Rafael.', pt: 'Obrigado pela ajuda. Atenciosamente, Rafael.' }],
      } },
    ],
  },
  {
    slug: 'en-esportes', name: 'Esportes e futebol', block: 'Nível A1–A2', color: '#16a34a', icon: 'trophy',
    lessons: [
      { name: 'Vocabulário do futebol', lesson: {
        intro: 'As palavras básicas para entender um jogo, ler notícias e conversar sobre futebol em inglês.',
        points: [
          'Nos EUA o futebol se chama soccer; no Reino Unido, football. O “futebol americano” é American football.',
          'Pessoas: team (time), player (jogador), coach/manager (técnico), referee (árbitro), fan/supporter (torcedor).',
          'Posições: goalkeeper (goleiro), defender (zagueiro/defensor), midfielder (meio-campista), forward/striker (atacante), winger (ponta).',
          'Lugar e jogo: pitch/field (campo), stadium (estádio), match/game (partida), goal (gol e também a trave/meta), league (liga), cup (copa), championship (campeonato).',
        ],
        examples: [{ en: 'He is the best striker in the league.', pt: 'Ele é o melhor atacante da liga.' }, { en: 'The goalkeeper saved a penalty.', pt: 'O goleiro defendeu um pênalti.' }, { en: 'The fans are singing in the stadium.', pt: 'Os torcedores estão cantando no estádio.' }, { en: 'Our coach changed the team.', pt: 'Nosso técnico mudou o time.' }, { en: 'Do you play soccer?', pt: 'Você joga futebol?' }],
        tip: '“Goal” é o gol marcado e também a meta: “He scored a goal” / “The ball went into the goal”.',
      } },
      { name: 'Placares, posições e estatísticas', lesson: {
        intro: 'Como ler e falar os números do esporte: placar, minuto do jogo, classificação e estatísticas.',
        points: [
          'Placar no inglês britânico: 2-0 = two-nil; 1-1 = one all (ou one-one); 0-0 = nil-nil (ou “a goalless draw”).',
          'Placar no inglês americano: 2-0 = two to nothing (ou two-zero); 3-1 = three to one.',
          'Resultado: win (vitória), draw (UK) / tie (US) (empate), loss (derrota). We won 3-1. / They lost 2-0. / It ended in a draw.',
          'Minuto do jogo usa ordinal: in the 90th minute = in the ninetieth minute. Acréscimos = stoppage time / added time.',
          'Classificação: first place, top of the table (líder), relegation (rebaixamento), points (pontos), goal difference (saldo de gols).',
          'Camisa: number ten (camisa 10). Estatística: sixty percent possession, five shots on target (chutes no gol).',
        ],
        examples: [{ en: 'Brazil won two-nil.', pt: 'O Brasil venceu por 2 a 0.' }, { en: 'The final score was three to one.', pt: 'O placar final foi 3 a 1.' }, { en: 'It ended one all.', pt: 'Terminou 1 a 1.' }, { en: 'He scored in the ninetieth minute.', pt: 'Ele marcou aos 45 do segundo tempo (90º minuto).' }, { en: 'We are top of the table with forty points.', pt: 'Somos líderes da tabela com quarenta pontos.' }],
        tip: 'Leia o placar com o vencedor primeiro na frase: “We beat them three-one” ou “They lost three-one”.',
      } },
      { name: 'Regras do jogo', lesson: {
        intro: 'As regras principais do futebol, com os termos que aparecem em transmissões e notícias.',
        points: [
          'Each team has eleven players. A match has two halves of forty-five minutes (dois tempos de 45 minutos) and a half-time break (intervalo).',
          'Kick-off (saída de bola), throw-in (lateral), corner (escanteio), goal kick (tiro de meta).',
          'Foul (falta), free kick (cobrança de falta), penalty (pênalti), offside (impedimento).',
          'Yellow card (cartão amarelo), red card (cartão vermelho): two yellow cards in the same match mean a red card. A sent-off player cannot be replaced.',
          'Substitution (substituição), extra time (prorrogação), penalty shoot-out (disputa de pênaltis), VAR (árbitro de vídeo).',
        ],
        examples: [{ en: 'The referee gave a penalty.', pt: 'O árbitro marcou pênalti.' }, { en: 'He was offside.', pt: 'Ele estava impedido.' }, { en: 'He got a red card and was sent off.', pt: 'Ele levou cartão vermelho e foi expulso.' }, { en: 'The game went to extra time.', pt: 'O jogo foi para a prorrogação.' }, { en: 'They won on penalties.', pt: 'Eles venceram nos pênaltis.' }],
        tip: 'Em inglês, “pênalti marcado” é “a penalty was given/awarded”, e “converter” é “score”. Errar o pênalti = “miss a penalty”.',
      } },
      { name: 'Narração e conversa de torcedor', lesson: {
        intro: 'Frases para assistir a um jogo, comentar com amigos e entender narradores.',
        points: [
          'Narração: What a goal! (Que golaço!) · He scores! · It\'s in! · So close! (Quase!) · What a save! (Que defesa!)',
          'Torcida: Which team do you support? (Para qual time você torce?) · I support… · Come on! (Vamos!)',
          'Opinião: They were unlucky (foram azarados) · The referee made a bad decision · They deserved to win (mereceram vencer).',
        ],
        examples: [{ en: 'Which team do you support?', pt: 'Para qual time você torce?' }, { en: 'Did you watch the game last night?', pt: 'Você viu o jogo ontem à noite?' }, { en: 'What a save!', pt: 'Que defesa!' }, { en: 'They deserved to win.', pt: 'Eles mereceram vencer.' }, { en: 'I can\'t believe we lost!', pt: 'Não acredito que perdemos!' }],
      } },
      { name: 'Outros esportes e suas contagens', lesson: {
        intro: 'Cada esporte tem um jeito próprio de contar pontos. Conhecer as regras ajuda a entender os números.',
        points: [
          'Tennis: love = zero; os pontos de um game são 15, 30, 40 e game. 40-40 = deuce; depois vem advantage (vantagem).',
          'Basketball: points (pontos), four quarters (quatro quartos), a three-pointer (cesta de três).',
          'Volleyball: sets (sets) e points; uma partida vai até três sets vencidos (best of five).',
          'Formula 1: lap (volta), pole position (largar em primeiro), podium (pódio), pit stop (parada nos boxes).',
          'Corrida e atletismo: lap (volta), finish line (linha de chegada), personal best (recorde pessoal).',
        ],
        examples: [{ en: 'The score is thirty-love.', pt: 'O placar está 30 a 0 (tênis).' }, { en: 'It\'s deuce.', pt: 'Está 40 a 40 (iguais).' }, { en: 'She scored a three-pointer.', pt: 'Ela fez uma cesta de três.' }, { en: 'He started from pole position.', pt: 'Ele largou na pole position.' }, { en: 'I ran five kilometers today.', pt: 'Eu corri cinco quilômetros hoje.' }],
        tip: 'No tênis, quem está sacando é dito primeiro: “fifteen-love” = o sacador tem 15 e o adversário 0.',
      } },
    ],
  },
];

/** Vocabulário (EN → PT) com exemplo. Categoria = tema; unit = unidade relacionada. */
export const EN_VOCAB: Array<{ term: string; pt: string; category: string; example: string; unit: string }> = [
  // Pessoas e família
  ...([['mother', 'mãe', 'My mother is a teacher.'], ['father', 'pai', 'My father works a lot.'], ['parents', 'pais (pai e mãe)', 'My parents live near me.'], ['brother', 'irmão', 'I have one brother.'], ['sister', 'irmã', 'My sister is older than me.'], ['son', 'filho', 'Their son is five years old.'], ['daughter', 'filha', 'She has a daughter.'], ['husband', 'marido', 'Her husband is a driver.'], ['wife', 'esposa', 'His wife is a nurse.'], ['grandmother', 'avó', 'My grandmother cooks very well.'], ['friend', 'amigo(a)', 'He is my best friend.'], ['neighbor', 'vizinho(a)', 'Our neighbor is very kind.'], ['child', 'criança (plural: children)', 'The children are at school.'], ['people', 'pessoas', 'Many people work here.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Família e pessoas', unit: 'en-vocabulario' })),
  // Trabalho
  ...([['job', 'emprego', 'I need a new job.'], ['work', 'trabalho / trabalhar', 'I go to work by bus.'], ['meeting', 'reunião', 'The meeting is at ten.'], ['deadline', 'prazo final', 'The deadline is Friday.'], ['salary', 'salário', 'The salary is good.'], ['boss', 'chefe', 'My boss is on vacation.'], ['manager', 'gerente', 'Talk to the manager.'], ['customer', 'cliente', 'The customer is waiting.'], ['coworker', 'colega de trabalho', 'My coworker helped me.'], ['report', 'relatório', 'I finished the report.'], ['to hire', 'contratar', 'They want to hire two people.'], ['to fire', 'demitir', 'The company fired ten workers.'], ['skill', 'habilidade', 'English is an important skill.'], ['goal', 'objetivo, meta', 'My goal is to pass the exam.'], ['career', 'carreira', 'She has a great career.'], ['experience', 'experiência', 'Do you have experience?']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Trabalho', unit: 'en-vocabulario' })),
  // Casa e rotina
  ...([['house', 'casa', 'Their house is big.'], ['kitchen', 'cozinha', 'Dinner is in the kitchen.'], ['bedroom', 'quarto', 'My bedroom is small.'], ['bathroom', 'banheiro', 'Where is the bathroom?'], ['living room', 'sala de estar', 'We watch TV in the living room.'], ['key', 'chave', 'I lost my key.'], ['bed', 'cama', 'I go to bed early.'], ['to wake up', 'acordar', 'I wake up at six.'], ['to cook', 'cozinhar', 'I cook on Sundays.'], ['to clean', 'limpar', 'We clean the house on Saturdays.'], ['to sleep', 'dormir', 'I sleep eight hours.'], ['tired', 'cansado', 'I am tired today.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Casa e rotina', unit: 'en-vocabulario' })),
  // Comida
  ...([['breakfast', 'café da manhã', 'I have breakfast at seven.'], ['lunch', 'almoço', 'Lunch is ready.'], ['dinner', 'jantar', 'Let\'s have dinner together.'], ['water', 'água', 'A glass of water, please.'], ['bread', 'pão', 'I buy bread every morning.'], ['rice', 'arroz', 'Rice and beans are delicious.'], ['beans', 'feijão', 'Brazilians eat a lot of beans.'], ['chicken', 'frango', 'I\'d like the chicken.'], ['beef', 'carne bovina', 'The beef is very good.'], ['menu', 'cardápio', 'Can I see the menu?'], ['bill', 'conta (restaurante)', 'Could we have the bill?'], ['hungry', 'com fome', 'I\'m hungry.'], ['thirsty', 'com sede', 'Are you thirsty?']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Comida', unit: 'en-vocabulario' })),
  // Viagem e cidade
  ...([['airport', 'aeroporto', 'The airport is far.'], ['flight', 'voo', 'My flight is at 8 p.m.'], ['ticket', 'passagem, ingresso', 'I bought two tickets.'], ['passport', 'passaporte', 'Don\'t forget your passport.'], ['luggage', 'bagagem', 'My luggage is heavy.'], ['street', 'rua', 'I live on this street.'], ['station', 'estação', 'The station is near here.'], ['left', 'esquerda', 'Turn left.'], ['right', 'direita / certo', 'Turn right at the bank.'], ['straight ahead', 'em frente', 'Go straight ahead.'], ['near', 'perto', 'Is it near here?'], ['far', 'longe', 'It is not far.'], ['map', 'mapa', 'Do you have a map?'], ['trip', 'viagem', 'Have a nice trip!']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Viagem e cidade', unit: 'en-vocabulario' })),
  // Dinheiro e compras
  ...([['money', 'dinheiro', 'I need to save money.'], ['price', 'preço', 'The price is high.'], ['cheap', 'barato', 'This shirt is cheap.'], ['expensive', 'caro', 'The car is too expensive.'], ['to pay', 'pagar', 'Can I pay by card?'], ['to buy', 'comprar', 'I want to buy a phone.'], ['to save', 'economizar / guardar', 'I save money every month.'], ['to spend', 'gastar', 'Don\'t spend too much.'], ['bank account', 'conta bancária', 'I opened a bank account.'], ['loan', 'empréstimo', 'He asked for a loan.'], ['debt', 'dívida', 'I want to pay my debts.'], ['change', 'troco / mudança', 'Keep the change.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Dinheiro e compras', unit: 'en-vocabulario' })),
  // Tempo
  ...([['today', 'hoje', 'I\'m busy today.'], ['tomorrow', 'amanhã', 'See you tomorrow.'], ['yesterday', 'ontem', 'I studied yesterday.'], ['week', 'semana', 'I work five days a week.'], ['month', 'mês', 'Next month I\'ll travel.'], ['year', 'ano', 'This year is important.'], ['early', 'cedo', 'I wake up early.'], ['late', 'tarde / atrasado', 'Sorry, I\'m late.'], ['always', 'sempre', 'I always drink water.'], ['never', 'nunca', 'I never give up.'], ['sometimes', 'às vezes', 'Sometimes I study at night.'], ['usually', 'geralmente', 'I usually walk to work.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Tempo e frequência', unit: 'en-fundamentos' })),
  // Adjetivos
  ...([['big', 'grande', 'It is a big city.'], ['small', 'pequeno', 'I have a small car.'], ['happy', 'feliz', 'I am happy today.'], ['sad', 'triste', 'Why are you sad?'], ['easy', 'fácil', 'This exercise is easy.'], ['difficult', 'difícil', 'The test was difficult.'], ['busy', 'ocupado', 'She is very busy.'], ['ready', 'pronto', 'Are you ready?'], ['new', 'novo', 'I have a new job.'], ['old', 'velho / antigo', 'This is an old house.'], ['beautiful', 'bonito(a)', 'What a beautiful day!'], ['important', 'importante', 'This is very important.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Adjetivos', unit: 'en-vocabulario' })),
  // Verbos
  ...([['to go', 'ir (went, gone)', 'I go to the gym.'], ['to have', 'ter (had, had)', 'I have two cats.'], ['to make', 'fazer, criar (made)', 'She made a cake.'], ['to do', 'fazer, executar (did, done)', 'I do my homework.'], ['to get', 'conseguir, receber (got)', 'I got a message.'], ['to take', 'pegar, levar (took, taken)', 'Take the bus.'], ['to know', 'saber, conhecer (knew, known)', 'I know the answer.'], ['to think', 'pensar, achar (thought)', 'I think it is right.'], ['to want', 'querer', 'I want to learn English.'], ['to need', 'precisar', 'I need help.'], ['to learn', 'aprender', 'We learn every day.'], ['to teach', 'ensinar (taught)', 'She teaches math.'], ['to understand', 'entender (understood)', 'I don\'t understand.'], ['to speak', 'falar (spoke, spoken)', 'Do you speak English?'], ['to write', 'escrever (wrote, written)', 'Write your name here.'], ['to read', 'ler (read, read)', 'I read every night.'], ['to find', 'encontrar (found)', 'I can\'t find my keys.'], ['to give up', 'desistir', 'Never give up.'], ['to look for', 'procurar', 'I\'m looking for my phone.'], ['to find out', 'descobrir', 'I found out the truth.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Verbos', unit: 'en-verbos' })),
  // Esportes e futebol
  ...([['soccer', 'futebol (EUA)', 'Do you play soccer on weekends?'], ['football', 'futebol (Reino Unido) / futebol americano (EUA)', 'Football is popular in England.'], ['team', 'time, equipe', 'Our team won today.'], ['player', 'jogador', 'He is a great player.'], ['coach', 'técnico, treinador', 'The coach is angry.'], ['referee', 'árbitro', 'The referee stopped the game.'], ['fan', 'torcedor, fã', 'The fans are happy.'], ['goalkeeper', 'goleiro', 'The goalkeeper made a great save.'], ['defender', 'zagueiro, defensor', 'He plays as a defender.'], ['midfielder', 'meio-campista', 'She is a creative midfielder.'], ['striker', 'atacante, centroavante', 'The striker scored twice.'], ['pitch', 'campo (de jogo)', 'The players are on the pitch.'], ['match', 'partida', 'The match starts at four.'], ['to score', 'marcar (gol, ponto)', 'He scored in the last minute.'], ['draw', 'empate (UK)', 'The game ended in a draw.'], ['to win', 'vencer (won)', 'We won three to one.'], ['to lose', 'perder (lost)', 'They lost two-nil.'], ['nil', 'zero (em placares, UK)', 'It finished two-nil.'], ['foul', 'falta', 'That was a foul!'], ['free kick', 'cobrança de falta', 'He scored from a free kick.'], ['penalty', 'pênalti', 'The referee gave a penalty.'], ['offside', 'impedimento', 'The goal was offside.'], ['corner', 'escanteio', 'They have a corner.'], ['throw-in', 'lateral (arremesso)', 'It\'s a throw-in for Brazil.'], ['yellow card', 'cartão amarelo', 'He got a yellow card.'], ['red card', 'cartão vermelho', 'A red card means you leave the game.'], ['half-time', 'intervalo', 'The score at half-time was one all.'], ['extra time', 'prorrogação', 'The final went to extra time.'], ['penalty shoot-out', 'disputa de pênaltis', 'They won the penalty shoot-out.'], ['league table', 'tabela de classificação', 'We are third in the league table.'], ['to support', 'torcer por, apoiar', 'Which team do you support?'], ['league', 'liga, campeonato', 'It is the best league in the world.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Esportes e futebol', unit: 'en-esportes' })),
  // Números ordinais
  ...([['first', 'primeiro (1st)', 'We finished in first place.'], ['second', 'segundo (2nd)', 'He came second.'], ['third', 'terceiro (3rd)', 'It is my third match.'], ['fifth', 'quinto (5th)', 'Today is the fifth of May.'], ['ninth', 'nono (9th)', 'She lives on the ninth floor.'], ['twelfth', 'décimo segundo (12th)', 'Our team is twelfth.'], ['twentieth', 'vigésimo (20th)', 'It is the twentieth game of the season.']] as const).map(([term, pt, example]) => ({ term, pt, example, category: 'Números ordinais', unit: 'en-fundamentos' })),
];

/** Frases para Fale a frase / Monte a frase / Ouça e escreva. */
export const EN_PHRASES: Array<{ en: string; pt: string; unit: string; level: 1 | 2 | 3 }> = [
  { en: 'Nice to meet you.', pt: 'Prazer em conhecer você.', unit: 'en-fundamentos', level: 1 },
  { en: 'My name is Rafael.', pt: 'Meu nome é Rafael.', unit: 'en-fundamentos', level: 1 },
  { en: 'I am from Brazil.', pt: 'Eu sou do Brasil.', unit: 'en-fundamentos', level: 1 },
  { en: 'How are you today?', pt: 'Como você está hoje?', unit: 'en-fundamentos', level: 1 },
  { en: 'I am thirty years old.', pt: 'Eu tenho trinta anos.', unit: 'en-fundamentos', level: 1 },
  { en: 'See you tomorrow.', pt: 'Até amanhã.', unit: 'en-fundamentos', level: 1 },
  { en: 'What time is it?', pt: 'Que horas são?', unit: 'en-fundamentos', level: 1 },
  { en: 'Thank you very much.', pt: 'Muito obrigado.', unit: 'en-fundamentos', level: 1 },
  { en: 'I study English every day.', pt: 'Eu estudo inglês todos os dias.', unit: 'en-gramatica', level: 1 },
  { en: 'She works at a bank.', pt: 'Ela trabalha em um banco.', unit: 'en-gramatica', level: 1 },
  { en: 'He does not like coffee.', pt: 'Ele não gosta de café.', unit: 'en-gramatica', level: 2 },
  { en: 'Do you live near here?', pt: 'Você mora perto daqui?', unit: 'en-gramatica', level: 2 },
  { en: 'I am studying right now.', pt: 'Estou estudando agora.', unit: 'en-gramatica', level: 1 },
  { en: 'We went to the beach last weekend.', pt: 'Fomos à praia no último fim de semana.', unit: 'en-gramatica', level: 2 },
  { en: 'I did not see the message.', pt: 'Eu não vi a mensagem.', unit: 'en-gramatica', level: 2 },
  { en: 'I will call you tonight.', pt: 'Eu te ligo hoje à noite.', unit: 'en-gramatica', level: 2 },
  { en: 'I am going to travel next year.', pt: 'Vou viajar no ano que vem.', unit: 'en-gramatica', level: 2 },
  { en: 'Can you help me, please?', pt: 'Você pode me ajudar, por favor?', unit: 'en-conversacao', level: 1 },
  { en: 'There is a bank near here.', pt: 'Há um banco perto daqui.', unit: 'en-gramatica', level: 2 },
  { en: 'Could you speak more slowly?', pt: 'Você poderia falar mais devagar?', unit: 'en-conversacao', level: 2 },
  { en: 'Sorry, I do not understand.', pt: 'Desculpe, eu não entendo.', unit: 'en-conversacao', level: 1 },
  { en: 'How do you say this in English?', pt: 'Como se diz isso em inglês?', unit: 'en-conversacao', level: 2 },
  { en: 'Where is the train station?', pt: 'Onde fica a estação de trem?', unit: 'en-conversacao', level: 1 },
  { en: 'I would like a coffee, please.', pt: 'Eu gostaria de um café, por favor.', unit: 'en-conversacao', level: 1 },
  { en: 'How much does it cost?', pt: 'Quanto custa?', unit: 'en-conversacao', level: 1 },
  { en: 'Can I pay by card?', pt: 'Posso pagar com cartão?', unit: 'en-conversacao', level: 1 },
  { en: 'Could we have the bill, please?', pt: 'Pode trazer a conta, por favor?', unit: 'en-conversacao', level: 2 },
  { en: 'My flight is delayed.', pt: 'Meu voo está atrasado.', unit: 'en-conversacao', level: 2 },
  { en: 'Turn left and go straight ahead.', pt: 'Vire à esquerda e siga em frente.', unit: 'en-conversacao', level: 2 },
  { en: 'I work as a salesperson.', pt: 'Eu trabalho como vendedor.', unit: 'en-conversacao', level: 2 },
  { en: 'In my free time I like reading.', pt: 'No meu tempo livre eu gosto de ler.', unit: 'en-conversacao', level: 2 },
  { en: 'My goal is to pass the exam.', pt: 'Meu objetivo é passar na prova.', unit: 'en-conversacao', level: 2 },
  { en: 'I am learning English to travel.', pt: 'Estou aprendendo inglês para viajar.', unit: 'en-conversacao', level: 2 },
  { en: 'I need to save more money.', pt: 'Preciso economizar mais dinheiro.', unit: 'en-vocabulario', level: 2 },
  { en: 'I wake up early every day.', pt: 'Eu acordo cedo todos os dias.', unit: 'en-vocabulario', level: 1 },
  { en: 'The meeting starts at nine.', pt: 'A reunião começa às nove.', unit: 'en-vocabulario', level: 2 },
  { en: 'I applied for a new job.', pt: 'Eu me candidatei a um novo emprego.', unit: 'en-vocabulario', level: 3 },
  { en: 'The deadline is tomorrow.', pt: 'O prazo é amanhã.', unit: 'en-vocabulario', level: 2 },
  { en: 'I made a mistake.', pt: 'Eu cometi um erro.', unit: 'en-verbos', level: 1 },
  { en: 'She got a new job.', pt: 'Ela conseguiu um emprego novo.', unit: 'en-verbos', level: 2 },
  { en: 'Let\'s take a break.', pt: 'Vamos fazer uma pausa.', unit: 'en-verbos', level: 2 },
  { en: 'I am looking for my keys.', pt: 'Estou procurando minhas chaves.', unit: 'en-verbos', level: 2 },
  { en: 'Never give up on your dreams.', pt: 'Nunca desista dos seus sonhos.', unit: 'en-verbos', level: 2 },
  { en: 'I was tired but I studied.', pt: 'Eu estava cansado, mas estudei.', unit: 'en-escrita', level: 2 },
  { en: 'I study because I want a better job.', pt: 'Eu estudo porque quero um emprego melhor.', unit: 'en-escrita', level: 3 },
  { en: 'It was raining so we stayed home.', pt: 'Estava chovendo, então ficamos em casa.', unit: 'en-escrita', level: 3 },
  { en: 'She has a beautiful voice.', pt: 'Ela tem uma voz bonita.', unit: 'en-escrita', level: 2 },
  { en: 'I always drink water in the morning.', pt: 'Eu sempre bebo água de manhã.', unit: 'en-escrita', level: 2 },
  { en: 'Could you send me the report?', pt: 'Você poderia me enviar o relatório?', unit: 'en-escrita', level: 3 },
  { en: 'Thank you for your help.', pt: 'Obrigado pela sua ajuda.', unit: 'en-escrita', level: 1 },
  { en: 'Which team do you support?', pt: 'Para qual time você torce?', unit: 'en-esportes', level: 1 },
  { en: 'Did you watch the game last night?', pt: 'Você viu o jogo ontem à noite?', unit: 'en-esportes', level: 2 },
  { en: 'Brazil won two-nil.', pt: 'O Brasil venceu por dois a zero.', unit: 'en-esportes', level: 1 },
  { en: 'The game ended in a draw.', pt: 'O jogo terminou empatado.', unit: 'en-esportes', level: 2 },
  { en: 'The referee gave a penalty.', pt: 'O árbitro marcou pênalti.', unit: 'en-esportes', level: 2 },
  { en: 'He scored in the ninetieth minute.', pt: 'Ele marcou no nonagésimo minuto.', unit: 'en-esportes', level: 3 },
  { en: 'What a goal!', pt: 'Que golaço!', unit: 'en-esportes', level: 1 },
  { en: 'He got a yellow card.', pt: 'Ele levou cartão amarelo.', unit: 'en-esportes', level: 1 },
  { en: 'We are third in the league table.', pt: 'Estamos em terceiro na tabela.', unit: 'en-esportes', level: 3 },
  { en: 'They won on penalties.', pt: 'Eles venceram nos pênaltis.', unit: 'en-esportes', level: 2 },
  { en: 'I was born in nineteen ninety-five.', pt: 'Eu nasci em mil novecentos e noventa e cinco.', unit: 'en-fundamentos', level: 2 },
  { en: 'Today is the twenty-first of June.', pt: 'Hoje é vinte e um de junho.', unit: 'en-fundamentos', level: 2 },
];

/** Complete a frase (gramática). A lacuna é marcada com ___. */
export const EN_GAPS: Array<{ sentence: string; answer: string; options: string[]; explanation: string; unit: string }> = [
  { sentence: 'She ___ a teacher.', answer: 'is', options: ['is', 'are', 'am', 'be'], explanation: 'He/she/it usa “is”.', unit: 'en-fundamentos' },
  { sentence: 'They ___ my friends.', answer: 'are', options: ['are', 'is', 'am', 'be'], explanation: 'They usa “are”.', unit: 'en-fundamentos' },
  { sentence: 'I ___ tired today.', answer: 'am', options: ['am', 'is', 'are', 'be'], explanation: 'I usa “am”.', unit: 'en-fundamentos' },
  { sentence: 'He is ___ engineer.', answer: 'an', options: ['an', 'a', 'the', '—'], explanation: '“Engineer” começa com som de vogal: an.', unit: 'en-fundamentos' },
  { sentence: 'I have ___ car.', answer: 'a', options: ['a', 'an', 'some', '—'], explanation: '“Car” começa com som de consoante: a.', unit: 'en-fundamentos' },
  { sentence: 'Wait ___ hour, please.', answer: 'an', options: ['an', 'a', 'the', 'one'], explanation: 'O h de “hour” é mudo; o som é de vogal: an hour.', unit: 'en-fundamentos' },
  { sentence: 'The meeting is ___ Monday.', answer: 'on', options: ['on', 'in', 'at', 'to'], explanation: 'Dias da semana usam “on”.', unit: 'en-gramatica' },
  { sentence: 'My birthday is ___ July.', answer: 'in', options: ['in', 'on', 'at', 'to'], explanation: 'Meses usam “in”.', unit: 'en-gramatica' },
  { sentence: 'The class starts ___ 8 p.m.', answer: 'at', options: ['at', 'in', 'on', 'to'], explanation: 'Horas usam “at”.', unit: 'en-gramatica' },
  { sentence: 'I\'m ___ home now.', answer: 'at', options: ['at', 'in', 'on', 'to'], explanation: 'Expressão fixa: at home.', unit: 'en-gramatica' },
  { sentence: 'She ___ in a bank.', answer: 'works', options: ['works', 'work', 'working', 'is work'], explanation: 'Present simple com she: verbo + s.', unit: 'en-gramatica' },
  { sentence: 'He ___ like coffee.', answer: 'doesn\'t', options: ['doesn\'t', 'don\'t', 'isn\'t', 'not'], explanation: 'Negativa com he/she/it: doesn\'t.', unit: 'en-gramatica' },
  { sentence: '___ you live near here?', answer: 'Do', options: ['Do', 'Does', 'Are', 'Is'], explanation: 'Pergunta no present simple com you: Do.', unit: 'en-gramatica' },
  { sentence: '___ she speak English?', answer: 'Does', options: ['Does', 'Do', 'Is', 'Are'], explanation: 'Pergunta com she: Does.', unit: 'en-gramatica' },
  { sentence: 'I am ___ right now.', answer: 'studying', options: ['studying', 'study', 'studied', 'studies'], explanation: 'Present continuous: am/is/are + -ing.', unit: 'en-gramatica' },
  { sentence: 'They ___ playing soccer now.', answer: 'are', options: ['are', 'is', 'do', 'were'], explanation: 'They + are + -ing.', unit: 'en-gramatica' },
  { sentence: 'Yesterday I ___ to the gym.', answer: 'went', options: ['went', 'go', 'goed', 'gone'], explanation: 'Passado de go é went (irregular).', unit: 'en-gramatica' },
  { sentence: 'Did you ___ the game?', answer: 'see', options: ['see', 'saw', 'seen', 'seeing'], explanation: 'Depois de did o verbo volta ao infinitivo.', unit: 'en-gramatica' },
  { sentence: 'She ___ call me yesterday.', answer: 'didn\'t', options: ['didn\'t', 'doesn\'t', 'don\'t', 'wasn\'t'], explanation: 'Negativa no passado: didn\'t + verbo.', unit: 'en-gramatica' },
  { sentence: 'I ___ tired last night.', answer: 'was', options: ['was', 'were', 'am', 'did'], explanation: 'Passado de to be com I: was.', unit: 'en-gramatica' },
  { sentence: 'We ___ at the party last Saturday.', answer: 'were', options: ['were', 'was', 'are', 'did'], explanation: 'Passado de to be com we: were.', unit: 'en-gramatica' },
  { sentence: 'I\'m ___ to travel in July.', answer: 'going', options: ['going', 'go', 'will', 'gone'], explanation: 'Plano: be going to + verbo.', unit: 'en-gramatica' },
  { sentence: 'Don\'t worry, I ___ help you.', answer: 'will', options: ['will', 'am', 'going', 'do'], explanation: 'Promessa/decisão na hora: will.', unit: 'en-gramatica' },
  { sentence: 'She ___ drive very well.', answer: 'can', options: ['can', 'cans', 'can to', 'is can'], explanation: 'Can não muda e não leva “to”.', unit: 'en-gramatica' },
  { sentence: 'There ___ two banks on this street.', answer: 'are', options: ['are', 'is', 'have', 'has'], explanation: 'Plural: there are.', unit: 'en-gramatica' },
  { sentence: 'There ___ a problem with my account.', answer: 'is', options: ['is', 'are', 'have', 'has'], explanation: 'Singular: there is.', unit: 'en-gramatica' },
  { sentence: 'This is ___ brother. (meu)', answer: 'my', options: ['my', 'me', 'mine', 'I'], explanation: 'Possessivo antes de substantivo: my.', unit: 'en-gramatica' },
  { sentence: '___ name is Julia. (dela)', answer: 'Her', options: ['Her', 'She', 'His', 'Hers'], explanation: 'Dela = her.', unit: 'en-gramatica' },
  { sentence: 'Is this phone ___? (seu)', answer: 'yours', options: ['yours', 'your', 'you', 'you\'re'], explanation: 'Sem substantivo depois: yours.', unit: 'en-gramatica' },
  { sentence: 'I ___ a mistake.', answer: 'made', options: ['made', 'did', 'took', 'got'], explanation: 'Expressão: make a mistake.', unit: 'en-verbos' },
  { sentence: 'Did you ___ your homework?', answer: 'do', options: ['do', 'make', 'take', 'have'], explanation: 'Expressão: do homework.', unit: 'en-verbos' },
  { sentence: 'Let\'s ___ a break.', answer: 'take', options: ['take', 'make', 'do', 'get'], explanation: 'Expressão: take a break.', unit: 'en-verbos' },
  { sentence: 'I ___ breakfast at seven.', answer: 'have', options: ['have', 'take', 'make', 'do'], explanation: 'Refeições: have breakfast/lunch/dinner.', unit: 'en-verbos' },
  { sentence: 'Please turn ___ the light.', answer: 'off', options: ['off', 'out', 'down', 'over'], explanation: 'Turn off = desligar/apagar.', unit: 'en-verbos' },
  { sentence: 'I\'m looking ___ my keys.', answer: 'for', options: ['for', 'at', 'to', 'on'], explanation: 'Look for = procurar.', unit: 'en-verbos' },
  { sentence: 'I was tired, ___ I studied.', answer: 'but', options: ['but', 'because', 'so', 'or'], explanation: 'Ideia de contraste: but.', unit: 'en-escrita' },
  { sentence: 'I study ___ I want a better job.', answer: 'because', options: ['because', 'but', 'so', 'or'], explanation: 'Causa: because.', unit: 'en-escrita' },
  { sentence: 'It was raining, ___ we stayed home.', answer: 'so', options: ['so', 'but', 'because', 'or'], explanation: 'Consequência: so.', unit: 'en-escrita' },
  { sentence: 'I ___ study at night. (sempre)', answer: 'always', options: ['always', 'never', 'sometimes', 'usually'], explanation: 'Always = sempre (antes do verbo principal).', unit: 'en-escrita' },
  { sentence: 'She has a ___ house.', answer: 'big', options: ['big', 'bigs', 'house big', 'the big'], explanation: 'O adjetivo vem antes do substantivo e não vai para o plural.', unit: 'en-escrita' },
  { sentence: 'Our team ___ the match 3-1.', answer: 'won', options: ['won', 'win', 'winned', 'wins'], explanation: 'Passado de win é won (irregular).', unit: 'en-esportes' },
  { sentence: 'They ___ two-nil yesterday.', answer: 'lost', options: ['lost', 'lose', 'losed', 'loss'], explanation: 'Passado de lose é lost. “Loss” é o substantivo (derrota).', unit: 'en-esportes' },
  { sentence: 'The referee ___ a penalty.', answer: 'gave', options: ['gave', 'did', 'made', 'took'], explanation: 'O árbitro “gives/awards” o pênalti.', unit: 'en-esportes' },
  { sentence: 'He scored in the ___ minute. (90º)', answer: 'ninetieth', options: ['ninetieth', 'ninety', 'nineteenth', 'ninetyth'], explanation: 'Minuto do jogo usa ordinal: ninetieth (y vira ie + th).', unit: 'en-esportes' },
  { sentence: 'The game ended in a ___ (empate).', answer: 'draw', options: ['draw', 'tie up', 'equal', 'drawn'], explanation: 'Empate = draw (UK) ou tie (EUA).', unit: 'en-esportes' },
  { sentence: 'Which team do you ___? (torcer)', answer: 'support', options: ['support', 'cheer', 'twist', 'supporter'], explanation: 'Torcer para um time = support a team.', unit: 'en-esportes' },
  { sentence: 'We finished in ___ place. (3º)', answer: 'third', options: ['third', 'three', 'threeth', 'thirth'], explanation: 'Ordinal de three é third.', unit: 'en-fundamentos' },
  { sentence: 'My birthday is on the ___ of May. (2)', answer: 'second', options: ['second', 'two', 'twoth', 'secondth'], explanation: 'Datas usam ordinais: the second of May.', unit: 'en-fundamentos' },
  { sentence: '2.5 is read “two ___ five”.', answer: 'point', options: ['point', 'comma', 'dot', 'and'], explanation: 'Decimais em inglês: ponto, lido “point”.', unit: 'en-fundamentos' },
];

/** Verdadeiro ou falso sobre regras e vocabulário (trap = pegadinha). */
export const EN_TRUE_FALSE: Array<{ statement: string; answer: boolean; explanation: string; trap?: boolean }> = [
  { statement: 'Em inglês, “I” (eu) é sempre escrito com letra maiúscula.', answer: true, explanation: 'Sempre: I am, I think, you and I.' },
  { statement: 'Dias da semana e meses são escritos com letra minúscula em inglês.', answer: false, explanation: 'São sempre com maiúscula: Monday, July.', trap: true },
  { statement: '“She don\'t like coffee” está correto.', answer: false, explanation: 'Com he/she/it o certo é doesn\'t: She doesn\'t like coffee.', trap: true },
  { statement: 'O passado de “go” é “went”.', answer: true, explanation: 'go – went – gone.' },
  { statement: 'O passado de “buy” é “buyed”.', answer: false, explanation: 'É irregular: buy – bought – bought.', trap: true },
  { statement: 'Usa-se “an” antes de “hour” porque o h é mudo.', answer: true, explanation: 'O que vale é o som: an hour, an honest man.' },
  { statement: 'Usa-se “an” antes de “university”.', answer: false, explanation: '“University” começa com som de “iu” (consoante): a university.', trap: true },
  { statement: '“I have 30 years” é a forma correta de dizer a idade.', answer: false, explanation: 'Idade usa to be: I am 30 (years old).', trap: true },
  { statement: '“Good night” é usado para despedidas ou antes de dormir.', answer: true, explanation: 'Ao chegar à noite, diga “Good evening”.' },
  { statement: 'Depois de “can” o verbo vem sem “to”: “I can swim”.', answer: true, explanation: 'Can + verbo no infinitivo sem to.' },
  { statement: '“Did you went to work?” está correto.', answer: false, explanation: 'Depois de did, o verbo volta ao normal: Did you go?', trap: true },
  { statement: '“There are two cars” indica que existem dois carros.', answer: true, explanation: 'There is (singular) / there are (plural) = há/existe(m).' },
  { statement: '“Its” e “it\'s” têm o mesmo significado.', answer: false, explanation: 'Its = dele/dela (coisa); it\'s = it is.', trap: true },
  { statement: 'Em inglês o adjetivo normalmente vem antes do substantivo.', answer: true, explanation: 'A red car, a big city.' },
  { statement: '“Forty” (40) é escrito com “u”: “fourty”.', answer: false, explanation: 'Four tem u, mas forty não: forty.', trap: true },
  { statement: '“Deadline” significa prazo final.', answer: true, explanation: 'The deadline is Friday = o prazo é sexta.' },
  { statement: '“Pretend” significa pretender.', answer: false, explanation: 'Falso cognato: pretend = fingir. Pretender = intend.', trap: true },
  { statement: '“Actually” significa atualmente.', answer: false, explanation: 'Falso cognato: actually = na verdade. Atualmente = currently/nowadays.', trap: true },
  { statement: '“Push” significa empurrar.', answer: true, explanation: 'Push = empurrar; pull = puxar.' },
  { statement: '“Library” significa livraria.', answer: false, explanation: 'Falso cognato: library = biblioteca. Livraria = bookstore.', trap: true },
  { statement: 'Present continuous é formado por to be + verbo com -ing.', answer: true, explanation: 'I am working, she is reading.' },
  { statement: '“Will” é usado para decisões tomadas na hora.', answer: true, explanation: 'O telefone tocou? I\'ll answer it.' },
  { statement: 'Usa-se “in” antes de horas: “in 8 o\'clock”.', answer: false, explanation: 'Horas usam “at”: at 8 o\'clock.', trap: true },
  { statement: '“Children” é o plural de “child”.', answer: true, explanation: 'Plural irregular: one child, two children.' },
  { statement: 'No inglês britânico, o placar 2-0 é lido “two-nil”.', answer: true, explanation: 'Nil = zero em placares no Reino Unido. Nos EUA: two to nothing.' },
  { statement: '“Offside” significa escanteio.', answer: false, explanation: 'Offside = impedimento. Escanteio = corner.', trap: true },
  { statement: 'Nos EUA, o futebol é chamado de “soccer”.', answer: true, explanation: 'Lá, “football” é o futebol americano.' },
  { statement: '“Penalty shoot-out” significa prorrogação.', answer: false, explanation: 'É a disputa de pênaltis. Prorrogação = extra time.', trap: true },
  { statement: 'Dois cartões amarelos na mesma partida resultam em cartão vermelho.', answer: true, explanation: 'O jogador é expulso (sent off).' },
  { statement: '“Coach” significa torcedor.', answer: false, explanation: 'Coach = técnico. Torcedor = fan ou supporter.', trap: true },
  { statement: 'No tênis, “love” significa zero.', answer: true, explanation: 'Fifteen-love = 15 a 0.' },
  { statement: 'O ano 1998 é lido “nineteen ninety-eight”.', answer: true, explanation: 'Anos são lidos em pares: 19 / 98.' },
  { statement: 'Em inglês, 3.5 é lido “three comma five”.', answer: false, explanation: 'Decimal usa ponto: three point five.', trap: true },
  { statement: 'O ordinal de “one” é “oneth”.', answer: false, explanation: '1st = first. Também irregulares: second, third, fifth, ninth, twelfth.', trap: true },
  { statement: 'Uma partida de futebol tem dois tempos de 45 minutos.', answer: true, explanation: 'Two halves of forty-five minutes, mais os acréscimos (stoppage time).' },
];

/** Como se diz em inglês? (PT → EN) com distratores comuns de brasileiros. */
export const EN_TRANSLATE: Array<{ pt: string; en: string; wrong: [string, string, string]; explanation: string }> = [
  { pt: 'Eu tenho 25 anos.', en: 'I am 25 years old.', wrong: ['I have 25 years.', 'I have 25 years old.', 'I am 25 years.'], explanation: 'Idade usa to be.' },
  { pt: 'Ela não gosta de chá.', en: 'She doesn\'t like tea.', wrong: ['She don\'t like tea.', 'She not like tea.', 'She doesn\'t likes tea.'], explanation: 'He/she/it: doesn\'t + verbo sem -s.' },
  { pt: 'Você pode me ajudar?', en: 'Can you help me?', wrong: ['Can you help I?', 'You can help me?', 'Can you to help me?'], explanation: 'Pergunta: can antes do sujeito; depois do verbo, “me”.' },
  { pt: 'Há muitas pessoas aqui.', en: 'There are many people here.', wrong: ['Have many people here.', 'There is many people here.', 'It has many people here.'], explanation: 'Existência: there are (plural).' },
  { pt: 'Eu fui ao mercado ontem.', en: 'I went to the market yesterday.', wrong: ['I go to the market yesterday.', 'I goed to the market yesterday.', 'I was go to the market yesterday.'], explanation: 'Passado de go: went.' },
  { pt: 'Estou com fome.', en: 'I\'m hungry.', wrong: ['I have hungry.', 'I\'m with hunger.', 'I have fome.'], explanation: 'Fome/sede/frio usam to be: I\'m hungry, I\'m cold.' },
  { pt: 'Na verdade, eu moro aqui.', en: 'Actually, I live here.', wrong: ['Currently, I live here.', 'Actual, I live here.', 'In true, I live here.'], explanation: 'Actually = na verdade.' },
  { pt: 'Faz dois anos que estudo inglês.', en: 'I have been studying English for two years.', wrong: ['I study English since two years.', 'Makes two years I study English.', 'I am studying English for two years ago.'], explanation: 'Ação que continua até agora: present perfect continuous + for.' },
  { pt: 'Eu concordo com você.', en: 'I agree with you.', wrong: ['I am agree with you.', 'I agree you.', 'I agreed to you now.'], explanation: 'Agree é verbo: I agree (sem am).' },
  { pt: 'Depende.', en: 'It depends.', wrong: ['Depends of.', 'It depends of.', 'Is depend.'], explanation: 'Depend on (não “of”); sozinho: It depends.' },
  { pt: 'Eu cometi um erro.', en: 'I made a mistake.', wrong: ['I did a mistake.', 'I committed a mistake.', 'I maked a mistake.'], explanation: 'Collocation: make a mistake.' },
  { pt: 'Vou fazer uma pausa.', en: 'I\'m going to take a break.', wrong: ['I\'m going to make a pause.', 'I go to do a break.', 'I will to take a break.'], explanation: 'Collocation: take a break.' },
  { pt: 'Ela é enfermeira.', en: 'She is a nurse.', wrong: ['She is nurse.', 'She is an nurse.', 'She are a nurse.'], explanation: 'Profissão leva artigo: a nurse.' },
  { pt: 'Que horas são?', en: 'What time is it?', wrong: ['What hours are?', 'What time are?', 'Which hours is it?'], explanation: 'Expressão fixa: What time is it?' },
  { pt: 'Eu gostaria de um café.', en: 'I would like a coffee.', wrong: ['I would like of a coffee.', 'I like a coffee now.', 'I would to like a coffee.'], explanation: 'Pedido educado: I would like / I\'d like.' },
  { pt: 'Onde fica o banheiro?', en: 'Where is the bathroom?', wrong: ['Where stays the bathroom?', 'Where the bathroom is?', 'Where is located bathroom?'], explanation: 'Pergunta com to be: Where is…?' },
  { pt: 'Ele trabalha aos sábados.', en: 'He works on Saturdays.', wrong: ['He work on Saturdays.', 'He works in Saturdays.', 'He works at Saturdays.'], explanation: 'He + works; dias com “on”.' },
  { pt: 'Estou procurando um emprego.', en: 'I\'m looking for a job.', wrong: ['I\'m looking a job.', 'I\'m searching a job for.', 'I\'m looking at a job.'], explanation: 'Look for = procurar.' },
  { pt: 'O jogo terminou empatado.', en: 'The game ended in a draw.', wrong: ['The game finished tied up.', 'The game ended in an equal.', 'The game was drawed.'], explanation: 'Empate = draw (UK) / tie (EUA).' },
  { pt: 'Para qual time você torce?', en: 'Which team do you support?', wrong: ['Which team do you twist for?', 'Which team are you cheering?', 'Which team you support?'], explanation: 'Torcer = support. Pergunta com do.' },
  { pt: 'Ele estava impedido.', en: 'He was offside.', wrong: ['He was impeded.', 'He was in offside.', 'He were offside.'], explanation: 'Impedimento = offside (sem “in”).' },
  { pt: 'Nós ganhamos de 3 a 1.', en: 'We won three to one.', wrong: ['We gained three to one.', 'We winned three to one.', 'We won three for one.'], explanation: 'Ganhar jogo = win (won). “Gain” é ganhar peso/vantagem.' },
];

/** Temas para a prática de escrita corrigida pela IA. */
export const EN_WRITING_PROMPTS = [
  'Introduce yourself: your name, where you live, what you do and why you are learning English.',
  'Describe your daily routine from the moment you wake up until you go to bed.',
  'Write about your last weekend: where you went and what you did.',
  'What are your plans for next year? Use “going to” and “will”.',
  'Write a short email to a coworker asking for a report and suggesting a meeting time.',
  'Describe your city: what there is to do, the weather and what you like about it.',
  'Write about a person you admire and why.',
  'Describe your dream trip: where you want to go, with whom and what you want to see.',
  'Write about your favorite team or sport: who you support, the best game you saw and the final score.',
];

/** Frases motivacionais da área de idiomas (o painel desta área mostra só estas). */
export const EN_QUOTES = [
  'Dez minutos de inglês por dia valem mais do que três horas uma vez por mês.',
  'Errar a pronúncia é parte do caminho. Quem não fala por medo de errar não aprende a falar.',
  'Cada palavra nova é uma porta: entrevistas, viagens, filmes sem legenda, oportunidades.',
  'Você não precisa de um curso caro. Precisa de constância e de prática todos os dias.',
  'Fluência não é falar sem erros; é conseguir se comunicar. Comece pelo simples.',
  'O inglês que você estuda hoje é a viagem que você faz amanhã sem depender de ninguém.',
  'Aprender um idioma é treinar o ouvido, a boca e a coragem. Hoje, treine os três.',
  'Repita em voz alta. O cérebro lembra melhor do que a boca já disse.',
  'Pequenas vitórias contam: entender uma frase de filme sem legenda já é progresso.',
  'Quem fala espanhol já provou que consegue aprender outra língua. O inglês é o próximo.',
  'Vocabulário se aprende revisando no dia certo. Confie na revisão espaçada.',
  'Não traduza tudo palavra por palavra: aprenda frases inteiras, como um nativo aprende.',
];
