# Changelog

As alterações relevantes deste projeto são registradas neste arquivo. O formato segue as convenções do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Concluído] - 2026-12-17

### Adicionado
- Alternância entre os temas claro e escuro no dashboard, com adaptação das cores dos gráficos e persistência da preferência no navegador.
- README reorganizado como documentação pública e autossuficiente do projeto.
- Descrição do problema, metodologia, resultados, decisões técnicas, tecnologias, estrutura, execução, testes e limitações.
- Orientações para execução local do dashboard e configuração do GitHub Pages.

### Alterado
- Terminologia das métricas padronizada em torno de Average Precision (AP).
- Documentação do critério de seleção do modelo, do limiar 0,30 e da interpretação operacional dos falsos positivos e falsos negativos.
- Documentação das diferenças entre a implementação do projeto e o fluxo apresentado na aula.

### Validado
- Notebook executado integralmente, sem erros de célula.
- Testes automatizados: 5/5 aprovados.
- Verificação sintática de `docs/app.js` aprovada.
- Alternância entre temas, atualização visual dos gráficos e persistência da preferência verificadas em navegador.
- Dashboard inspecionado visualmente em desktop e em viewport móvel de 390 px.
- Publicação do GitHub Pages confirmada pelo GitHub: branch `main`, diretório `/docs`, estado `built`.

### Publicado
- Repositório público: https://github.com/josearodrigues/dio-bradesco-deteccao-anomalias-bancarias
- Dashboard: https://josearodrigues.github.io/dio-bradesco-deteccao-anomalias-bancarias/
