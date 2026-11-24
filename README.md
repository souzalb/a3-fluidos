# A3 Fluidos

Sistema web em React + TypeScript para análise de escoamentos internos, tubulações, redes simples e bombas. A biblioteca matemática é independente da interface e pode ser importada por outros programas TypeScript. Os cálculos rodam no navegador, sem API.

## Executar

Requer Node.js 22.18+ (validado com Node 24). Execute na raiz a3-fluidos:

- npm run install:frontend: instala as dependências.
- npm run dev: inicia o desenvolvimento com Vite.
- npm run build: compila frontend/dist.
- npm start: serve o build na porta 8000.
- npm test: executa os testes após o build.

No PowerShell, ./start.ps1 instala dependências ausentes, compila e inicia em http://127.0.0.1:8000. Ctrl+C encerra; -Port 8001 altera a porta.

### Deploy no Render

O Dockerfile usa somente Node.js. Mantenha o serviço Docker, contexto na raiz e health check /api/health, que agora retorna engine typescript. A variável PORT continua sendo respeitada. Publique o novo commit pelo repositório conectado ao Render. Os endpoints de cálculo e /docs foram removidos; os cálculos são locais.

Alternativamente, publique como Static Site com build npm run install:frontend && npm run build e pasta frontend/dist. Manter o Docker evita trocar a URL existente.

## Uso

1. **Tubulações:** informe propriedades do fluido, dimensões, rugosidade, soma dos coeficientes K e vazão. Os resultados se atualizam automaticamente, incluindo Reynolds, regime, fator de Darcy, perdas, pressão equivalente e cisalhamento. Em regime laminar, aparece o perfil de velocidade.
2. **Bombas:** informe a curva `H(Q) = a − b Q²`, desnível e rendimento. A interface exibe a interseção com a curva do sistema, potência hidráulica e potência no eixo. Pode associar bombas idênticas em série ou paralelo.
3. **Redes:** selecione série ou paralelo e configure de dois a oito trechos. Em paralelo, o algoritmo determina a perda comum e a divisão de vazão. Em série, soma as perdas para a mesma vazão.
4. **Calculadoras:** explore os fundamentos, Poiseuille, placas, atrito, energia, Venturi, potência, afinidade e Euler, com unidades e limites de validade.
5. **Estudos de caso:** carregue um dos três cenários do documento, com os parâmetros faltantes explicitamente completados por hipóteses didáticas.

**Salvar cenário** grava um único conjunto de parâmetros no `localStorage` deste navegador e origem. Recarregar recupera os dados salvos. **Restaurar** modifica os valores atuais; use Salvar em seguida para substituir o cenário persistido. **Exportar resultados** baixa JSON com entradas e resultados em SI. Não há conta, servidor de dados ou sincronização entre dispositivos.

Os campos exibem mm, L/s e porcentagem quando indicado; a biblioteca usa m, m³/s e rendimento entre 0 e 1. A curva de bomba usa `b` em s²/m⁵, com Q em m³/s, embora o gráfico exiba m³/h.

## Estrutura

- `frontend/src/lib/hydraulics.ts`: funções puras, tipos, validações e solvers.
- `tests/hydraulics.test.mjs`: testes analíticos, resíduos e conservação.
- `frontend/src/calculators.ts`: definição dos formulários complementares.
- `frontend/src/main.tsx`: simuladores, gráficos e interface.
- `frontend/src/design-system/`: tokens, temas, workspace, diagramas e equações.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): decisões, catálogo e limites de validação.

### Verificação responsiva

Para o redesign atual, consulte a seção de validação em DESIGN_SYSTEM.md.

Na versão anterior ao redesign Engineering Precision, as cinco telas foram verificadas no navegador em larguras de 320, 390, 430 e 768 px, sem transbordamento horizontal da página. Em celular, os campos usam fonte de 16 px e altura de 48 px; ações principais têm área de toque de pelo menos 44 px. A tabela de redes tem rolagem horizontal própria. O menu pode ser fechado pelo botão, ao selecionar uma tela, tocando fora ou pressionando Escape. Essa validação usa viewport de navegador; não substitui testes em aparelhos físicos iOS/Android.

Exemplo de uso independente:

```ts
import { pipeResult, operatingPoint, water } from './frontend/src/lib/hydraulics';

const pipe = { diameter: 0.05, length: 80, roughness: 0.000045, k: 3.5 };
console.log(pipeResult(0.002, pipe, water));
console.log(operatingPoint({ a: 40, b: 200000 }, pipe, 15, 0.75, water));
```

## Cobertura do documento

O texto anuncia 22 funcionalidades, mas as tabelas nas imagens enumeram 26. Todas as 26 têm implementação; a associação de bombas é restrita a bombas idênticas.

| Nº | Funcionalidade | Função principal / acesso |
|---|---|---|
| 1–3 | Área, velocidade, Reynolds | `area`, `velocity`, `reynolds`; tubulações e calculadoras |
| 4–5 | Poiseuille e perfil laminar | `poiseuille`, `laminarProfile`; calculadoras e gráfico laminar |
| 6 | Cisalhamento | `wallShear`; tubulações e calculadoras |
| 7 | Placas paralelas | `parallelPlates`; calculadoras |
| 8–9 | Atrito laminar e Colebrook | `laminarFriction`, `colebrook`; tubulações e calculadoras |
| 10–13 | Perdas distribuídas/localizadas/total e pressão | `distributedLoss`, `localLoss`, `totalLoss`, `pressureDrop`; tubulações |
| 14 | Equação de energia com bomba | `requiredHead`; calculadoras |
| 15–16 | Tubulações em série e paralelo | `series`, `parallel`; redes |
| 17 | Venturi | `venturi`; calculadoras |
| 18–20 | Curva da bomba, sistema e operação | `pumpHead`, `systemHead`, `operatingPoint`; bombas |
| 21–23 | Potências e rendimento | `hydraulicPower`, `shaftPower`, `efficiency`; bombas e calculadoras |
| 24 | Afinidade | `affinity`; calculadoras |
| 25 | Bombas associadas | `combinedPump`; bombas idênticas em série/paralelo |
| 26 | Euler | `eulerHead`; calculadoras |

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

Restauração validada com build e 34 testes Node: 17 cenários de referência, nove calculadoras, relações físicas, gráficos e servidor estático. Execute npm run build antes de npm test.

Fonte principal dos requisitos e das equações: documento fornecido **Sugestão Estrutura A3 Fluidos**. Referência complementar consultada: [EPA — EPANET 2.2, modelo de redes](https://usepa.github.io/EPANET2.2/3_network_model.html) e [algoritmos de análise](https://usepa.github.io/EPANET2.2/12_analysis_algorithms.html). Os limites da transição seguem o documento, não os limites de 2.000/4.000 do EPANET.

## Limites da entrega

Esta entrega é o sistema, a biblioteca, testes e este manual. Relatório acadêmico formatado, apresentação e banner citados no documento não são artefatos gerados nesta implementação. Não estão incluídos NPSH/cavitação (apenas citado na sugestão de organização), transientes, curvas reais de fabricantes ou seleção comercial de bombas. Fontes web têm fallback local; os cálculos não dependem de serviços externos.
