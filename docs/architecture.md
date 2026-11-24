# Arquitetura

Um repositório na raiz a3-fluidos. Interface e cálculos em TypeScript.

- frontend/src/lib/hydraulics.ts: biblioteca matemática independente de React, em SI.
- frontend/src/lib/calculations.ts: resultados e séries dos gráficos.
- frontend/src/lib/useCalculation.ts: cálculos locais e tratamento de erros na interface.
- frontend/src/calculators.ts: formulários e execução das nove calculadoras.
- frontend/src/main.tsx: interface, cenários e exportação JSON.
- server/static.mjs: servidor Node sem dependências para o build e health check.
- tests: testes Node e valores de referência originais.

Fluxo: formulário → função TypeScript → resultado → gráfico. Não há requisições HTTP para calcular. localStorage mantém os cenários no navegador.

## Execução

npm run install:frontend instala as dependências; npm run dev inicia Vite; npm run build compila; npm test verifica; npm start serve o build. ./start.ps1 faz instalação inicial, build e execução local.

## Deploy

Dockerfile com Node 24. PORT é fornecida pela hospedagem. /api/health permanece compatível com o Render e retorna engine typescript. O servidor apenas entrega arquivos, sem cálculos. Como alternativa, frontend/dist pode ser publicado como site estático.

## Versionamento

Versione código, lockfiles e testes. node_modules, dist e .local-artifacts são locais e não participam do Git. Os backups históricos não integram o build.
