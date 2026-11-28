# Importar provas oficiais

1. Baixe o caderno e o **gabarito definitivo** no site oficial da banca (Cesgranrio) — inclua retificações e anulações.
2. Transcreva para JSON no formato de `data/exams/EXEMPLO-FORMATO.json` (pode pedir ao Claude Code para converter o PDF localmente,
   conferindo o resultado). Campos: concurso (`exam` = slug da tabela exams), cargo, versão do caderno, URLs do caderno e do gabarito,
   questões com disciplina, tópico (opcional), texto-base compartilhado, alternativas, gabarito, `annulled`, `changedFrom`.
3. Valide sem gravar: `npm run import:exams -- data/exams/bb-2023-agente-comercial.json --dry-run`
4. Importe: `npm run import:exams -- data/exams/bb-2023-agente-comercial.json` (adicione `--validated` após a conferência manual).
5. As questões entram com `origin = 'official'`, ficam disponíveis no Banco de Questões, em Provas Anteriores (simulado oficial com o tempo da prova)
   e alimentam o Raio-X da banca e o ranking de incidência.

Regras: não inventar questões; preservar ano, cargo, caderno e gabarito definitivo; respeitar as condições de reprodução da banca
(uso pessoal de estudo; o JSON com questões fica fora do Git por padrão — `data/exams/*.json` está no .gitignore).
