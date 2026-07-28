/**
 * knowledge-base.js
 * Base de conhecimento educacional estruturada sobre AHP e AHP em Grupo.
 * Contém tópicos detalhados, perguntas frequentes, quiz, flashcards e gerador de casos.
 */
(function() {
    
    const topics = [
        {
            id: 'what_is_ahp',
            title: 'O que é o AHP (Analytic Hierarchy Process)',
            shortDesc: 'Método de apoio à decisão multicritério desenvolvido por Thomas Saaty.',
            keywords: ['ahp', 'analytic hierarchy process', 'thomas saaty', 'multicriterio', 'tomada de decisão', 'definicao'],
            content: `### Definição
O **AHP (Analytic Hierarchy Process)** ou Processo Hierárquico Analítico é uma metodologia estruturada para apoiar tomadas de decisões complexas e multicritério. Ele foi criado pelo matemático Thomas L. Saaty na década de 1970.

### Explicação Detalhada
O AHP permite decompor uma decisão complexa em uma estrutura hierárquica baseada em:
1. **Objetivo Principal**: A meta que se deseja atingir.
2. **Critérios**: Os fatores de relevância para avaliar as opções.
3. **Alternativas**: As opções reais disponíveis para a escolha.

O diferencial do AHP é o uso de **comparações aos pares (pairwise comparisons)**. Em vez de tentar pontuar todas as alternativas diretamente sob todos os critérios de uma vez, o tomador de decisão compara dois elementos de cada vez, o que reduz significativamente o esforço cognitivo e aumenta a precisão.

### Exemplo
Imagine a compra de um carro. O objetivo é escolher o "Melhor Carro". Os critérios podem ser "Preço", "Consumo" e "Segurança". As alternativas são "Carro A", "Carro B" e "Carro C". Você compara os critérios aos pares (ex: Preço vs. Segurança) e depois compara os carros par a par dentro de cada critério.

### Relação com o AHP em Grupo
No AHP tradicional, apenas uma pessoa faz as avaliações. No **AHP em Grupo**, vários especialistas participam das comparações aos pares. A estrutura hierárquica permanece a mesma, mas as matrizes de comparações individuais de cada decidor devem ser consolidadas através de métodos de agregação (como AIJ e AIP) para chegar a uma priorização de consenso.`,
            relatedQuestions: [
                'Como surgiu o AHP?',
                'Quais os níveis da hierarquia no AHP?',
                'Por que usar comparações aos pares?'
            ]
        },
        {
            id: 'ahp_group',
            title: 'AHP em Grupo',
            shortDesc: 'Como aplicar a tomada de decisão multicritério quando há múltiplos decisores.',
            keywords: ['grupo', 'ahp em grupo', 'consensual', 'decisores', 'participantes', 'consenso', 'divergencia'],
            content: `### Definição
O **AHP em Grupo** é a extensão do método AHP para situações em que a decisão final envolve múltiplos participantes ou tomadores de decisão (grupo de especialistas, comitês diretores, órgãos públicos).

### Explicação Detalhada
A tomada de decisão em grupo traz o desafio de consolidar julgamentos que podem ser divergentes. O AHP em Grupo lida com isso de duas maneiras principais:
1. **Consenso por Debate**: Os participantes discutem até chegar a um julgamento único para cada comparação da matriz de Saaty.
2. **Agregação Matemática**: Os participantes fazem seus julgamentos de forma independente, e suas opiniões são integradas matematicamente usando médias. As duas formas principais de integração são:
   * **AIJ (Aggregation of Individual Judgments)**: Agregação dos Julgamentos Individuais.
   * **AIP (Aggregation of Individual Priorities)**: Agregação das Prioridades Individuais.

O AHP em Grupo também permite atribuir pesos diferentes para cada participante com base em seu nível de expertise ou poder de voto no projeto.

### Exemplo
Uma junta médica precisa selecionar o melhor equipamento cirúrgico. Cada médico tem uma opinião diferente sobre a importância da "Facilidade de Uso" contra o "Custo de Manutenção". No AHP em Grupo, cada médico preenche sua própria matriz e o sistema calcula a resposta agregada final que melhor representa o comitê médico.

### Observações Importantes
O AHP em Grupo ajuda a reduzir a influência de participantes dominantes (efeito manada) e garante transparência no processo de negociação.`,
            relatedQuestions: [
                'Quais são os métodos de agregação no AHP em Grupo?',
                'Como definir o peso de cada participante?',
                'O que é convergência em decisões de grupo?'
            ]
        },
        {
            id: 'aij_vs_aip',
            title: 'AIJ vs. AIP (Agregação de Opiniões)',
            shortDesc: 'A diferença entre agregar julgamentos (matrizes) ou prioridades (vetores).',
            keywords: ['aij', 'aip', 'agregacao', 'opinioes', 'media geometrica', 'diferença aij aip', 'julgamentos', 'prioridades'],
            content: `### Definição
**AIJ (Aggregation of Individual Judgments)** e **AIP (Aggregation of Individual Priorities)** são os dois métodos matemáticos utilizados para unificar as opiniões dos membros do grupo no AHP.

### Explicação Detalhada
A diferença crucial está no **momento** em que os dados são fundidos:

* **AIJ (Agregação de Julgamentos)**:
  * As matrizes de comparação aos pares individuais dos participantes são agregadas em uma **única matriz consensual** calculando-se a **média geométrica ponderada** das células equivalentes.
  * A partir dessa matriz consensual única, calcula-se o autovetor principal para achar as prioridades finais.
  * *Recomendado quando:* O grupo age de forma coesa como uma "única entidade virtual" ou "bloco de decisão unificado".

* **AIP (Agregação de Prioridades)**:
  * Calcula-se o vetor de prioridades individuais de **cada participante separadamente** (cada um tem suas próprias prioridades locais/globais e seu próprio CR).
  * Em seguida, esses vetores de prioridade finais são agregados através de uma **média aritmética ponderada** (ou média geométrica ponderada).
  * *Recomendado quando:* Os tomadores de decisão agem de maneira independente, representando interesses e valores individuais.

### Exemplo
Se João e Maria dão notas 3 e 5 para o critério Custo vs. Qualidade:
* No **AIJ**, calcula-se primeiro a média geométrica dos julgamentos: $\\sqrt{3 \\times 5} \\approx 3.87$. Esta será a entrada na matriz consensual, de onde tiraremos as prioridades depois.
* No **AIP**, calcula-se o vetor de prioridades do João (ex: Custo=0.75, Qualidade=0.25) e da Maria (ex: Custo=0.83, Qualidade=0.17) individualmente. Depois, tira-se a média das prioridades de Custo: $(0.75 + 0.83) / 2 = 0.79$.

### Relação com o AHP em Grupo
Nunca confunda os dois. O AIJ mantém a reciprocidade matemática perfeita da matriz agregada final, enquanto o AIP é matematicamente mais intuitivo para grupos heterogêneos.`,
            relatedQuestions: [
                'Quando usar AIJ em vez de AIP?',
                'Qual o papel da média geométrica no AIJ?',
                'AIP pode gerar inconsistência global?'
            ]
        },
        {
            id: 'saaty_scale',
            title: 'Escala Fundamental de Saaty',
            shortDesc: 'A escala de 1 a 9 utilizada para expressar a intensidade de importância relativa.',
            keywords: ['escala', 'saaty', 'intensidade', 'comparação aos pares', 'valores intermediarios', 'reciprocos', '1 a 9'],
            content: `### Definição
A **Escala Fundamental de Saaty** é uma escala de mensuração de 1 a 9 utilizada para atribuir pesos numéricos a julgamentos qualitativos verbais na comparação aos pares.

### Tabela de Valores
| Valor Numérico | Definição Verbal | Explicação |
| :---: | :--- | :--- |
| **1** | Igual importância | Os dois elementos contribuem igualmente para o objetivo. |
| **3** | Importância moderada | A experiência e o julgamento favorecem levemente um elemento. |
| **5** | Importância forte | Um elemento é fortemente favorecido sobre o outro. |
| **7** | Importância muito forte | Um elemento é muito dominantemente favorecido sobre o outro. |
| **9** | Importância extrema | A evidência favorecendo um elemento sobre o outro é do mais alto grau. |
| **2, 4, 6, 8** | Valores intermediários | Utilizados quando é necessário um julgamento de compromisso médio. |

### Valores Recíprocos
Se o Critério A tem importância **Forte (5)** em relação ao Critério B, então o Critério B possui importância de **1/5 (0.2)** em relação ao Critério A. Na matriz de decisão, a posição $a_{ji}$ será sempre o inverso da posição $a_{ij}$ ($a_{ji} = 1 / a_{ij}$).

### Exemplo
Ao avaliar dois profissionais para contratação: se a "Experiência Técnica" de Paulo é moderadamente mais importante (3) que a "Comunicação" de Lucas, a Experiência tem peso 3 e a Comunicação tem peso 1/3 quando comparada à Experiência.

### Relação com o AHP em Grupo
Garantir que todos os participantes compreendam o significado físico da escala é essencial no AHP em Grupo para reduzir divergências desnecessárias causadas por má interpretação da escala.`,
            relatedQuestions: [
                'O que representam os números pares na escala de Saaty?',
                'Como funcionam os valores recíprocos na matriz?',
                'Por que a escala vai até 9 e não até 10?'
            ]
        },
        {
            id: 'consistency_cr',
            title: 'Consistência (CI e CR)',
            shortDesc: 'Índice de Consistência (CI) e Razão de Consistência (CR) para validar julgamentos.',
            keywords: ['consistencia', 'cr', 'ci', 'inconsistencia', 'razao de consistência', 'indice de consistencia', 'ri', 'validação', 'lambda'],
            content: `### Definição
O **CI (Índice de Consistência)** e o **CR (Razão de Consistência)** são métricas utilizadas para avaliar se o tomador de decisão foi lógico e coerente ao realizar suas comparações aos pares.

### Explicação Detalhada
O ser humano é inerentemente subjetivo. Se você julgar que o Critério A é mais importante que o B ($A > B$) e B é mais importante que C ($B > C$), é logicamente inconsistente dizer que C é mais importante que A ($C > A$).

Para calcular o CR:
1. Encontra-se o maior autovalor da matriz de julgamento ($\\lambda_{max}$). Numa matriz perfeitamente consistente, $\\lambda_{max} = n$ (tamanho da matriz).
2. Calcula-se o **Índice de Consistência (CI)**:
   $$CI = \\frac{\\lambda_{max} - n}{n - 1}$$
3. Calcula-se a **Razão de Consistência (CR)** dividindo-se o CI pelo **Índice de Consistência Aleatório (RI)** tabelado por Saaty (que representa a inconsistência esperada de uma matriz preenchida aleatoriamente):
   $$CR = \\frac{CI}{RI}$$

### Tabela de RI (Saaty)
| $n$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **RI** | 0.00 | 0.00 | 0.58 | 0.90 | 1.12 | 1.24 | 1.32 | 1.41 | 1.45 | 1.49 |

### Regra de Ouro da Consistência
* Se $CR < 0.10$ ($10\\%$): Os julgamentos são considerados **consistentes** e aceitáveis.
* Se $CR \\ge 0.10$: A inconsistência é muito alta. O tomador de decisão deve revisar suas comparações.

### Relação com o AHP em Grupo
**Importante:** Consistência não é o mesmo que consenso! Um participante pode ter uma matriz perfeitamente consistente ($CR < 0.10$), mas possuir uma opinião totalmente oposta à dos demais colegas do grupo. No método AIJ, a matriz agregada final também possui seu próprio CR, que deve ser menor que 0.10.`,
            relatedQuestions: [
                'O que fazer quando o CR é maior que 0.10?',
                'Qual a diferença entre consistência e consenso?',
                'Como calcular o lambda max?'
            ]
        },
        {
            id: 'ahp_versus',
            title: 'AHP comparado a outros métodos (TOPSIS, ANP, ELECTRE...)',
            shortDesc: 'Comparações de usabilidade e matemática entre o AHP e outros métodos multicritério.',
            keywords: ['topsis', 'anp', 'electre', 'promethee', 'comparacao', 'metodos', 'outros metodos'],
            content: `### Definição
O AHP é parte de uma ampla gama de **Métodos de Apoio à Decisão Multicritério (MCDM)**. Dependendo do problema, outros métodos podem ser mais adequados.

### Comparações Principais

#### 1. AHP x ANP (Analytic Network Process)
* **AHP**: Assume uma estrutura estritamente hierárquica e linear de cima para baixo. Não permite dependências ou feedbacks entre critérios e alternativas.
* **ANP**: É uma generalização do AHP estruturada em forma de rede. Permite dependências (ex: o preço do carro afeta a percepção de sua segurança) e ciclos de feedback. É muito mais complexo de calcular.

#### 2. AHP x TOPSIS
* **AHP**: Baseia-se em comparações par a par subjetivas e calcula prioridades relativizadas.
* **TOPSIS**: Avalia as alternativas com base na menor distância geométrica da "solução ideal positiva" e maior distância da "solução ideal negativa". Requer notas absolutas e não usa comparações par a par. É excelente para grandes quantidades de alternativas onde o AHP seria exaustivo.

#### 3. AHP x ELECTRE / PROMETHEE (Métodos de Sobreclassificação)
* **ELECTRE / PROMETHEE**: São métodos da chamada "escola francesa" que trabalham com relações de sobreclassificação (se uma alternativa é pelo menos tão boa quanto outra, dadas certas margens de veto ou preferência). Eles não geram pesos numéricos diretos da forma que o AHP faz, permitindo lidar com situações de incomparabilidade.

### Exemplo
Se você vai escolher entre 3 startups para investir, o **AHP** é ótimo para ponderar os critérios qualitativos dos sócios. Se você precisa classificar 200 fornecedores usando uma planilha de dados financeiros puramente brutos, o **TOPSIS** é muito mais adequado devido ao volume de dados.`,
            relatedQuestions: [
                'O que é o método TOPSIS?',
                'Qual a desvantagem do AHP comparado ao TOPSIS?',
                'O que é o ANP?'
            ]
        },
        {
            id: 'sensibility',
            title: 'Análise de Sensibilidade',
            shortDesc: 'Como variações na importância dos critérios afetam a classificação das alternativas.',
            keywords: ['sensibilidade', 'analise de sensibilidade', 'variacao de pesos', 'robusteza', 'estabilidade'],
            content: `### Definição
A **Análise de Sensibilidade** consiste em modificar sistematicamente os pesos de importância dos critérios para verificar se a ordem de classificação das alternativas finais sofre alterações significativas.

### Explicação Detalhada
Uma decisão robusta é aquela que não muda drasticamente se houver pequenas variações de opinião sobre os critérios.
Se aumentarmos ligeiramente a importância de "Preço" e a alternativa vencedora mudar de "Fornecedor A" para "Fornecedor B", a decisão é considerada **altamente sensível** a este critério.

No AHP em Grupo, a análise de sensibilidade é uma excelente ferramenta para resolução de conflitos: se o grupo discordar do peso exato de um critério, o facilitador pode demonstrar que, mesmo variando o peso daquele critério em uma margem razoável, a alternativa campeã continua sendo a mesma, o que pacifica a discussão.

### Exemplo
Numa escolha de projeto:
* O peso inicial do critério "Retorno Financeiro" é 40% e "Sustentabilidade" é 30%, resultando no Projeto Alfa como vencedor.
* Na análise de sensibilidade, testamos o que acontece se subirmos Sustentabilidade para 50%. Se o Projeto Alfa ainda vencer, o modelo é estável. Se o Projeto Beta passar a vencer, a decisão é sensível e requer mais debate sobre os reais pesos do grupo.`,
            relatedQuestions: [
                'Para que serve a análise de sensibilidade?',
                'Como ela auxilia na tomada de decisão em grupo?',
                'O que é estabilidade da decisão?'
            ]
        }
    ];

    const quizQuestions = [
        {
            id: 'q1',
            question: 'Quem desenvolveu o método AHP na década de 1970?',
            options: [
                'Herbert Simon',
                'Thomas L. Saaty',
                'Vilfredo Pareto',
                'John von Neumann'
            ],
            correctOptionIndex: 1,
            explanation: 'O AHP foi criado por Thomas L. Saaty, um renomado matemático e professor da Universidade de Pittsburgh.'
        },
        {
            id: 'q2',
            question: 'Qual a principal diferença operacional entre o AHP tradicional e o AHP em Grupo?',
            options: [
                'O AHP em Grupo não calcula consistência.',
                'O AHP em Grupo envolve múltiplos tomadores de decisão, exigindo métodos de agregação de suas opiniões.',
                'O AHP em Grupo utiliza uma escala diferente de 1 a 100.',
                'O AHP tradicional serve apenas para critérios qualitativos.'
            ],
            correctOptionIndex: 1,
            explanation: 'No AHP em Grupo, a complexidade está em unificar e ponderar os julgamentos ou as prioridades de vários tomadores de decisão utilizando agregadores matemáticos como AIJ ou AIP.'
        },
        {
            id: 'q3',
            question: 'O que significa a sigla AIJ no contexto do AHP em Grupo?',
            options: [
                'Agrupamento de Índices de Julgamento',
                'Análise de Inconsistência de Julgamentos',
                'Aggregation of Individual Judgments (Agregação dos Julgamentos Individuais)',
                'Ajuste de Importância de Julgamentos'
            ],
            correctOptionIndex: 2,
            explanation: 'AIJ significa "Aggregation of Individual Judgments" (Agregação dos Julgamentos Individuais), método onde as matrizes de julgamento são fundidas antes do cálculo das prioridades.'
        },
        {
            id: 'q4',
            question: 'Qual o valor limite da Razão de Consistência (CR) sugerido por Saaty para considerar os julgamentos válidos?',
            options: [
                'Menor que 0.05',
                'Menor que 0.10 (ou 10%)',
                'Menor que 0.50',
                'Exatamente zero'
            ],
            correctOptionIndex: 1,
            explanation: 'Saaty estabeleceu que um CR menor que 0.10 (10%) indica que a inconsistência nas comparações par a par é perfeitamente tolerável e aceitável.'
        },
        {
            id: 'q5',
            question: 'No método AIP (Aggregation of Individual Priorities), em qual momento ocorre a consolidação das opiniões do grupo?',
            options: [
                'Logo no início, calculando a média geométrica das matrizes originais.',
                'Ao final, agregando-se os vetores de prioridades calculados individualmente para cada participante.',
                'No início das discussões, forçando um consenso em grupo.',
                'Somente na fase de sensibilidade.'
            ],
            correctOptionIndex: 1,
            explanation: 'No AIP, as prioridades finais de cada participante são calculadas de forma independente primeiro. A agregação ocorre no fim, tirando-se a média aritmética ou geométrica das prioridades encontradas.'
        },
        {
            id: 'q6',
            question: 'Se na escala de Saaty o Critério A é considerado de IMPORTÂNCIA FORTE (5) em relação ao Critério B, qual o valor da comparação do Critério B em relação ao A?',
            options: [
                '-5',
                '1/5 (ou 0.2)',
                '1 (Igual)',
                '0.5'
            ],
            correctOptionIndex: 1,
            explanation: 'Pela propriedade da reciprocidade das matrizes do AHP, se A em relação a B é 5, B em relação a A é o recíproco, ou seja, 1/5 (0.2).'
        },
        {
            id: 'q7',
            question: 'O que representa o valor 1 na escala fundamental de Saaty?',
            options: [
                'Importância extrema',
                'Igual importância',
                'Inconsistência máxima',
                'Diferença moderada'
            ],
            correctOptionIndex: 1,
            explanation: 'O valor 1 na escala de Saaty indica que dois critérios ou alternativas têm pesos idênticos para a contribuição no nível imediatamente superior.'
        },
        {
            id: 'q8',
            question: 'Consistência e Consenso são sinônimos no AHP em Grupo?',
            options: [
                'Sim, ambos representam a harmonia do grupo.',
                'Não. Consistência mede a coerência matemática interna de um decidor, enquanto Consenso mede o nível de acordo entre os diferentes decidores.',
                'Sim, se a matriz de grupo for consistente, os membros estão em consenso.',
                'Não, consenso é medido pela média geométrica apenas.'
            ],
            correctOptionIndex: 1,
            explanation: 'Consistência avalia a lógica interna das comparações de um decidor individual (se A > B e B > C, então A > C). Consenso diz respeito à concordância mútua entre as pessoas do grupo.'
        },
        {
            id: 'q9',
            question: 'Qual operador matemático é mandatório para agregar julgamentos no método AIJ de modo a manter a reciprocidade da matriz consensual?',
            options: [
                'Média Aritmética',
                'Média Geométrica Ponderada',
                'Mediana',
                'Média Harmônica'
            ],
            correctOptionIndex: 1,
            explanation: 'Para que a matriz consolidada atenda à propriedade da reciprocidade (a_ji = 1 / a_ij), é matematicamente necessário utilizar a média geométrica para agregar os julgamentos das células.'
        },
        {
            id: 'q10',
            question: 'Qual a principal limitação do método AHP quando há centenas de alternativas a serem avaliadas?',
            options: [
                'Não calcula prioridades globais.',
                'A quantidade de comparações par a par explode ($n(n-1)/2$), tornando o processo exaustivo e cansativo para os decidores.',
                'O método falha na consistência matemática com muitas opções.',
                'Não permite a participação de especialistas externos.'
            ],
            correctOptionIndex: 1,
            explanation: 'Como o AHP compara tudo par a par, para $n$ critérios ou alternativas são necessárias $n(n-1)/2$ comparações. Com muitas alternativas, esse número fica gigantesco e exaustivo.'
        },
        {
            id: 'q11',
            question: 'O que é o RI utilizado no cálculo do CR?',
            options: [
                'Razão de Inconsistência',
                'Índice Aleatório de Consistência (Random Index)',
                'Resultado de Interação',
                'Relevância Individual'
            ],
            correctOptionIndex: 1,
            explanation: 'O RI (Random Index ou Índice Aleatório) é o Índice de Consistência médio obtido a partir de matrizes de julgamento geradas de forma puramente aleatória de mesmo tamanho.'
        },
        {
            id: 'q12',
            question: 'Quais os três níveis clássicos que compõem a hierarquia básica do AHP?',
            options: [
                'Problema, Solução, Resultado',
                'Objetivo Geral, Critérios, Alternativas',
                'Pesos, Matrizes, Prioridades',
                'Planejamento, Julgamento, Agregação'
            ],
            correctOptionIndex: 1,
            explanation: 'A hierarquia clássica do AHP é composta pelo Objetivo Geral (topo), Critérios e Subcritérios (meio) e Alternativas (base).'
        },
        {
            id: 'q13',
            question: 'Como a Análise de Sensibilidade pode ajudar na mediação de conflitos em grupo no AHP?',
            options: [
                'Ela calcula automaticamente qual participante tem maior razão.',
                'Ela permite demonstrar se variações na importância dos critérios alteram ou não o vencedor final, ajudando a acalmar discordâncias pequenas.',
                'Ela elimina o peso de quem votou diferente.',
                'Ela desconsidera as alternativas inconsistentes.'
            ],
            correctOptionIndex: 1,
            explanation: 'Ao mostrar graficamente que uma alteração no peso de um critério disputado não muda a alternativa campeã, a análise de sensibilidade convence o grupo de que debater frações de peso é irrelevante.'
        },
        {
            id: 'q14',
            question: 'O método MCDM TOPSIS difere do AHP principalmente por:',
            options: [
                'Não usar critérios.',
                'Avaliar alternativas baseando-se nas distâncias para uma solução ideal positiva e uma ideal negativa, sem comparações par a par.',
                'Ser aplicável apenas para finanças.',
                'Utilizar redes em vez de árvores.'
            ],
            correctOptionIndex: 1,
            explanation: 'O TOPSIS pontua as alternativas calculando a distância euclidiana delas até a melhor solução teórica (ideal) e a pior solução teórica (anti-ideal).'
        },
        {
            id: 'q15',
            question: 'Se uma matriz de comparação do AHP for perfeitamente consistente, qual o valor de seu Índice de Consistência (CI)?',
            options: [
                'Exatamente 1.0',
                'Exatamente 0.0',
                'Depende do número de alternativas',
                'Menor que 0.10'
            ],
            correctOptionIndex: 1,
            explanation: 'Em uma matriz de julgamento perfeitamente consistente, o maior autovalor lambda max é idêntico ao tamanho da matriz n. Logo, CI = (n - n) / (n - 1) = 0.'
        }
    ];

    const flashcards = [
        { front: 'O que é AHP?', back: 'Método multicritério que decompõe decisões complexas em hierarquia e usa comparações aos pares na escala de 1 a 9.' },
        { front: 'Diferença básica entre AIJ e AIP?', back: 'AIJ agrega as matrizes de julgamento no início (média geométrica); AIP agrega as prioridades dos vetores finais (média aritmética/geométrica).' },
        { front: 'O que é o CR e seu limite?', back: 'Razão de Consistência. Deve ser < 0.10 (10%) para os julgamentos serem aceitáveis e lógicos.' },
        { front: 'Escala de Saaty: Importância Moderada?', back: 'Valor 3. Significa que a experiência/julgamento favorece levemente um critério.' },
        { front: 'Escala de Saaty: Importância Forte?', back: 'Valor 5. O elemento é fortemente favorecido na comparação.' },
        { front: 'Escala de Saaty: Importância Extrema?', back: 'Valor 9. O maior grau possível de favorecimento relativo na escala.' },
        { front: 'O que é Consistência?', back: 'A coerência lógica e transitividade nos julgamentos de um decidor individual (se A > B e B > C, então A > C).' },
        { front: 'O que é Consenso?', back: 'A concordância e alinhamento de opiniões entre os diferentes membros do grupo de decisão.' },
        { front: 'Média Geométrica no AIJ?', back: 'É o único método agregador que respeita matematicamente a reciprocidade da matriz resultante (a_ji = 1/a_ij).' },
        { front: 'Vantagem do AHP em Grupo?', back: 'Reduz a influência de participantes dominantes, promove a transparência e documenta a lógica da decisão de forma auditável.' },
        { front: 'O que é o ANP?', back: 'Analytic Network Process. Extensão do AHP que modela decisões em redes com conexões de dependência e feedback.' },
        { front: 'AHP x TOPSIS?', back: 'AHP usa comparações par a par subjetivas e hierarquia. TOPSIS usa distâncias para soluções teóricas ideais positivas e negativas.' }
    ];

    const presentationQuestions = [
        "AHP baseia-se na hipótese de independência entre os critérios. Se houver forte correlação física entre dois critérios na sua hierarquia, como isso afeta a validade do seu modelo e o que deveria ser feito?",
        "No seu cálculo de AHP em Grupo, você optou pelo método AIJ (Agregação de Julgamentos). Por que essa escolha é teoricamente preferível em detrimento ao AIP quando os decidores formam um comitê homogêneo?",
        "Imagine que um dos diretores atribuiu julgamentos com um CR de 0.28 (inconsistente) sob a justificativa de que o cenário é complexo e caótico. Como o facilitador da decisão de grupo deve proceder matematicamente e na prática?",
        "O AHP é criticado na literatura pelo fenômeno da reversão de ordem (rank reversal) quando uma nova alternativa é introduzida. Explique teoricamente por que isso ocorre e se o uso do AIP mitiga este efeito.",
        "Se o grupo discordar fortemente dos pesos obtidos na agregação, como a análise de sensibilidade pode ser utilizada pelo analista para demonstrar a estabilidade da decisão final?",
        "Como a ponderação dos pesos dos participantes afeta a Razão de Consistência (CR) agregada no método AIJ?"
    ];

    function buildExampleJudgments(participants, criteria, alternatives) {
        const judgments = {};

        participants.forEach((participant, pIdx) => {
            const criteriaMatrix = Array(criteria.length).fill(null).map((_, i) => {
                return Array(criteria.length).fill(null).map((_, j) => {
                    if (i === j) return 1;
                    const baseI = criteria.length - i + pIdx * 0.15;
                    const baseJ = criteria.length - j + pIdx * 0.05;
                    return Number((baseI / baseJ).toFixed(4));
                });
            });

            const altMatrices = {};
            criteria.forEach((criterion, cIdx) => {
                const baseValues = alternatives.map((_, idx) => alternatives.length - idx + (pIdx * 0.1) + (cIdx * 0.05));
                const matrix = Array(alternatives.length).fill(null).map((_, i) => {
                    return Array(alternatives.length).fill(null).map((_, j) => {
                        if (i === j) return 1;
                        return Number((baseValues[i] / baseValues[j]).toFixed(4));
                    });
                });
                altMatrices[criterion] = matrix;
            });

            judgments[participant.name] = {
                criteria: criteriaMatrix,
                alternatives: altMatrices
            };
        });

        return judgments;
    }

    // Exemplos estruturados para geração de casos
    const caseTemplates = [
        {
            title: 'Escolha de Fornecedor de TI',
            scenario: 'Uma startup precisa selecionar seu provedor de infraestrutura de nuvem ideal. Três gerentes participam com pesos diferentes.',
            criteria: ['Custo', 'Desempenho', 'Segurança'],
            alternatives: ['Cloud-Alfa', 'Cloud-Beta', 'Cloud-Gama'],
            participants: [
                { name: 'Diretor de TI', weight: 1.5 },
                { name: 'Gerente Financeiro', weight: 1.0 },
                { name: 'Líder de Devops', weight: 1.2 }
            ],
            judgments: null
        },
        {
            title: 'Localização de Nova Ala Hospitalar',
            scenario: 'A prefeitura e um comitê médico escolhem onde construir a nova ala de UTI de um hospital regional.',
            criteria: ['Acessibilidade', 'Custo de Construção', 'Impacto Social'],
            alternatives: ['Terreno Centro', 'Terreno Zona Norte', 'Terreno Zona Sul'],
            participants: [
                { name: 'Secretário de Saúde', weight: 1.0 },
                { name: 'Diretor Médico', weight: 1.5 },
                { name: 'Engenheiro Civil', weight: 1.0 }
            ],
            judgments: null
        },
        {
            title: 'Seleção de Projetos Acadêmicos',
            scenario: 'Uma comissão de doutores avalia quais projetos de pesquisa receberão verba de patrocínio de inovação tecnológica.',
            criteria: ['Inovação', 'Viabilidade Prática', 'Impacto Científico'],
            alternatives: ['Projeto BioTech', 'Projeto NanoRobots', 'Projeto AI-Education'],
            participants: [
                { name: 'Prof. João (Química)', weight: 1.0 },
                { name: 'Dra. Maria (Física)', weight: 1.0 },
                { name: 'Dr. Lucas (Computação)', weight: 1.2 }
            ],
            judgments: null
        },
        {
            title: 'Parceria de Expansão de Fintech',
            scenario: 'Os diretores de um banco digital precisam escolher com qual parceiro estratégico de pagamentos vão se fundir.',
            criteria: ['Reputação de Mercado', 'Taxa de Integração', 'Robustez da API'],
            alternatives: ['FinPay', 'GlobalWallet', 'EasyTransact'],
            participants: [
                { name: 'CEO (Presidente)', weight: 2.0 },
                { name: 'CFO (Finanças)', weight: 1.5 },
                { name: 'CTO (Tecnologia)', weight: 1.5 }
            ],
            judgments: null
        }
    ];

    window.AHPKnowledgeBase = {
        topics,
        quizQuestions,
        flashcards,
        presentationQuestions,
        caseTemplates,
        buildExampleJudgments
    };
})();
