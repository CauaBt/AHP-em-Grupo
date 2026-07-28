/**
 * ahp-calculator.js
 * Módulo com o motor matemático completo do AHP e AHP em Grupo.
 * Sem dependências de interface. Executa validações, cálculos de autovetores,
 * consistência (CI/CR) e agregações (AIJ e AIP).
 */
(function() {
    
    // Tabela de Índices Aleatórios de Thomas Saaty (RI)
    const RANDOM_INDEX_TABLE = {
        1: 0.00,
        2: 0.00,
        3: 0.58,
        4: 0.90,
        5: 1.12,
        6: 1.24,
        7: 1.32,
        8: 1.41,
        9: 1.45,
        10: 1.49
    };

    /**
     * Calcula o vetor de prioridades locais a partir de uma única matriz usando o método da média geométrica.
     * @param {Array<Array<number>>} matrix - Matriz quadrada de comparações aos pares.
     * @returns {Object} { priorities: Array<number>, lambdaMax: number, ci: number, cr: number, isValid: boolean, error: string }
     */
    function calculateSingleMatrix(matrix) {
        const n = matrix.length;
        
        // Validações básicas
        if (n === 0) {
            return { isValid: false, error: 'Matriz vazia' };
        }
        for (let i = 0; i < n; i++) {
            if (matrix[i].length !== n) {
                return { isValid: false, error: 'A matriz deve ser quadrada' };
            }
        }

        // 1. Cálculo do Vetor de Média Geométrica
        const rowProducts = [];
        let sumProducts = 0;

        for (let i = 0; i < n; i++) {
            let prod = 1;
            for (let j = 0; j < n; j++) {
                const val = matrix[i][j];
                if (val <= 0 || isNaN(val)) {
                    return { isValid: false, error: `Valor inválido na posição [${i+1}, ${j+1}]: ${val}` };
                }
                prod *= val;
            }
            const geoMean = Math.pow(prod, 1 / n);
            rowProducts.push(geoMean);
            sumProducts += geoMean;
        }

        // 2. Normalização para encontrar as Prioridades Locais
        const priorities = rowProducts.map(val => val / sumProducts);

        // 3. Estimativa de Lambda Max (Maior Autovalor)
        let lambdaMax = 0;
        if (n > 1) {
            // Multiplicar matriz por vetor de prioridades: Aw = v
            const v = [];
            for (let i = 0; i < n; i++) {
                let sum = 0;
                for (let j = 0; j < n; j++) {
                    sum += matrix[i][j] * priorities[j];
                }
                v.push(sum);
            }
            
            // Lambda Max é a média de v_i / w_i
            let lambdaSum = 0;
            for (let i = 0; i < n; i++) {
                lambdaSum += v[i] / priorities[i];
            }
            lambdaMax = lambdaSum / n;
        } else {
            lambdaMax = 1.0;
        }

        // 4. Índices de Consistência
        let ci = 0;
        let cr = 0;
        if (n > 2) {
            ci = (lambdaMax - n) / (n - 1);
            // Corrige pequenas imprecisões de ponto flutuante
            if (ci < 0) ci = 0;
            
            const ri = RANDOM_INDEX_TABLE[n] || 1.49;
            cr = ci / ri;
        } else {
            ci = 0;
            cr = 0;
        }

        return {
            priorities,
            lambdaMax,
            ci,
            cr,
            isValid: true,
            error: null
        };
    }

    /**
     * Valida se uma matriz preenchida segue as propriedades de reciprocidade de Saaty.
     * @param {Array<Array<number>>} matrix
     * @returns {Object} { isValid: boolean, error: string }
     */
    function validateReciprocity(matrix) {
        const n = matrix.length;
        const tolerance = 0.01;
        
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) {
                    if (Math.abs(matrix[i][j] - 1.0) > tolerance) {
                        return { isValid: false, error: `A diagonal principal deve conter apenas 1. Encontrado ${matrix[i][j]} em [${i+1}, ${j+1}].` };
                    }
                } else {
                    const diff = Math.abs(matrix[i][j] - (1 / matrix[j][i]));
                    if (diff > tolerance && matrix[j][i] !== 0) {
                        return { 
                            isValid: false, 
                            error: `Erro de reciprocidade entre a entrada [${i+1}, ${j+1}] e [${j+1}, ${i+1}]. Esperava-se que ${matrix[j][i]} fosse o inverso de ${matrix[i][j]}.` 
                        };
                    }
                }
            }
        }
        return { isValid: true };
    }

    /**
     * Agrega matrizes individuais usando a Média Geométrica Ponderada (método AIJ).
     * @param {Array<Array<Array<number>>>} matrices - Array de matrizes dos participantes.
     * @param {Array<number>} weights - Vetor contendo o peso relativo de cada participante.
     * @returns {Array<Array<number>>} Matriz Consensual Agregada.
     */
    function aggregateAIJ(matrices, weights) {
        const numJudges = matrices.length;
        const n = matrices[0].length;
        
        // Normalizar os pesos dos decidores para que a soma seja igual a 1
        const sumWeights = weights.reduce((a, b) => a + b, 0);
        const normWeights = weights.map(w => w / sumWeights);

        // Criar matriz agregada inicial
        const aggregatedMatrix = Array(n).fill(null).map(() => Array(n).fill(1));

        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) {
                    aggregatedMatrix[i][j] = 1.0;
                    continue;
                }
                
                // Média Geométrica Ponderada: Prod( val_p ^ weight_p )
                let product = 1;
                for (let p = 0; p < numJudges; p++) {
                    const judgeVal = matrices[p][i][j];
                    product *= Math.pow(judgeVal, normWeights[p]);
                }
                aggregatedMatrix[i][j] = product;
            }
        }

        return aggregatedMatrix;
    }

    /**
     * Agrega vetores de prioridades individuais usando a Média Aritmética Ponderada (método AIP).
     * @param {Array<Array<number>>} priorityVectors - Array contendo os vetores de prioridades de cada participante.
     * @param {Array<number>} weights - Vetor contendo o peso relativo de cada participante.
     * @returns {Array<number>} Vetor de prioridades consensuais agregadas.
     */
    function aggregateAIP(priorityVectors, weights) {
        const numJudges = priorityVectors.length;
        const n = priorityVectors[0].length;

        // Normalizar os pesos dos decidores
        const sumWeights = weights.reduce((a, b) => a + b, 0);
        const normWeights = weights.map(w => w / sumWeights);

        const aggregatedPriorities = Array(n).fill(0);

        for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let p = 0; p < numJudges; p++) {
                sum += priorityVectors[p][i] * normWeights[p];
            }
            aggregatedPriorities[i] = sum;
        }

        return aggregatedPriorities;
    }

    /**
     * Executa o cálculo completo de AHP em Grupo.
     * @param {Object} setup - Estrutura contendo critérios, alternativas, decidores, pesos e método de agregação.
     * @param {Object} judgments - Dicionário de julgamentos contendo as matrizes dos participantes.
     * @returns {Object} Relatório estruturado de resultados.
     */
    function calculateGroupAHP(setup, judgments) {
        const { criteria, alternatives, participants, aggregationMethod } = setup;
        const numCriteria = criteria.length;
        const numAlts = alternatives.length;
        const numJudges = participants.length;
        
        const judgeWeights = participants.map(p => p.weight);
        const result = {
            criteria: criteria,
            alternatives: alternatives,
            aggregationMethod: aggregationMethod,
            participants: participants,
            individualResults: {}, // Diagnóstico individual
            criteriaPriorities: [], // Vetor de pesos dos critérios (agregado)
            criteriaConsensusMatrix: null, // Matriz agregada de critérios (se AIJ)
            alternativesPriorities: {}, // Vetor de pesos das alternativas por critério
            globalPriorities: [], // Prioridades finais
            ranking: [], // Alternativas ordenadas por prioridade final
            consistencyReport: {
                isValid: true,
                criteriaCR: 0,
                criteriaCI: 0,
                details: []
            }
        };

        // --- ETAPA 1: PROCESSAR MATRIZ DE CRITÉRIOS ---
        const criteriaMatrices = [];
        
        for (let p = 0; p < numJudges; p++) {
            const judgeName = participants[p].name;
            const matrix = judgments[judgeName]?.criteria;
            
            if (!matrix) {
                return { isValid: false, error: `Matriz de critérios ausente para o participante ${judgeName}.` };
            }

            const recVal = validateReciprocity(matrix);
            if (!recVal.isValid) {
                return { isValid: false, error: `Participante ${judgeName} (Critérios): ${recVal.error}` };
            }

            const indCalc = calculateSingleMatrix(matrix);
            if (!indCalc.isValid) {
                return { isValid: false, error: `Participante ${judgeName} (Critérios): ${indCalc.error}` };
            }

            if (!result.individualResults[judgeName]) {
                result.individualResults[judgeName] = { criteria: indCalc, alternatives: {} };
            } else {
                result.individualResults[judgeName].criteria = indCalc;
            }

            criteriaMatrices.push(matrix);
            
            result.consistencyReport.details.push({
                participant: judgeName,
                context: 'Critérios',
                cr: indCalc.cr,
                ci: indCalc.ci,
                isConsistent: indCalc.cr < 0.10
            });
        }

        // Agregação dos pesos dos critérios
        if (aggregationMethod === 'AIJ') {
            const aggregatedCriteriaMatrix = aggregateAIJ(criteriaMatrices, judgeWeights);
            const calc = calculateSingleMatrix(aggregatedCriteriaMatrix);
            
            result.criteriaConsensusMatrix = aggregatedCriteriaMatrix;
            result.criteriaPriorities = calc.priorities;
            result.consistencyReport.criteriaCR = calc.cr;
            result.consistencyReport.criteriaCI = calc.ci;
            
            if (calc.cr >= 0.10) {
                result.consistencyReport.isValid = false; // Alerta de inconsistência de grupo
            }
        } else { // AIP
            const individualCriteriaPriorities = criteriaMatrices.map((_, idx) => {
                const judgeName = participants[idx].name;
                return result.individualResults[judgeName].criteria.priorities;
            });
            result.criteriaPriorities = aggregateAIP(individualCriteriaPriorities, judgeWeights);
            // O CR do critério no AIP é a média ponderada dos CRs individuais
            let sumCr = 0;
            let sumW = 0;
            for (let p = 0; p < numJudges; p++) {
                const judgeName = participants[p].name;
                sumCr += result.individualResults[judgeName].criteria.cr * judgeWeights[p];
                sumW += judgeWeights[p];
            }
            result.consistencyReport.criteriaCR = sumCr / sumW;
        }

        // --- ETAPA 2: PROCESSAR MATRIZES DE ALTERNATIVAS POR CRITÉRIO ---
        for (let c = 0; c < numCriteria; c++) {
            const critName = criteria[c];
            const altMatrices = [];

            for (let p = 0; p < numJudges; p++) {
                const judgeName = participants[p].name;
                const matrix = judgments[judgeName]?.alternatives?.[critName];
                
                if (!matrix) {
                    return { isValid: false, error: `Matriz das alternativas sob o critério "${critName}" ausente para o participante ${judgeName}.` };
                }

                const recVal = validateReciprocity(matrix);
                if (!recVal.isValid) {
                    return { isValid: false, error: `Participante ${judgeName} (Alternativas sob ${critName}): ${recVal.error}` };
                }

                const indCalc = calculateSingleMatrix(matrix);
                if (!indCalc.isValid) {
                    return { isValid: false, error: `Participante ${judgeName} (Alternativas sob ${critName}): ${indCalc.error}` };
                }

                result.individualResults[judgeName].alternatives[critName] = indCalc;
                altMatrices.push(matrix);

                result.consistencyReport.details.push({
                    participant: judgeName,
                    context: `Alternativas (${critName})`,
                    cr: indCalc.cr,
                    ci: indCalc.ci,
                    isConsistent: indCalc.cr < 0.10
                });
            }

            // Agregação dos pesos das alternativas para este critério específico
            if (aggregationMethod === 'AIJ') {
                const aggregatedAltMatrix = aggregateAIJ(altMatrices, judgeWeights);
                const calc = calculateSingleMatrix(aggregatedAltMatrix);
                result.alternativesPriorities[critName] = calc.priorities;
            } else { // AIP
                const individualAltPriorities = altMatrices.map((_, idx) => {
                    const judgeName = participants[idx].name;
                    return result.individualResults[judgeName].alternatives[critName].priorities;
                });
                result.alternativesPriorities[critName] = aggregateAIP(individualAltPriorities, judgeWeights);
            }
        }

        // --- ETAPA 3: CÁLCULO DAS PRIORIDADES GLOBAIS ---
        // Prioridade Global = Somatório ( Prioridade do Critério * Prioridade Local da Alternativa sob o Critério )
        const globalPriorities = Array(numAlts).fill(0);
        for (let a = 0; a < numAlts; a++) {
            let sum = 0;
            for (let c = 0; c < numCriteria; c++) {
                const critName = criteria[c];
                const critWeight = result.criteriaPriorities[c];
                const altLocalWeight = result.alternativesPriorities[critName][a];
                sum += critWeight * altLocalWeight;
            }
            globalPriorities[a] = sum;
        }
        result.globalPriorities = globalPriorities;

        // --- ETAPA 4: GERAR RANKING FINAL ---
        const ranking = alternatives.map((altName, idx) => {
            return {
                name: altName,
                priority: globalPriorities[idx],
                index: idx
            };
        });
        ranking.sort((a, b) => b.priority - a.priority);
        result.ranking = ranking;
        result.isValid = true;

        return result;
    }

    /**
     * Gera um relatório estruturado em Markdown a partir do resultado do cálculo.
     * @param {Object} result - Objeto de resultado retornado por calculateGroupAHP.
     * @returns {string} Relatório formatado em Markdown.
     */
    function generateMarkdownReport(result) {
        if (!result || !result.isValid) return "Erro nos cálculos de AHP. Não é possível gerar relatório.";

        let md = `# RELATÓRIO DO CÁLCULO DE AHP EM GRUPO\n\n`;
        md += `* **Método de Agregação:** ${result.aggregationMethod}\n`;
        md += `* **Decidores:** ${result.participants.map(p => `${p.name} (Peso: ${p.weight})`).join(', ')}\n\n`;

        md += `## 1. Ranking Final das Alternativas\n\n`;
        md += `| Posição | Alternativa | Prioridade Global | Porcentagem |\n`;
        md += `| :---: | :--- | :---: | :---: |\n`;
        result.ranking.forEach((item, idx) => {
            md += `| **${idx + 1}º** | ${item.name} | ${item.priority.toFixed(4)} | ${(item.priority * 100).toFixed(2)}% |\n`;
        });
        md += `\n`;

        md += `## 2. Pesos dos Critérios\n\n`;
        md += `| Critério | Peso Local | Porcentagem |\n`;
        md += `| :--- | :---: | :---: |\n`;
        result.criteria.forEach((crit, idx) => {
            const weight = result.criteriaPriorities[idx];
            md += `| ${crit} | ${weight.toFixed(4)} | ${(weight * 100).toFixed(2)}% |\n`;
        });
        md += `\n`;

        md += `## 3. Matrizes de Julgamento e Prioridades\n\n`;
        md += `### Matriz de Critérios (agregada)\n\n`;
        md += `| Critério | ${result.criteria.join(' | ')} |\n`;
        md += `| :--- | ${result.criteria.map(() => ':---:').join(' | ')} |\n`;
        result.criteria.forEach((crit, idx) => {
            md += `| **${crit}** | ${result.criteriaPriorities.map(w => w.toFixed(4)).join(' | ')} |\n`;
        });
        md += `\n`;

        md += `### Prioridades Locais das Alternativas por Critério\n\n`;
        md += `| Alternativa / Critério | `;
        result.criteria.forEach(crit => { md += `${crit} | `; });
        md += `\n| :--- | `;
        result.criteria.forEach(() => { md += `:---: | `; });
        md += `\n`;

        result.alternatives.forEach((alt, aIdx) => {
            md += `| **${alt}** | `;
            result.criteria.forEach(crit => {
                const priority = result.alternativesPriorities[crit][aIdx];
                md += `${priority.toFixed(4)} | `;
            });
            md += `\n`;
        });
        md += `\n`;

        md += `## 4. Diagnóstico de Consistência\n\n`;
        md += `* **Método de Agregação:** ${result.aggregationMethod}\n`;
        md += `* **CI dos Critérios:** ${(result.consistencyReport.criteriaCI || 0).toFixed(4)}\n`;
        const crValue = result.consistencyReport.criteriaCR;
        const isCrOk = crValue < 0.10;
        md += `* **Razão de Consistência (CR) dos Critérios:** ${crValue.toFixed(4)} (${isCrOk ? 'Consistente' : 'Inconsistente - Requer Atenção'})\n`;
        md += `* **Observação:** O limite aceitável de inconsistência é **CR < 0.10** (10%).\n\n`;

        md += `### CRs Detalhados por Participante:\n\n`;
        md += `| Participante | Contexto Comparado | Razão de Consistência (CR) | Status |\n`;
        md += `| :--- | :--- | :---: | :--- |\n`;
        result.consistencyReport.details.forEach(detail => {
            const status = detail.cr < 0.10 ? '✅ Consistente' : '⚠️ Inconsistente';
            md += `| ${detail.participant} | ${detail.context} | ${detail.cr.toFixed(4)} | ${status} |\n`;
        });
        md += `\n`;

        md += `## 5. Explicação Geral da Tomada de Decisão\n\n`;
        const winner = result.ranking[0];
        const second = result.ranking[1];
        md += `A alternativa **${winner.name}** obteve o primeiro lugar com **${(winner.priority * 100).toFixed(2)}%** da prioridade global. `;
        if (second) {
            const diff = (winner.priority - second.priority) * 100;
            md += `Ela se manteve à frente da alternativa **${second.name}** por uma diferença de **${diff.toFixed(2)} pontos percentuais**. `;
        }
        md += `Esta decisão foi tomada utilizando a ponderação conjunta de todos os tomadores de decisão sob o método ${result.aggregationMethod}.\n`;

        return md;
    }

    // Exportar módulo matematico
    window.AHPCalculator = {
        calculateSingleMatrix,
        validateReciprocity,
        aggregateAIJ,
        aggregateAIP,
        calculateGroupAHP,
        generateMarkdownReport,
        RANDOM_INDEX_TABLE
    };
})();
