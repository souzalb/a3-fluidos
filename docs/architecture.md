# Arquitetura e versionamento

## Um repositório, uma raiz

Abra a pasta `a3-fluidos` no editor. O diretório `.git` foi movido da antiga pasta `a3-web` preservando commits e remotos. A branch `main` local recebeu a migração Python por fast-forward, sem reescrever histórico. A branch remota de migração foi preservada; nenhuma alteração foi enviada ao servidor nesta reorganização.

Use branches apenas para trabalho temporário, por exemplo `feat/nova-calculadora`. Frontend e backend são pastas do mesmo projeto, não branches separadas. Após revisão, integre a alteração à `main`.

## Responsabilidades

- `frontend/src`: apresentação, formulários, unidades exibidas e chamadas HTTP; não implementa os solvers.
- `backend`: validação dos contratos HTTP e adaptação dos resultados para gráficos.
- `mecanica_fluidos`: modelos e funções de cálculo independentes da web.
- `tests`: propriedades físicas, regressão numérica e contratos da API.

## Comandos na raiz

- `npm run install:frontend`: instala o frontend usando seu lockfile.
- `npm run dev`: Vite com proxy `/api` para `127.0.0.1:8000`.
- `npm run build`: compila em `frontend/dist`.
- `npm test`: executa pytest com o Python da `.venv`.
- `./start.ps1`: prepara dependências, compila e inicia o servidor.

Para desenvolvimento da API: `.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000`.

## Deploy

O contexto Docker e o repositório começam em `a3-fluidos`. No Render, deixe Root Directory vazio e use `./Dockerfile`, a branch `main` após enviar os commits, e health check `/api/health`. O FastAPI serve `frontend/dist` e a API na mesma origem. A variável `FRONTEND_DIST` permite substituir o caminho dos arquivos estáticos.

`docs/legacy/sites-hosting.json` é somente um registro da antiga hospedagem Sites; não é usado pela aplicação Python.

## Arquivos locais

`.venv`, `frontend/node_modules`, `frontend/dist` e caches são gerados e ignorados pelo Git. `.local-artifacts` preserva as imagens, o pacote de deploy anterior, o documento de referência e um backup Git anterior à reorganização; não integra o código publicado. O ambiente virtual já existente foi preservado; em outro computador recrie-o a partir dos arquivos requirements.
