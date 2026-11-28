# Importar apostilas (PDF)

## Opção A — Importador local (recomendado: lotes, OCR, sem limites do Worker)
No seu computador, na pasta do projeto (com `.env` contendo `DATABASE_URL` do branch production):
```bash
npm install
npm run import:pdfs -- "C:\Users\<voce>\Desktop\Concurso BB\Apostilas"
npm run embed -- --dry-run     # mostra quantidade de tokens e custo estimado
npm run embed                  # gera embeddings (respeita o orçamento mensal do app)
```
- Varre subpastas (ex.: `UPADOS`), calcula SHA-256, ignora duplicados, classifica a disciplina pelo nome do arquivo,
  extrai texto por página, grava páginas e trechos, registra tarefas e checkpoints. Reexecutar retoma de onde parou.
- PDFs escaneados: instale Tesseract (com idioma `por`) e Poppler (`pdftoppm`) e use `--ocr`.
- `--force` reimporta um arquivo (apaga a versão anterior).
- Os PDFs não são enviados ao GitHub, à OpenAI nem ao banco — apenas o texto extraído e segmentado.

## Opção B — Upload pela interface
Admin → Materiais e processamento → selecionar PDFs. O texto é extraído no navegador (pdf.js) e enviado em lotes de 20 páginas.
Depois, “Gerar embeddings” processa 64 trechos por chamada (retomável).
