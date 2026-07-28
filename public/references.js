/**
 * references.js
 * Módulo de referências bibliográficas do AHP e AHP em Grupo.
 * Permite ao chatbot e ao sistema consultar e citar fontes acadêmicas reais.
 */
(function() {
    const academicReferences = [
        {
            id: 'saaty1980',
            citation: 'SAATY, Thomas L. The Analytic Hierarchy Process. New York: McGraw-Hill, 1980.',
            keywords: ['ahp', 'analytic hierarchy', 'saaty', 'escala', 'origem', 'livro', 'fundamental'],
            abstract: 'A obra fundacional que introduziu a metodologia AHP, detalhando as comparações par a par, o cálculo de consistência e o autovetor principal.'
        },
        {
            id: 'forman1998',
            citation: 'FORMAN, Ernest H.; PENIWATI, Kirti. Aggregating individual judgments and priorities with the Analytic Hierarchy Process. European Journal of Operational Research, v. 108, n. 1, p. 165-169, 1998.',
            keywords: ['aij', 'aip', 'agregação', 'grupo', 'julgamentos', 'prioridades', 'média geométrica', 'média aritmética', 'forman', 'peniwati'],
            abstract: 'Artigo clássico que estabelece as bases teóricas e matemáticas para a escolha entre AIJ (Aggregation of Individual Judgments) e AIP (Aggregation of Individual Priorities) sob a ótica da reciprocidade e sinergia do grupo.'
        },
        {
            id: 'saaty2008',
            citation: 'SAATY, Thomas L. Decision making with the Analytic Hierarchy Process. International Journal of Services Sciences, v. 1, n. 1, p. 83-98, 2008.',
            keywords: ['aplicações', 'processo decisório', 'saude', 'empresa', 'governo', 'resumo', 'tutorial'],
            abstract: 'Um guia prático sobre como aplicar o AHP em diversos problemas reais, revisando os axiomas teóricos e a modelagem hierárquica.'
        },
        {
            id: 'ishizaka2011',
            citation: 'ISHIZAKA, Alessio; LABIB, Ashraf. Review of the main developments in the Analytic Hierarchy Process. Expert Systems with Applications, v. 38, n. 11, p. 14336-14345, 2011.',
            keywords: ['cr', 'ci', 'consistência', 'limitações', 'crítica', 'autovalor', 'revisão', 'desenvolvimento'],
            abstract: 'Uma revisão crítica dos desenvolvimentos no AHP, cobrando consistência matemática e analisando alternativas de cálculo e a recepção do método no mercado.'
        },
        {
            id: 'topsis_ref',
            citation: 'HWANG, Ching-Lai; YOON, Kwangsun. Multiple Attribute Decision Making: Methods and Applications. Berlin: Springer-Verlag, 1981.',
            keywords: ['topsis', 'mcdm', 'distância', 'multicritério', 'comparação', 'hwang', 'yoon'],
            abstract: 'Livro de fundação do método TOPSIS (Technique for Order of Preference by Similarity to Ideal Solution) comparado à metodologia clássica.'
        }
    ];

    /**
     * Encontra referências bibliográficas relevantes baseado na consulta do usuário.
     * @param {string} query - A mensagem do usuário ou palavras-chave.
     * @returns {Array<string>} Lista de citações relevantes formatadas.
     */
    function getRelevantCitations(query) {
        const cleaned = query.toLowerCase();
        const results = [];

        academicReferences.forEach(ref => {
            let matches = false;
            // Se bater alguma palavra-chave
            ref.keywords.forEach(kw => {
                if (cleaned.includes(kw)) {
                    matches = true;
                }
            });

            if (matches) {
                results.push(ref.citation);
            }
        });

        // Retorna até 2 referências relevantes para não sobrecarregar
        return results.slice(0, 2);
    }

    window.AHPReferences = {
        references: academicReferences,
        getRelevantCitations
    };
})();
