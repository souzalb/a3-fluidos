# Modern Engineering — A3 Fluidos

## Direção e escopo

Graphite & Electric Lime: grafite nas superfícies, lima nas ações e seleções, Manrope nos títulos e Geist Mono nos dados. Resultados e representação física ficam à esquerda; parâmetros, em um inspetor à direita no desktop. Navegação compacta e recolhível; um título por página.

Preservados React, TypeScript, Vite, Recharts, Lucide, KaTeX, servidor estático Node, cenários locais, exportação JSON, cinco módulos e nove calculadoras. Nenhuma alteração em `frontend/src/lib` ou `frontend/src/calculators.ts`. Não há Python nem autenticação ou serviço de IA nos cálculos. Não foram adicionadas dependências de runtime nesta revisão.

A auditoria identificou hierarquia uniforme, parâmetros dominando a composição e diagrama pouco interativo. A inspeção também encontrou uma legenda com cor divergente da curva da bomba e avisos de Recharts quando os resultados estavam ocultos. A legenda foi corrigida e os gráficos só são montados quando o painel está visível nos layouts empilhados.

## Arquivos e componentes

| Arquivo | Responsabilidade |
| --- | --- |
| `frontend/src/design-system/tokens.css` | Primitivos, semântica, fontes, espaçamentos e tokens de componentes |
| `frontend/src/design-system/workspace.css` | App shell, layouts, estados e breakpoints |
| `frontend/src/design-system/components.tsx` | Diagrama com zoom, esquemas dos estudos e catálogo |
| `frontend/src/design-system/CommandPalette.tsx` | Busca, teclado, diálogo modal e ações reais |
| `frontend/src/design-system/FormulaBlock.tsx` | KaTeX com HTML/MathML e `trust: false` |
| `frontend/src/main.tsx` | Composição, campos, métricas, erros e gráficos existentes |

O componente de catálogo permanece em `components.tsx` como referência de desenvolvimento, sem entrada no menu da aplicação. Demonstra superfícies, tipografia, campos, botões, estados, tabela e diagrama. Inclui componentes usados pelo produto, não uma biblioteca universal.

## Tokens

| Semântica | Claro | Escuro |
| --- | --- | --- |
| Fundo | `#F7F8F5` | `#101110` |
| Superfície | `#FFFFFF` | `#191B19` |
| Superfície secundária | `#EFF1EC` | `#212421` |
| Texto | `#171A17` | `#F4F5F6` |
| Texto secundário | `#535B52` | `#B0B6AF` |
| Texto auxiliar | `#646D62` | `#9AA297` |
| Ação primária | `#D6FA63` | `#D6FA63` |
| Texto sobre ação | `#141710` | `#141710` |
| Texto de destaque | `#4B6A12` | `#D6FA63` |
| Limite de campo | `#8A9484` | `#737D71` |

Tons auxiliares e limites de campos foram ajustados em relação ao prompt para melhorar o contraste. Divisórias de painéis permanecem discretas e não são o único indicador de controles.

- Manrope: títulos de página 28 px e resultado principal até 48 px; 25/44 px no celular.
- Geist: navegação, formulários e conteúdo, 12–16 px.
- Geist Mono: parâmetros e dados técnicos, com números tabulares.
- KaTeX: equações existentes, sem inventar etapas de derivação.
- Espaçamentos: escala de 4 px, maior respiro entre regiões de trabalho.
- Geometria: controles 8 px, inspetor 12 px, painéis e diálogo 16 px.
- Movimento: feedback curto, transições estruturais de 280 ms; `prefers-reduced-motion` desativa transições/animações. Valores não são animados.
- Sombras: reservadas ao diálogo e à ferramenta flutuante do diagrama.

Fontes de interface via Google Fonts, com fallback local. KaTeX e suas fontes são empacotados. Falha de rede nas fontes não impede cálculos. O tema inicial é escuro e a escolha persiste em `a3-modern-theme`. O cenário salvo anteriormente permanece no armazenamento existente.

## Experiência

**Desktop:** resultados à esquerda, inspetor à direita, valor principal em destaque e grandezas secundárias em linhas. Sem cartão independente para cada resultado.

**Tablet, até 1000 px:** alternância entre parâmetros e modelo/resultados em tubulações e bombas; navegação lateral recolhível e campos em duas colunas quando há espaço.

**Celular, até 640 px:** menu em sobreposição, campos em coluna única, inputs de 48 px com fonte de 16 px e ações principais de pelo menos 44 px. Tabelas e diagramas ampliados têm rolagem própria. Redes, calculadoras e estudos reorganizam suas colunas.

**Command palette:** Ctrl/Cmd+K, busca textual, setas, Enter e Escape. Executa navegação, salvar cenário, exportar resultados e trocar tema. Exportação indisponível fora dos módulos compatíveis ou sem resultado válido. Usa `dialog.showModal()` para foco modal e fechamento nativo.

**Diagrama:** SVG esquemático com vazão, comprimento, diâmetro, cotas e perda atuais. Zoom de 100% a 200%, retorno a 100% e rolagem por teclado. Identificado como sem escala; não representa CFD. Estudos usam esquemas próprios de tubo, bomba/reservatórios e ramais.

**Gráficos:** dados reais do motor, unidades e eixos legíveis, grid discreto e tooltip. Bomba contínua lima e sistema tracejado azul, com legendas correspondentes. Interpolação linear e ponto de operação real. Cor não é o único recurso que diferencia as curvas.

**Selects:** fluido e material mostram a referência correspondente às propriedades atuais, inclusive ao carregar um cenário. Alterações manuais fora das referências exibem “Personalizado”. A associação de bombas também recebe destaque de seleção. Campos selecionados usam borda/texto de destaque e fundo sutil; listas usam espaçamento maior, foco e marca de confirmação. O controle continua nativo: a personalização da lista usa `appearance: base-select` e `::picker(select)` nos navegadores compatíveis, com fallback para a lista do sistema nos demais ([referência MDN](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select)). Verificados troca água/óleo, propriedades personalizadas, PVC, teclado e tema claro em 390 × 844, além da lista no tema escuro em desktop.

## Acessibilidade e contraste

Rótulos associados, `aria-invalid`, anúncio de erros, link para pular navegação, nomes de botões e foco visível. Diagrama com descrição textual dos valores, seletor de área com `aria-pressed` e tabelas com semântica nativa.

Executado cálculo de luminância dos tokens. Texto principal, secundário, auxiliar e de destaque passam 4,5:1 sobre as superfícies previstas. Texto auxiliar claro sobre hover: 4,54:1; escuro: 5,32:1. Texto do botão lima: 15,27:1. Bordas dos campos sobre a superfície interna: 3,16:1 claro e 4,04:1 escuro. Estados desabilitados não entram nesses mínimos. Isso não substitui auditoria WCAG integral.

## Referências consultadas

- [Linear — A design reset](https://linear.app/now/a-design-reset) e [refresh da interface](https://linear.app/now/behind-the-latest-design-refresh): hierarquia, navegação e contenção visual.
- [Geist](https://vercel.com/geist/introduction), [tipografia](https://vercel.com/geist/typography), [cores](https://vercel.com/geist/colors) e [fontes](https://vercel.com/font): tokens, contraste e linguagem técnica.
- [Spline](https://spline.design/), [Spline v2](https://spline.design/blog/spline-v2) e [interface](https://docs.spline.design/basics/understanding-splines-ui): workspace, inspetor e controles da visualização.
- [Raycast](https://www.raycast.com/) e [temas](https://manual.raycast.com/themes): produtividade, comandos e consistência entre temas.
- [Figma](https://www.figma.com/): organização de ferramentas e contexto.
- [Observable Plot](https://observablehq.github.io/plot/): legibilidade quantitativa, escalas e unidades. Recharts foi preservado.
- [Mobbin](https://mobbin.com/) e [Layers](https://layers.to/): repertório público limitado; sem acesso a coleções privadas/autenticadas.
- [Refero](https://refero.design/): conteúdo indisponível em formato legível na ferramenta; não usado como evidência de padrões específicos.

As referências orientaram princípios, sem copiar layouts ou adicionar funcionalidades fictícias.

## Validação — 25/11/2026

- Typecheck: `tsc -b`, executado por `npm run build`, aprovado.
- Build Vite: aprovado; permanece aviso de chunk principal acima de 500 kB (inclui KaTeX), sem impedir deploy.
- Testes: `npm test`, **34 aprovados, zero falhas**. Incluem 17 cenários de referência, nove calculadoras, relações físicas, curvas, entradas inválidas e servidor/health check.
- Regressão: Poiseuille/Darcy, resíduo de Colebrook, interseção bomba/sistema, conservação de massa e igualdade de perdas nos ramais preservados. Motor matemático sem alterações.
- Lint: não executado; não há ESLint ou script de lint configurado. Prettier aplicado aos arquivos de interface modificados; não equivale a lint.
- Revisão visual de tubulações no Chrome: **1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 768 × 1024 e 390 × 844**.
- Cinco módulos e catálogo inspecionados em desktop. Celular: parâmetros/resultados nos temas claro e escuro. Tablet: alternância entre parâmetros e resultados conferida.
- Busca: Ctrl+K, filtro e navegação para bombas executados. Tema e zoom 125%/retorno a 100% conferidos.
- Refinamentos após renderização: contraste dos eixos/campos, legenda, gráficos ocultos, proporção do diagrama e esquemas dos estudos.

Capturas locais, ignoradas pelo Git:

- `.local-artifacts/precision-before.png`: registro histórico anterior à revisão Engineering Precision; não é o estado imediatamente anterior desta rodada.
- `.local-artifacts/modern-desktop-dark.png`: desktop 1920 × 1080 exportado em densidade 2×.
- `.local-artifacts/modern-mobile-light.png`: celular 390 × 844 exportado em densidade 2×, antes do ajuste final para encaixar todo o diagrama em 100%.

O navegador integrado apresentou timeout; a revisão foi concluída no Chrome pela interface nativa. As seis resoluções cobrem tubulações, não uma matriz completa de todas as telas em todos os temas. Sem teste em aparelho físico ou leitor de tela real, nem auditoria automatizada integral de acessibilidade. Não houve deploy ou push nesta tarefa.

## Manutenção

Use tokens semânticos em componentes e gráficos. Preserve a distinção entre diagrama ilustrativo e resultado físico. Não altere o motor para resolver problemas de apresentação. Antes de publicar, execute `npm run build` e `npm test`; confira temas e navegação por teclado. Deploy compatível com o servidor Node no Render.
