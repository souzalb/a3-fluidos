# A3 Fluidos

Sistema de análise de escoamentos internos, tubulações, redes simples e bombas. Todos os cálculos são executados em Python por uma API FastAPI. A interface React + TypeScript mantém o visual e a responsividade existentes. Não exige login ou chave da OpenAI.

## Executar

Requer Python 3.12+ e Node.js 22.12+ (validado com Node 24). No PowerShell, dentro desta pasta:

```powershell
.\start.ps1
```

Abra http://127.0.0.1:8000. Encerre com Ctrl+C. O script prepara `.venv`, instala as dependências Python fixadas, compila o React e inicia o FastAPI. Se o Python não estiver no PATH, informe `-Python "C:\caminho\python.exe"`. A `.venv` desta máquina foi criada com o Python fornecido pelo Codex; em outra máquina crie um ambiente novo.

Inicialização manual:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.lock
npm run install:frontend
npm run build
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Para desenvolvimento, mantenha o FastAPI em execução e rode `npm run dev` em outro terminal. O Vite encaminha `/api` para a porta 8000. `npm run preview` sozinho não executa a API.

### API e publicação

O FastAPI serve tanto a API quanto o build em `frontend/dist`, na mesma origem. A documentação interativa fica em `/docs`. Endpoints: `GET /api/health`, `POST /api/pipes`, `/api/pumps`, `/api/networks` e `/api/calculators`. Entradas inválidas retornam HTTP 422; o frontend mostra a mensagem, permite tentar novamente e bloqueia exportação de resultados desatualizados.

O site público anterior permanece na versão TypeScript. A hospedagem Sites utilizada não executa processos Python; publicar esta migração requer um servidor com Python ou suporte a contêineres. O Dockerfile inclui a compilação React e o serviço Python:

```sh
docker build -t a3-fluidos .
docker run --rm -p 8000:8000 a3-fluidos
```

O contêiner aceita `PORT` (padrão 8000) e `HOST` (padrão 0.0.0.0). O Dockerfile foi preparado, mas o build da imagem não foi executado porque o serviço Docker local está desligado.

## Uso

1. **Tubulações:** informe propriedades do fluido, dimensões, rugosidade, soma dos coeficientes K e vazão. Os resultados se atualizam automaticamente, incluindo Reynolds, regime, fator de Darcy, perdas, pressão equivalente e cisalhamento. Em regime laminar, aparece o perfil de velocidade.
2. **Bombas:** informe a curva `H(Q) = a − b Q²`, desnível e rendimento. A interface exibe a interseção com a curva do sistema, potência hidráulica e potência no eixo. Pode associar bombas idênticas em série ou paralelo.
3. **Redes:** selecione série ou paralelo e configure de dois a oito trechos. Em paralelo, o algoritmo determina a perda comum e a divisão de vazão. Em série, soma as perdas para a mesma vazão.
4. **Calculadoras:** explore os fundamentos, Poiseuille, placas, atrito, energia, Venturi, potência, afinidade e Euler, com unidades e limites de validade.
5. **Estudos de caso:** carregue um dos três cenários do documento, com os parâmetros faltantes explicitamente completados por hipóteses didáticas.

**Salvar cenário** grava um único conjunto de parâmetros no `localStorage` deste navegador e origem. Recarregar recupera os dados salvos. **Restaurar** modifica os valores atuais; use Salvar em seguida para substituir o cenário persistido. **Exportar resultados** baixa JSON com entradas e resultados em SI. Não há conta, banco de dados ou sincronização entre dispositivos. Os parâmetros de cálculo são enviados à API Python; os cenários salvos permanecem no navegador.

Os campos exibem mm, L/s e porcentagem quando indicado; a biblioteca usa m, m³/s e rendimento entre 0 e 1. A curva de bomba usa `b` em s²/m⁵, com Q em m³/s, embora o gráfico exiba m³/h.

## Estrutura

Existe um único repositório Git na raiz `a3-fluidos`. O conteúdo da pasta antiga `a3-web` foi transferido para a raiz; todos os comandos deste manual são executados na raiz.

```text
a3-fluidos/
├── frontend/           # React, TypeScript, Vite e dependências npm
│   ├── src/            # Componentes, estilos e cliente HTTP
│   └── dist/           # Build gerado, ignorado pelo Git
├── backend/            # FastAPI, contratos de entrada e endpoints
├── mecanica_fluidos/   # Biblioteca de cálculo Python sem dependências web
├── tests/              # Testes da biblioteca, API e referência TypeScript
├── scripts/            # Comandos auxiliares
├── docs/               # Arquitetura e registro da hospedagem anterior
├── Dockerfile          # Build React + serviço Python
├── requirements.lock   # Dependências Python fixadas
├── package.json        # Atalhos npm executados na raiz
└── start.ps1           # Inicialização local no Windows
```

A interface depende apenas do contrato HTTP da API. A API importa a biblioteca de cálculo; a biblioteca não importa FastAPI ou React. Detalhes de versionamento e deploy em [docs/architecture.md](docs/architecture.md).

### Verificação responsiva

As cinco telas foram verificadas no navegador em larguras de 320, 390, 430 e 768 px, sem transbordamento horizontal da página. Em celular, os campos usam fonte de 16 px e altura de 48 px; ações principais têm área de toque de pelo menos 44 px. A tabela de redes tem rolagem horizontal própria. O menu pode ser fechado pelo botão, ao selecionar uma tela, tocando fora ou pressionando Escape. Essa validação usa viewport de navegador; não substitui testes em aparelhos físicos iOS/Android.

Exemplo de uso independente:

```python
from mecanica_fluidos import Pipe, Pump, WATER, pipe_result, operating_point

pipe = Pipe(diameter=0.05, length=80, roughness=0.000045, k=3.5)
print(pipe_result(0.002, pipe, WATER))
print(operating_point(Pump(a=40, b=200000), pipe, 15, 0.75, WATER))
```

A biblioteca pode ser importada a partir da raiz do projeto sem instalar FastAPI; usa apenas a biblioteca padrão do Python.

## Cobertura do documento

O texto anuncia 22 funcionalidades, mas as tabelas nas imagens enumeram 26. Todas as 26 têm implementação; a associação de bombas é restrita a bombas idênticas.

| Nº | Funcionalidade | Função principal / acesso |
|---|---|---|
| 1–3 | Área, velocidade, Reynolds | `area`, `velocity`, `reynolds`; tubulações e calculadoras |
| 4–5 | Poiseuille e perfil laminar | `poiseuille`, `laminar_profile`; calculadoras e gráfico laminar |
| 6 | Cisalhamento | `wall_shear`; tubulações e calculadoras |
| 7 | Placas paralelas | `parallel_plates`; calculadoras |
| 8–9 | Atrito laminar e Colebrook | `laminar_friction`, `colebrook`; tubulações e calculadoras |
| 10–13 | Perdas distribuídas/localizadas/total e pressão | `distributed_loss`, `local_loss`, `total_loss`, `pressure_drop`; tubulações |
| 14 | Equação de energia com bomba | `required_head`; calculadoras |
| 15–16 | Tubulações em série e paralelo | `series`, `parallel`; redes |
| 17 | Venturi | `venturi`; calculadoras |
| 18–20 | Curva da bomba, sistema e operação | `pump_head`, `system_head`, `operating_point`; bombas |
| 21–23 | Potências e rendimento | `hydraulic_power`, `shaft_power`, `efficiency`; bombas e calculadoras |
| 24 | Afinidade | `affinity`; calculadoras |
| 25 | Bombas associadas | `combined_pump`; bombas idênticas em série/paralelo |
| 26 | Euler | `euler_head`; calculadoras |

## Modelo e métodos

- Fluido newtoniano incompressível em regime permanente, com propriedades constantes; g = 9,80665 m/s².
- Fator de atrito **de Darcy**, não de Fanning. Laminar para Re < 2.300; transição entre 2.300 e 4.000; turbulento para Re ≥ 4.000, conforme as convenções do documento.
- Colebrook é resolvida por bisseção em x = 1/√f. A biblioteca aceita rugosidade relativa entre 0 e 0,05.
- Na transição, os simuladores interpolam linearmente o fator entre 64/2.300 e Colebrook em 4.000. É uma aproximação didática sinalizada, não uma lei física universal. A calculadora de atrito puro rejeita a transição. O algoritmo não reproduz a interpolação cúbica do EPANET.
- Vazão zero resulta em velocidade e perdas nulas; o fator retornado é zero por convenção numérica, não um limite físico para f.
- Bisseção com até 100 iterações, tolerância absoluta do resíduo 1e-12 ou largura do intervalo 1e-14; falhas são informadas. Solvers de redes usam bisseções aninhadas.
- Poiseuille e perfil parabólico exigem regime laminar desenvolvido em tubos circulares. O usuário precisa garantir desenvolvimento do escoamento.
- Placas: b/h ≥ 10 e limite conservador ReDh < 1.000 com Dh ≈ 2h; despreza bordas e efeitos de entrada.
- Venturi horizontal; Cd entre 0 e 1; diâmetro da garganta menor que o de entrada.
- Sistema de bombeamento entre reservatórios à mesma pressão, velocidades superficiais desprezíveis, altura estática não negativa, curva quadrática decrescente e rendimento fixo. A calculadora de energia permite diferenças de pressão, velocidades e coeficientes cinéticos explícitos.
- Redes simples de trechos em série ou ramais entre dois nós comuns. Perdas localizadas usam a velocidade média do respectivo trecho. Não há redes malhadas ou vazões reversas.
- Afinidade presume mesmo rotor, semelhança e rendimento aproximadamente constante. Euler fornece altura ideal.

## Estudos de caso

Os parâmetros não especificados no documento são hipóteses de demonstração, não resultados experimentais:

1. Água: ρ = 998,2 kg/m³, μ = 0,001002 Pa·s; L = 80 m, D = 50 mm, Q = 2 L/s; ε = 0,045 mm, ΣK = 3,5. Resultado aproximado: Re = 50.736; f = 0,023694; hf = 2,005 m; hlocal = 0,185 m; htotal = 2,191 m; Δp = 21,444 kPa.
2. Mesma água e tubo, L = 100 m, desnível = 15 m; curva a = 40 m e b = 200.000 s²/m⁵, η = 75%. O programa calcula a interseção a partir desses parâmetros; não usa o ponto ilustrativo de 27,5 m³/h do documento como resultado fixo.
3. Vazão total 2 L/s; ramal 1 com D = 50 mm e L = 60 m; ramal 2 com D = 40 mm e L = 90 m; ε = 0,045 mm e K = 3,5 em ambos. Confira a soma das vazões e a igualdade das perdas na tabela.

## Validação e referências

Testes cobrem a equivalência entre Poiseuille e Darcy no laminar, resíduo de Colebrook, conservação em redes, interseção bomba/sistema, afinidade, domínio e entradas inválidas.

Verificação da migração: 58 testes aprovados, incluindo 17 cenários de referência da implementação TypeScript, relações analíticas, conservação, contratos da API e entradas inválidas. O build React/TypeScript passou. A auditoria npm completa não apontou vulnerabilidades no momento da migração.

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.lock -r requirements-dev.txt
npm run build
npm test
```

Os testes da interface servida pela API requerem o build em `frontend/dist`. A suíte usa pytest; `npm test` seleciona automaticamente o Python da `.venv` quando disponível.

Fonte principal dos requisitos e das equações: documento fornecido **Sugestão Estrutura A3 Fluidos**. Referência complementar consultada: [EPA — EPANET 2.2, modelo de redes](https://usepa.github.io/EPANET2.2/3_network_model.html) e [algoritmos de análise](https://usepa.github.io/EPANET2.2/12_analysis_algorithms.html). Os limites da transição seguem o documento, não os limites de 2.000/4.000 do EPANET.

## Limites da entrega

Esta entrega é o sistema, a biblioteca, testes e este manual. Relatório acadêmico formatado, apresentação e banner citados no documento não são artefatos gerados nesta implementação. Não estão incluídos NPSH/cavitação (apenas citado na sugestão de organização), transientes, curvas reais de fabricantes ou seleção comercial de bombas. Fontes web têm fallback local; os cálculos dependem do backend Python em execução, sem serviço externo de IA.
