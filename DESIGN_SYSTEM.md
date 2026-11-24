# Engineering Precision — A3 Fluidos

## Auditoria e escopo

Stack: React, TypeScript, Vite, Recharts e Lucide; cálculos locais em hydraulics.ts, servidor Node apenas para arquivos estáticos. Cinco módulos: tubulações, bombas, redes, calculadoras e estudos. Cenários em localStorage e exportação JSON preservados.

Antes: três folhas de estilo sobrepostas, cores fixas, ausência de tema escuro, resultados em cartões independentes, campos pequenos e diagrama decorativo. Depois: uma folha de workspace e tokens centralizados, temas persistidos, faixa de resultados, diagrama SVG e equações KaTeX. Nenhuma equação ou algoritmo foi alterado.

## Direção visual

Superfícies sólidas, azul reservado à seleção/ação, divisórias, raios de 4–6 px e densidade moderada. O nome A3 Fluidos e os títulos únicos foram mantidos. Tema claro é o padrão; preferência explícita persiste em a3-theme. Cálculos síncronos não exibem estados fictícios de processamento ou resultados desatualizados.

## Arquivos e tokens

- frontend/src/design-system/tokens.css: primitivos (cinzas, azuis, escala de 4 px, fontes), semânticos (surface, foreground, primary, warning, danger, chart-a/b) e componentes (control-height, control-radius, panel-padding, sidebar-width).
- workspace.css: único estilo da aplicação; substitui styles.css, mobile.css e interface.css.
- components.tsx: TechnicalDiagram e catálogo de desenvolvimento.
- FormulaBlock.tsx: renderização TeX por KaTeX com saída HTML/MathML e trust=false; fórmulas autorais fixas, sem entrada TeX externa.
- Field, Metric e ErrorBox em main.tsx continuam sendo os componentes reutilizados pelos módulos.

IBM Plex Sans: interface, 12–24 px, pesos 400/500/600. IBM Plex Mono: resultados e entradas, números tabulares. Fontes via Google Fonts com fallback sans-serif/monospace. KaTeX e suas fontes são empacotados localmente. Sem dependência de fontes remotas para calcular.

## Padrões

Workspace com navegação lateral recolhível e topbar de unidades/tema. Desktop: parâmetros e resultados lado a lado; tablet: empilhamento. Mobile: controles de 44–48 px, campos em coluna única, alternância entre parâmetros e modelo/resultados em tubulações e bombas. Redes mantêm entradas e tabela em sequência; a tabela possui rolagem própria.

Resultados principais em faixa contínua; resultados intermediários em linhas. Curvas usam tokens próprios; sistema tracejado e bomba contínua. Interpolação visual linear evita insinuar precisão entre amostras. Diagrama de tubo usa as dimensões e vazão atuais, cotas e identificação dos pontos, explicitamente sem escala. Não representa CFD.

## Catálogo

Execute npm run dev e selecione Design System na lateral. A entrada só existe em desenvolvimento (import.meta.env.DEV). Inclui superfícies, tipografia, controles editáveis, estados exemplificados, tabela e diagrama. Controles de tema globais permitem comparar os exemplos. Não foram criados diálogos ou tooltips decorativos sem uso real no produto. Gráficos são demonstrados nos módulos com resultados reais.

## Acessibilidade

Link para pular navegação, rótulos associados, aria-current na navegação, nomes acessíveis nos botões de ícone, aria-pressed nos controles móveis, foco visível e aria-invalid para campos vazios/não finitos ou abaixo do mínimo configurado. Erros de domínio são anunciados pelo ErrorBox com role=alert. A validação física continua no motor existente; não se adicionaram limites científicos artificiais. Diagrama possui descrição acessível e valores numéricos; curvas têm legendas e unidades. Movimento reduzido desativa transições.

## Referências consultadas

- SimScale: https://www.simscale.com/docs/platform/ e https://www.simscale.com/docs/simulation-setup/ — separação entre configuração e resultados.
- Linear: https://linear.app/now/how-we-redesigned-the-linear-ui e https://linear.app/now/behind-the-latest-design-refresh — hierarquia e redução de ruído.
- Carbon: https://www.carbondesignsystem.com/building-blocks/core/patterns/forms e https://www.carbondesignsystem.com/building-blocks/core/components/data-table/specifications — formulários e tabelas.
- Figma: https://www.figma.com/blog/our-approach-to-designing-ui3/ e https://www.figma.com/blog/figma-pattern-library/ — contexto de trabalho e consistência.
- Ansys: https://ansys.synopsys.com/products/3d-design/ansys-discovery — contexto de simulação.
- Fathom: https://www.datacor.com/products/fathom e https://docs.aft.com/fathommetric/OverviewofAFTFathom.html — redes hidráulicas; a página de documentação fornecida identifica-se como versão antiga.
- Primer: https://primer.style/product/getting-started/foundations/ — tokens semânticos.
- Desmos: https://help.desmos.com/hc/en-us/articles/202529279-Desmos-Graphing-Calculator-User-Guide — equações e gráficos.
- IBM: https://www.ibm.com/design/language/infographics/technical-diagrams/design/ e https://www.ibm.com/plex/ — diagramas e tipografia.
- KaTeX: https://katex.org/docs/api — renderização matemática.

## Manutenção

Use var(--surface), var(--foreground) e demais tokens semânticos, nunca uma cor literal nos componentes. Novos gráficos devem usar chart-a/b e um segundo recurso (traço, marcador, legenda) para diferenciar séries. Não alterar hydraulics.ts em mudanças visuais. Execute npm run build e npm test. Verifique todas as telas e os dois temas; entradas extremas devem continuar exibindo erros reais.

## Limites

Não há certificação WCAG ou teste em dispositivo físico; a revisão é em navegador. Não há editor de redes ou simulação CFD. O catálogo documenta componentes utilizados, não uma biblioteca universal. O memorial mostra as equações e resultados existentes, sem inventar derivação algébrica completa. Não foi realizado deploy nesta tarefa.

## Validação desta implementação

- TypeScript/Vite: build aprovado.
- Regressão numérica e servidor: 34 testes aprovados.
- Inspeção visual efetiva: tubulações em desktop nos temas claro e escuro; celular 390 × 844 com alternância para resultados.
- Tentativa de matriz 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 768 × 1024 e 390 × 844 nos cinco módulos interrompida por timeout da ferramenta de navegador. Não é declarada como concluída.
- Catálogo implementado em desenvolvimento, mas sua inspeção visual ficou pendente após o timeout.
- Captura anterior: .local-artifacts/precision-before.png. As capturas posteriores foram inspecionadas na ferramenta, sem arquivo de comparação exportado.
- Acessibilidade: revisão de semântica, foco e temas; sem auditoria automatizada completa ou leitor de tela real.
