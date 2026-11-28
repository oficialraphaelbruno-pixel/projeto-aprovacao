# Conversão de cadernos Cesgranrio → JSON do importador

`parse_exam.py` lê o caderno em PDF (2 colunas) com PyMuPDF e o gabarito oficial (texto do `pdftotext -layout`) e gera o JSON de `scripts/import-exam.ts`.
Trata: colunas, cabeçalhos/rodapés, hifenização (suave e comum), sobrescritos (expoentes `^`, ordinais `ª/º`), caracteres de fonte de símbolos,
blocos “Dados:” após as alternativas, texto-base compartilhado (Português/Inglês e questões que citam “o texto”).
Questões que dependem de figura ou com alternativas em fração empilhada são marcadas `needsFigure` → importadas como **rascunho** (ocultas).

```bash
pip install pymupdf
# baixe os PDFs para data/exams/ (gitignored) e gere o texto do gabarito:
pdftotext -layout data/exams/bb23-b-gab.pdf data/exams/bb23-b-gab.txt
python3 scripts/exam-tools/parse_exam.py scripts/exam-tools/configs/bb23b.json
npm run import:exams -- data/exams/bb23b.json --dry-run
npm run import:exams -- data/exams/bb23b.json
```
As URLs de origem de cada caderno/gabarito estão em `configs/*.json` (campos `paper.sourceUrl` e `paper.answerKeyUrl`).
