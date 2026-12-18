# Detecção de Anomalias e Fraudes em Transações Bancárias

Projeto educacional desenvolvido como desafio da **DIO**, no contexto do bootcamp **Bradesco - Agentes de IA do Zero à Prática**. O objetivo é explorar técnicas de Machine Learning para identificar transações potencialmente fraudulentas em uma base real de cartões de crédito, considerando o forte desbalanceamento entre operações legítimas e fraudes.

A solução reúne um notebook reproduzível, código Python modular, testes automatizados, explicabilidade com SHAP e um dashboard interativo preparado para publicação no GitHub Pages.

## Arquitetura da solução

O diagrama abaixo apresenta o fluxo de preparação dos dados, treinamento e seleção dos modelos, avaliação, explicabilidade e disponibilização dos resultados no dashboard.

![Arquitetura da solução de detecção de fraudes](docs/architecture.png)

> Este é um projeto de estudo e demonstração. Os resultados não representam um sistema bancário em produção nem devem ser utilizados isoladamente para autorizar, bloquear ou classificar transações reais.

## Visão geral

O conjunto de dados contém **284.807 transações**, das quais 492 são fraudes (aproximadamente **0,17%**). Nesse cenário, a acurácia isolada pode ser enganosa: classificar todas as transações como legítimas produziria uma acurácia próxima de 99,83%, mas não identificaria nenhuma fraude.

Por isso, a avaliação considera principalmente métricas da classe fraudulenta:

- **Recall:** proporção das fraudes reais identificadas pelo modelo.
- **Precisão:** proporção dos alertas de fraude que realmente correspondem a fraudes.
- **F1-Score:** média harmônica entre precisão e recall.
- **Average Precision (AP):** resume o desempenho ao longo da curva Precision-Recall, considerando diferentes limiares.
- **ROC-AUC:** mede a capacidade de discriminação entre as classes ao longo de diferentes limiares.

## Resultados

Foram comparadas três famílias de modelos com três estratégias de tratamento do desbalanceamento: dados originais, undersampling e SMOTE.

| Modelo + balanceamento | AP na validação cruzada (treino) | AP no teste | Recall (0,30) | Precisão (0,30) |
| :--- | :---: | :---: | :---: | :---: |
| **XGBoost + Original** | **0,8428** | 0,8258 | 80,61% | **88,76%** |
| Random Forest + Original | 0,8409 | 0,8734 | 87,76% | 86,00% |
| Random Forest + SMOTE | 0,8331 | **0,8735** | 89,80% | 71,54% |
| XGBoost + SMOTE | 0,8203 | 0,8386 | 88,78% | 12,20% |
| Regressão Logística + Original | 0,7563 | 0,7386 | 69,39% | 75,56% |
| Regressão Logística + SMOTE | 0,7526 | 0,7215 | 91,84% | 2,68% |
| XGBoost + Undersampling | 0,7515 | 0,6455 | 91,84% | 2,51% |
| Random Forest + Undersampling | 0,7454 | 0,6953 | 94,90% | 1,46% |
| Regressão Logística + Undersampling | 0,5293 | 0,6067 | 92,86% | 2,26% |

**Critério de seleção:** XGBoost + Original foi selecionado pela maior AP média na validação cruzada estratificada de três folds, realizada somente no conjunto de treino. As métricas das demais combinações no conjunto de teste são apresentadas para comparação exploratória; não foram usadas para escolher o campeão.

**Limiar de decisão:** 0,30 foi adotado como referência prática apresentada na aula, em comparação ao limiar padrão de 0,50. Não é um limiar comprovadamente ótimo. Para o modelo selecionado, nesse limiar, o teste apresentou Recall de 80,61% e Precisão de 88,76%.

O resultado evidencia um compromisso importante: aumentar o Recall pode elevar a quantidade de falsos positivos. Em uma aplicação real, a escolha do modelo e do limiar dependeria dos custos de cada tipo de erro, das políticas de risco e do impacto para os clientes.

## Dashboard interativo

Explore os resultados da análise no dashboard publicado no GitHub Pages, sem precisar instalar dependências ou executar o notebook:

**[Acessar o Dashboard de Detecção de Fraudes](https://josearodrigues.github.io/dio-bradesco-deteccao-anomalias-bancarias/)**

O dashboard permite explorar as métricas das combinações avaliadas, alterar o modelo, a estratégia de balanceamento e o limiar de decisão, além de consultar a matriz de confusão e as visualizações de desempenho e explicabilidade.

- **Arquivos:** `docs/index.html`, `docs/style.css`, `docs/app.js` e `docs/data/model_results.json`.
- **Acesso local:** siga as instruções em [Como executar](#como-executar).

## Metodologia e decisões técnicas

### Preparação dos dados

- Dataset carregado diretamente da URL pública, sem incluir o arquivo CSV no repositório.
- Transformação `np.log1p` da variável `Amount`, gerando `Log_Amount`.
- Divisão entre treino e teste com estratificação, preservando a proporção de fraudes.
- Padronização com `StandardScaler`.
- Técnicas de reamostragem aplicadas dentro do pipeline, evitando que o scaler e o sampler sejam ajustados sobre dados de validação ou teste.

### Modelagem

Foram avaliados:

- Regressão Logística como baseline;
- Random Forest;
- XGBoost;
- Dados originais, Random UnderSampling e SMOTE.

O Random Forest foi configurado sem ponderação interna de classe (`class_weight='balanced'`) para permitir comparar as estratégias de balanceamento sem adicionar esse segundo mecanismo à mesma configuração.

### Explicabilidade com SHAP

A explicabilidade foi realizada com `TreeExplainer` no modelo XGBoost + Original, usando uma amostra de 500 registros do teste e os dados transformados pelo scaler do pipeline. As maiores importâncias médias absolutas observadas foram:

| Variável | Importância média absoluta SHAP |
| :--- | :---: |
| V14 | 1,6766 |
| V4 | 1,3670 |
| V12 | 0,5011 |

Esses valores representam a magnitude média das contribuições para as previsões. Isoladamente, não indicam se uma variável aumenta ou reduz a probabilidade estimada de fraude.

### Diferenças em relação à aula

A implementação amplia a atividade apresentada pela especialista com:

1. Separação do pré-processamento e da modelagem em módulos Python.
2. Pipelines com padronização e reamostragem integradas.
3. Testes automatizados para transformações, divisão dos dados, métricas e pipeline.
4. Comparação das combinações por validação cruzada usando Average Precision como critério de seleção.
5. Dashboard interativo para explorar métricas e limiares.
6. Análise de explicabilidade com SHAP documentada no notebook e neste README.

A seleção por AP é uma decisão metodológica deste projeto, diferente da busca por hiperparâmetros orientada a Recall apresentada na aula. O limiar 0,30 foi mantido como referência prática, sem alegar otimização automática.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
| :--- | :--- |
| Python | Implementação do pipeline e dos testes |
| pandas e NumPy | Manipulação e transformação dos dados |
| scikit-learn | Modelos, padronização, validação e métricas |
| imbalanced-learn | SMOTE, undersampling e pipeline |
| XGBoost | Modelo de Gradient Boosting |
| SHAP | Explicabilidade |
| Matplotlib e Plotly | Visualizações |
| Jupyter Notebook | Exploração, treinamento e apresentação dos resultados |
| HTML, CSS e JavaScript | Dashboard interativo |

## Estrutura do projeto

```text
.
├── docs/
│   ├── data/
│   │   └── model_results.json
│   ├── app.js
│   ├── index.html
│   └── style.css
├── notebooks/
│   └── deteccao_fraudes.ipynb
├── src/
│   ├── __init__.py
│   ├── modeling.py
│   └── preprocessing.py
├── tests/
│   └── test_pipeline.py
├── .gitignore
├── .nojekyll
├── CHANGELOG.md
├── LICENSE
├── README.md
└── requirements.txt
```

Os materiais de referência fornecidos para o desafio estão organizados localmente em `materiais-dio/` e são excluídos do controle de versão pelo `.gitignore`. Eles não são necessários para executar o projeto.

## Como executar

Requisitos: Python compatível com as versões declaradas em `requirements.txt` e acesso à internet para carregar o dataset público.

Recomenda-se criar um ambiente virtual:

```bash
# Criar e ativar o ambiente virtual
python3 -m venv .venv
source .venv/bin/activate

# Instalar as dependências
python -m pip install --upgrade pip
pip install -r requirements.txt

# Executar os testes
python -m unittest discover -s tests -v
```

Para executar o notebook completo:

```bash
jupyter nbconvert --to notebook --execute --inplace notebooks/deteccao_fraudes.ipynb
```

> A execução completa do notebook pode levar vários minutos, pois realiza treinamento e validação cruzada de diferentes combinações de modelos e balanceamento.

Para visualizar o dashboard localmente, inicie um servidor HTTP na raiz do projeto:

```bash
python -m http.server 8000 --directory docs
```

Acesse http://localhost:8000 no navegador. O servidor HTTP é necessário para que o dashboard carregue corretamente o arquivo JSON de resultados.

## Testes e validação

Na validação registrada durante o desenvolvimento:

- **Testes automatizados:** 5 de 5 aprovados.
- **Notebook:** cinco células de código executadas do início ao fim, sem erros.
- **JavaScript:** verificação sintática com `node --check docs/app.js` aprovada.
- **Dashboard:** carregamento dos dados e gráficos verificado em desktop e em viewport móvel de 390 px.
- **Responsividade:** estrutura adaptada a telas estreitas; legendas dos gráficos foram reposicionadas para evitar cortes.

Esses resultados descrevem as verificações realizadas durante o desenvolvimento e não representam garantia de desempenho em todos os navegadores, dispositivos ou ambientes.

## Limitações conhecidas

- O dataset é histórico e público; não representa necessariamente o comportamento atual de transações bancárias.
- As variáveis `V1` a `V28` foram transformadas por PCA na origem dos dados, o que limita sua interpretação direta no domínio de negócio.
- O limiar 0,30 é uma referência didática, não uma política de decisão validada em ambiente bancário.
- As métricas obtidas em uma divisão específica dos dados não garantem o mesmo desempenho em outras amostras ou em produção.
- A análise SHAP apresentada resume uma amostra e não substitui uma avaliação de explicabilidade, estabilidade e governança em ambiente real.
- O projeto não implementa integração com sistemas bancários, monitoramento contínuo, retreinamento ou resposta operacional a alertas.

## Contexto educacional e uso de ferramentas

Este trabalho foi desenvolvido no contexto de um desafio educacional da **DIO**, no bootcamp **Bradesco - Agentes de IA do Zero à Prática**, com base no conteúdo apresentado pela especialista **Isadora Ferrão**.

Ferramentas de inteligência artificial foram utilizadas como apoio durante etapas de desenvolvimento e revisão. O uso dessas ferramentas não substitui a compreensão das decisões técnicas, a verificação do código ou a validação dos resultados.

Este projeto é independente, de finalidade educacional, e não representa produto oficial, parceria comercial ou endosso da DIO, do Bradesco ou das empresas responsáveis pelas tecnologias utilizadas.

## Licença

Este projeto está disponibilizado sob a licença [MIT](LICENSE). Consulte o arquivo de licença para conhecer as permissões e condições de uso, cópia, modificação e distribuição.
