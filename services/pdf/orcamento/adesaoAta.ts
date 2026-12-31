import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { OrcamentoData } from '../../../types';
import { formatDate, setDefaultFont, drawFormattedSignature, formatValue, drawInstitutionalHeader, drawInstitutionalFooter, createJustifiedCellHooks, createCheckboxCellHooks, isSoPesquisaDireta, fornecedorDoItem, textoFornecedor } from '../pdfUtils';
import { PAGE_WIDTH, PAGE_HEIGHT, MARGIN_LEFT, MARGIN_RIGHT, MARGIN_TOP, MARGIN_BOTTOM } from '../pdfConstants';

const BLUE: [number, number, number] = [31, 78, 121];
const YELLOW: [number, number, number] = [252, 230, 157];
const GRAY: [number, number, number] = [240, 240, 240];
const LBLUE: [number, number, number] = [207, 226, 243];
const ZEBRA_BLUE: [number, number, number] = [244, 249, 255]; // Azul Clarinho para as zebras das tabelas
const USABLE_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const SAFE_BOTTOM_MARGIN = 32; // Rodapé institucional ocupa ~30mm (logo começa em PAGE_HEIGHT - 30)

const parseValueLocal = (value: string | number | undefined, tipoValor: 'moeda' | 'percentual' = 'moeda'): number | null => {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value === 'number') return value;
    let strVal = String(value).trim().replace(/[R$%\s]/g, '').replace(/[^\d,.-]/g, '');
    if (strVal.includes(',')) {
        strVal = strVal.replace(/\./g, '').replace(',', '.');
    } else if (strVal.includes('.')) {
        const parts = strVal.split('.');
        if (parts[parts.length - 1].length === 3) strVal = strVal.replace(/\./g, '');
    }
    const num = parseFloat(strVal);
    return isNaN(num) ? null : num;
};

const calculateEstimateLocal = (prices: (string | undefined)[], methodology: string, tipoValor: 'moeda' | 'percentual'): number => {
    const validPrices = prices.map(p => parseValueLocal(p, tipoValor)).filter((p): p is number => p !== null && (tipoValor === 'percentual' || p > 0));
    if (validPrices.length === 0) return 0;
    switch (methodology) {
        case 'menor': return Math.min(...validPrices);
        case 'mediana':
            const sorted = [...validPrices].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        case 'media':
        default: return validPrices.reduce((a, b) => a + b, 0) / validPrices.length;
    }
};

const nomesFontesCurto: Record<string, string> = {
    simas: 'SIMAS', nfe: 'Nota Fiscal', pncp: 'PNCP', siteEspecializado: 'Mídia Especializada',
    contratacaoSimilar: 'Contratação Similar', direta: 'Fornecedor', preco_ata_srp: 'Ata SRP'
};

export const generateOrcamentoAdesaoAtaPdf = (doc: jsPDF, data: OrcamentoData) => {
    let y = MARGIN_TOP;
    setDefaultFont(doc);
    const { willDrawCell: justifyWillDrawCell, didDrawCell: justifyDrawCell } = createJustifiedCellHooks(doc);
    const { willDrawCell: checkboxWillDrawCell, didDrawCell: checkboxDidDrawCell } = createCheckboxCellHooks(doc);
    const combinedWillDrawCell = (hookData: any) => { checkboxWillDrawCell(hookData); justifyWillDrawCell(hookData); };
    const combinedCheckboxJustifyDidDrawCell = (hookData: any) => { checkboxDidDrawCell(hookData); justifyDrawCell(hookData); };

    // Atualizado para respeitar a SAFE_BOTTOM_MARGIN
    const addPage = (h: number) => { if (y + h > PAGE_HEIGHT - SAFE_BOTTOM_MARGIN) { doc.addPage(); y = MARGIN_TOP; } };

    const drawHeader = (title: string, sub: string) => {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
        const lines = doc.splitTextToSize(title, USABLE_WIDTH - 4);
        const h = lines.length * 4 + (sub ? 5 : 0) + 6; 
        addPage(h + 10);
        doc.setFillColor(...BLUE); doc.rect(MARGIN_LEFT, y, USABLE_WIDTH, h, 'FD');
        
        const centerY = y + (h / 2);
        doc.setTextColor(255);
        if (sub) {
            const titleY = centerY - 1.5 - ((lines.length - 1) * 2);
            doc.text(lines, PAGE_WIDTH / 2, titleY, { align: 'center', baseline: 'middle' });
            doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
            doc.text(sub, PAGE_WIDTH / 2, centerY + 2.5 + ((lines.length - 1) * 2), { align: 'center', baseline: 'middle' });
        } else {
            const titleY = centerY - ((lines.length - 1) * 2);
            doc.text(lines, PAGE_WIDTH / 2, titleY, { align: 'center', baseline: 'middle' });
        }
        doc.setTextColor(0); y += h;
    };

    y = drawInstitutionalHeader(doc, data.setor || '', 'ORÇAMENTO ESTIMADO', `PAE n° ${data.pae || 'NNNN'}`);

    drawHeader('1 - DESCRIÇÃO DA CONTRATAÇÃO', '(art. 2º, I, do Decreto Estadual nº 2.734/2022)');
    const s1Body: any[] = data.itemGroups.map((g) => {
        return [
            { content: g.itemTR, styles: { fillColor: GRAY, halign: 'center', valign: 'middle' } },
            { content: (g as any).periodoContratacao ? `${g.descricao}\n(Período de contratação: ${(g as any).periodoContratacao})` : g.descricao, styles: { halign: 'justify' } }, g.codigoSimas || '-', g.unidade, g.quantidadeTotal
        ];
    });
    autoTable(doc, {
        startY: y, theme: 'grid', head: [['Item', 'Descrição', 'Código\nSIMAS', 'Und', 'Qtd']], body: s1Body,
        headStyles: { fillColor: YELLOW, textColor: 0, fontStyle: 'bold', halign: 'center' },
        styles: { fontSize: 8, cellPadding: 1.5, lineColor: 0, lineWidth: 0.1, halign: 'center', valign: 'middle' },
        alternateRowStyles: { fillColor: ZEBRA_BLUE },
        columnStyles: { 0: { cellWidth: 15 }, 2: { minCellWidth: 28 }, 3: { minCellWidth: 19 }, 4: { minCellWidth: 32 } }, margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN },
        rowPageBreak: 'avoid',
        willDrawCell: justifyWillDrawCell,
        didDrawCell: justifyDrawCell
    });
    y = (doc as any).lastAutoTable.finalY + 8;

    drawHeader('2 - FONTES CONSULTADAS PARA A PESQUISA DE PREÇO', '(art. 2º, III, e art. 4º do Decreto Estadual nº 2.734/2022)');
    const fMap = [
        ['simas', 'SIMAS (banco referencial de preço).'], ['nfe', 'Base nacional de notas fiscais eletrônicas.'],
        ['pncp', 'Portal Nacional de Compras Públicas (PNCP).'], ['siteEspecializado', 'Mídia especializada.'],
        ['contratacaoSimilar', 'Contratações similares feitas pela administração pública.'], ['direta', 'Pesquisa direta com fornecedores.']
    ];
    y += 4;
    fMap.forEach((f, i) => {
        const isR = i % 2 !== 0; const cx = MARGIN_LEFT + (isR ? USABLE_WIDTH / 2 : 0); const cy = y + Math.floor(i / 2) * 6;
        doc.setDrawColor(0);
        if (data.fontesPesquisa.includes(f[0])) {
            doc.setFillColor(0, 0, 0);
            doc.rect(cx, cy - 3, 4, 4, 'FD');
        } else {
            doc.rect(cx, cy - 3, 4, 4, 'S');
        }
        doc.setFontSize(9); doc.text(f[1], cx + 5, cy);
    });
    y += 22;

    drawHeader('3 - JUSTIFICATIVA DA AUSÊNCIA DE PESQUISA DE PREÇO NO SIMAS, PORTAL NACIONAL DE\nCOMPRAS PÚBLICAS OU EM CONTRATAÇÕES SIMILARES', '(art. 4°, §1°, do Decreto Estadual nº 2.734/2022)');
    autoTable(doc, { startY: y, body: [[{ content: (isSoPesquisaDireta(data.fontesPesquisa) ? data.justificativaAusenciaFonte?.trim() : '') || 'Não se aplica.', styles: { halign: 'justify' } }]], theme: 'grid', styles: { fontSize: 9, lineColor: 0, lineWidth: 0.1 }, margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN }, rowPageBreak: 'avoid', willDrawCell: justifyWillDrawCell, didDrawCell: justifyDrawCell });
    y = (doc as any).lastAutoTable.finalY + 8;

    drawHeader('4 - JUSTIFICATIVAS DA PESQUISA DIRETA COM FORNECEDORES', '(art. 2º, VIII, e art. 4º, V e §2º, do Decreto Estadual nº 2.734/2022)');
    const isDir = data.fontesPesquisa.includes('direta');
    const boxDirSim = isDir ? '[ X ]' : '[   ]';
    const boxDirNao = !isDir ? '[ X ]' : '[   ]';

    const s4b: any[] = [[
        { content: '4.1 - É CABÍVEL A UTILIZAÇÃO DA\nPESQUISA DIRETA COM FORNECEDORES?', styles: { halign: 'left' } },
        { content: `${boxDirSim} Sim\n${boxDirNao} Não`, styles: { halign: 'center' } },
        { content: `Justificativa: ${isSoPesquisaDireta(data.fontesPesquisa) ? (data.justificativaPesquisaDireta || 'Não se aplica.') : 'Não se aplica.'}`, styles: { halign: 'justify' } }
    ]];
    if (isSoPesquisaDireta(data.fontesPesquisa) && data.fornecedoresDiretos?.length) {
        data.fornecedoresDiretos.forEach((f, i) => {
            const row: any[] = [
                { content: f.nome, styles: { halign: 'center' } },
                { content: `Justificativa: ${f.justificativa?.trim() || 'Não informada.'}`, styles: { halign: 'justify' } }
            ];
            if (i === 0) row.unshift({ content: '4.2 – QUAIS AS RAZÕES DA ESCOLHA DOS FORNECEDORES COTADOS?', rowSpan: data.fornecedoresDiretos.length });
            s4b.push(row);
        });
        data.fornecedoresDiretos.forEach((f, i) => {
            const boxReqSim = f.requisitos === 'sim' ? '[ X ]' : '[   ]';
            const boxReqNao = f.requisitos === 'nao' ? '[ X ]' : '[   ]';
            const row: any[] = [
                { content: f.nome, styles: { halign: 'center' } },
                { content: `${boxReqSim} Sim\n${boxReqNao} Não`, styles: { halign: 'center' } }
            ];
            if (i === 0) row.unshift({ content: '4.3 - AS PROPOSTAS FORMAIS CONTÊM OS REQUISITOS?', rowSpan: data.fornecedoresDiretos.length });
            s4b.push(row);
        });
    }
    autoTable(doc, { startY: y, body: s4b, theme: 'grid', styles: { fontSize: 8, valign: 'middle', lineColor: 0, lineWidth: 0.1 }, alternateRowStyles: { fillColor: ZEBRA_BLUE }, columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 45 } }, margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN }, rowPageBreak: 'avoid', willDrawCell: combinedWillDrawCell, didDrawCell: combinedCheckboxJustifyDidDrawCell });
    y = (doc as any).lastAutoTable.finalY + 8;

    drawHeader('5 - METODOLOGIA DA ESTIMATIVA DE PREÇO', '(art. 2º, V, e art. 5º do Decreto Estadual nº 2.734/2022)');
    const met = data.metodologia || 'media';
    const bMenor = met === 'menor' ? '[ X ]' : '[   ]';
    const bMedia = met === 'media' ? '[ X ]' : '[   ]';
    const bMediana = met === 'mediana' ? '[ X ]' : '[   ]';
    
    autoTable(doc, {
        startY: y, theme: 'grid', margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN }, styles: { fontSize: 9, halign: 'center', lineColor: 0, lineWidth: 0.1 },
        body: [[
            { content: `${bMenor} Menor preço\n(mercado restrito)`, styles: { fontStyle: met === 'menor' ? 'bold' : 'normal' } },
            { content: `${bMedia} Média\n(preços semelhantes)`, styles: { fontStyle: met === 'media' ? 'bold' : 'normal' } },
            { content: `${bMediana} Mediana\n(preços com grande variação)`, styles: { fontStyle: met === 'mediana' ? 'bold' : 'normal' } }
        ]],
        willDrawCell: checkboxWillDrawCell,
        didDrawCell: checkboxDidDrawCell
    });
    y = (doc as any).lastAutoTable.finalY + 8;

    drawHeader('6 - RESULTADO DA PESQUISA', '(art. 2º, IV, VI e VII, do Decreto Estadual nº 2.734/2022)');
    
    const precosValidosTodos = data.itemGroups.map(g => (data.precosEncontrados[g.id] || []).filter(x => data.precosIncluidos[x.id] !== false));
    const maxPrecos = Math.max(...precosValidosTodos.map(p => p.length), 1);

    const s6b: any[] = [];
    data.itemGroups.forEach(g => {
        const p = (data.precosEncontrados[g.id] || []).filter(x => data.precosIncluidos[x.id] !== false);
        const row: any[] = [{ content: g.itemTR, styles: { halign: 'center', valign: 'middle' } }];

        if (p.length === 0) {
            row.push({ content: 'Nenhum preço inserido.', colSpan: maxPrecos, styles: { halign: 'center', fontStyle: 'italic', valign: 'middle' } });
        } else {
            for (let i = 0; i < maxPrecos; i++) {
                if (p[i]) {
                    const sourceName = nomesFontesCurto[p[i].source] || p[i].source;
                    row.push({ content: `${formatValue(p[i].value, g.tipoValor)}\n(${sourceName})`, styles: { halign: 'center', valign: 'middle' } });
                } else {
                    row.push({ content: '-', styles: { halign: 'center', valign: 'middle' } });
                }
            }
        }
        s6b.push(row);
    });

    autoTable(doc, { 
        startY: y, 
        head: [[{ content: 'Item', styles: { halign: 'center', valign: 'middle' } }, { content: 'Preços Encontrados', colSpan: maxPrecos, styles: { halign: 'center' } }]], 
        body: s6b, 
        theme: 'grid', 
        headStyles: { fillColor: YELLOW, textColor: 0, halign: 'center' }, 
        styles: { fontSize: 8, lineColor: 0, lineWidth: 0.1, halign: 'center' }, 
        alternateRowStyles: { fillColor: ZEBRA_BLUE },
        margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN },
        columnStyles: { 0: { cellWidth: 15 } }
    });
    y = (doc as any).lastAutoTable.finalY;

    const desc = data.houveDescarte;
    const bDescSim = desc === 'sim' ? '[ X ]' : '[   ]';
    const bDescNao = desc === 'nao' ? '[ X ]' : '[   ]';

    autoTable(doc, {
        startY: y, theme: 'grid', margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN }, styles: { fontSize: 8, valign: 'middle', lineColor: 0, lineWidth: 0.1 },
        body: [[
            { content: 'HOUVE DESCARTE DE\nPREÇO?', styles: { fillColor: LBLUE, fontStyle: 'bold', halign: 'center', cellWidth: 40 } },
            { content: `${bDescSim} Sim.\n${bDescNao} Não.`, styles: { cellWidth: 30, halign: 'center' } },
            { content: `Justificativa: ${desc === 'sim' ? data.justificativaDescarte : 'Não se aplica.'}`, styles: { halign: 'justify' } }
        ]],
        rowPageBreak: 'avoid',
        willDrawCell: combinedWillDrawCell,
        didDrawCell: combinedCheckboxJustifyDidDrawCell
    });
    y = (doc as any).lastAutoTable.finalY + 12;

    addPage(40);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    
    const numAta = data.numeroAta || 'NNN';
    const anoAta = data.anoAta || 'AAAA';
    const orgaoAta = data.orgaoAta || 'ÓRGÃO';
    const ufAta = data.estadoAta || 'UF';
    doc.text(`QUADRO COMPARATIVO DE PREÇOS (ADESÃO À ARP ${numAta}/${anoAta} - ${orgaoAta}/${ufAta})`, PAGE_WIDTH / 2, y, { align: 'center' }); y += 6;

    let metLabel = 'Média';
    if (met === 'menor') metLabel = 'Menor Preço';
    if (met === 'mediana') metLabel = 'Mediana';

    // Coluna "Fornecedor / CNPJ" (do item, ou o padrão da ata) quando houver fornecedor informado.
    const temFornecedor = data.itemGroups.some(g => { const f = fornecedorDoItem(data, g); return f.nome || f.cnpj; });
    const oF = temFornecedor ? 1 : 0;
    const itensAdotados = new Map<string, number>(); 

    const qcb: any[] = [];
    data.itemGroups.forEach(g => {
        const pValidos = (data.precosEncontrados[g.id] || []).filter(x => data.precosIncluidos[x.id] !== false);
        const pMercado = pValidos.filter(x => x.source !== 'preco_ata_srp');
        const pAta = pValidos.find(x => x.source === 'preco_ata_srp');

        const valMercado = calculateEstimateLocal(pMercado.map(x => x.value), met, g.tipoValor || 'moeda');
        const valAta = pAta ? parseValueLocal(pAta.value, g.tipoValor || 'moeda') || 0 : 0;
        
        let adotado = 0;
        const adotouAta = !!g.adotarPrecoAta && valAta > 0;
        if (adotouAta) adotado = valAta; // escolha do usuário: preço da ARP, mesmo que maior que o de mercado
        else if (valMercado > 0 && valAta > 0) adotado = Math.min(valMercado, valAta);
        else if (valAta > 0) adotado = valAta;
        else adotado = valMercado;

        itensAdotados.set(g.id, adotado);

        qcb.push([
            { content: g.itemTR, styles: { halign: 'center' } },
            { content: g.descricao, styles: { halign: 'justify' } },
            ...(temFornecedor ? [{ content: textoFornecedor(fornecedorDoItem(data, g)), styles: { halign: 'center' } }] : []),
            { content: valMercado > 0 ? formatValue(valMercado, g.tipoValor) : '-', styles: { halign: 'center' } },
            { content: valAta > 0 ? formatValue(valAta, g.tipoValor) : '-', styles: { halign: 'center' } },
            { content: formatValue(adotado, g.tipoValor) + (adotouAta && valMercado > 0 && valAta > valMercado ? '\n(Preço da ARP)' : ''), styles: { halign: 'center', fontStyle: 'bold' } }
        ]);
    });

    autoTable(doc, {
        startY: y,
        head: [temFornecedor
            ? ['Item', 'Descrição', 'Fornecedor / CNPJ', `Valor de Mercado (${metLabel})`, 'Preço da Ata', 'Preço Adotado']
            : ['Item', 'Descrição', `Valor de Mercado (${metLabel})`, 'Preço da Ata', 'Preço Adotado']],
        body: qcb,
        theme: 'grid',
        headStyles: { fillColor: YELLOW, textColor: 0, halign: 'center', valign: 'middle' },
        alternateRowStyles: { fillColor: ZEBRA_BLUE },
        styles: { fontSize: 8, valign: 'middle', lineColor: 0, lineWidth: 0.1 },
        columnStyles: temFornecedor
            ? { 0: { cellWidth: 12 }, 2: { cellWidth: 36 }, 3: { minCellWidth: 28 }, 4: { minCellWidth: 26 }, 5: { minCellWidth: 26 } }
            : { 0: { cellWidth: 12 }, 2: { minCellWidth: 35 }, 3: { minCellWidth: 32 }, 4: { minCellWidth: 32 } },
        margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN },
        rowPageBreak: 'avoid',
        willDrawCell: justifyWillDrawCell,
        didDrawCell: justifyDrawCell
    });
    y = (doc as any).lastAutoTable.finalY + 12;

    addPage(40);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text('PREÇO ESTIMADO DA ADESÃO', PAGE_WIDTH / 2, y, { align: 'center' }); y += 6;
    
    // CORREÇÃO: acumulador do total em centavos (inteiro) para evitar
    // erros de ponto flutuante na soma de múltiplas parcelas.
    let totalCentavos = 0;
    let totalMensalCentavos = 0;
    const fb: any[] = [];
    // Período de contratação por item (ex.: "12 meses" -> 12; vazio -> 1).
    const getPeriodMultiplier = (g: any): number => {
        const m = String(g.periodoContratacao || '').match(/\d+/);
        return m ? parseInt(m[0], 10) : 1;
    };
    const temPeriodoValido = data.itemGroups.some(g => String((g as any).periodoContratacao || '').trim() !== '');
    const stringPeriodoGlobal = String(((data.itemGroups.find(g => (g as any).periodoContratacao) as any)?.periodoContratacao) || '');
    // Itens com períodos diferentes (ou parte deles sem período): o total final não cita um único prazo.
    const periodosDistintos = new Set(data.itemGroups.map(g => String((g as any).periodoContratacao || '').trim().toLowerCase())).size > 1;
    data.itemGroups.forEach(g => {
        const adotadoFinal = itensAdotados.get(g.id) || 0;
        
        // CORREÇÃO PRINCIPAL: arredondar valor unitário para 2 casas
        // decimais ANTES de qualquer multiplicação.
        const adotadoArredondado = Math.round(adotadoFinal * 100) / 100;
        const qtdTotal = Number(g.quantidadeTotal) || 0;
        const t = Math.round(adotadoArredondado * qtdTotal * 100) / 100;
        
        // Total no período = valor do item x período (1 quando o item não tem período).
        const tPeriodo = Math.round(t * getPeriodMultiplier(g) * 100) / 100;

        // Acumula em centavos para evitar drift de ponto flutuante
        totalMensalCentavos += Math.round(t * 100);
        totalCentavos += Math.round((temPeriodoValido ? tPeriodo : t) * 100);
        
        fb.push([
            { content: g.itemTR, styles: { fillColor: GRAY, halign: 'center' } },
            { content: g.descricao, styles: { halign: 'justify' } },
            ...(temFornecedor ? [textoFornecedor(fornecedorDoItem(data, g))] : []),
            formatValue(adotadoArredondado, g.tipoValor),
            qtdTotal,
            formatValue(t, g.tipoValor),
            ...(temPeriodoValido ? [String((g as any).periodoContratacao || '').trim() || '-', formatValue(tPeriodo, g.tipoValor)] : [])
        ]);
    });

    // Converte centavos de volta para reais com precisão exata
    const total = totalCentavos / 100;

    if (temPeriodoValido) {
        fb.push([
            { content: 'TOTAL MENSAL', colSpan: 4 + oF, styles: { halign: 'right', fontStyle: 'bold', fillColor: ZEBRA_BLUE } },
            { content: formatValue(totalMensalCentavos / 100, 'moeda'), styles: { fontStyle: 'bold', fillColor: ZEBRA_BLUE } },
            { content: '', colSpan: 2, styles: { fillColor: ZEBRA_BLUE } }
        ]);
        fb.push([
            { content: periodosDistintos ? 'TOTAL GLOBAL' : `TOTAL PARA O PERÍODO (${stringPeriodoGlobal})`, colSpan: 6 + oF, styles: { halign: 'right', fontStyle: 'bold', fillColor: YELLOW } },
            { content: formatValue(total, 'moeda'), styles: { fontStyle: 'bold', fillColor: YELLOW } }
        ]);
    } else {
        fb.push([{ content: 'TOTAL', colSpan: 4 + oF, styles: { halign: 'right', fontStyle: 'bold', fillColor: YELLOW } }, { content: formatValue(total, 'moeda'), styles: { fontStyle: 'bold', fillColor: YELLOW } }])
    };

    autoTable(doc, {
        startY: y, head: [[...(['Item', 'Descrição'] as string[]), ...(temFornecedor ? ['Fornecedor / CNPJ'] : []), ...(temPeriodoValido ? ['Valor Unit.', 'Qtd', 'Valor Mensal', 'Período', 'Total no Período'] : ['Valor Unit.', 'Qtd', 'Total'])]], body: fb, theme: 'grid',
        headStyles: { fillColor: YELLOW, textColor: 0, halign: 'center' }, styles: { fontSize: 8, halign: 'center', valign: 'middle', lineColor: 0, lineWidth: 0.1 },
        alternateRowStyles: { fillColor: ZEBRA_BLUE },
        columnStyles: (temPeriodoValido
            ? { 0: { cellWidth: 12 }, [2 + oF]: { minCellWidth: 24 }, [4 + oF]: { minCellWidth: 26 }, [5 + oF]: { cellWidth: 20 }, [6 + oF]: { minCellWidth: 28 }, ...(temFornecedor ? { 2: { cellWidth: 34 } } : {}) }
            : { 0: { cellWidth: 15 }, ...(temFornecedor ? { 2: { cellWidth: 36 } } : {}) }), margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT, bottom: SAFE_BOTTOM_MARGIN },
        rowPageBreak: 'avoid',
        willDrawCell: justifyWillDrawCell,
        didDrawCell: justifyDrawCell
    });
    y = (doc as any).lastAutoTable.finalY + 10;

    // Mantém o espaçamento "ideal" de sempre quando cabe; se não couber na
    // página atual, tenta um espaçamento mais compacto (ainda legível)
    // antes de desistir e pular pra uma página nova — assim a folga que
    // sobra no fim da página anterior não é jogada fora à toa, e a
    // data e a(s) assinatura(s) continuam sempre juntas.
    const hasSig2 = !!data.assinante2Nome;
    // Mínimo de 24 mm acima de cada linha de assinatura (34 mm entre assinantes, contando o bloco do nome), para caber uma assinatura digital.
    const idealGapAfterDate = 30, compactGapAfterDate = 24;
    const idealGapEntreAssinantes = 40, compactGapEntreAssinantes = 34;
    const sigLineHeight = 15;
    const idealHeight = idealGapAfterDate + sigLineHeight + (hasSig2 ? idealGapEntreAssinantes + sigLineHeight : 0);
    const compactHeight = compactGapAfterDate + sigLineHeight + (hasSig2 ? compactGapEntreAssinantes + sigLineHeight : 0);
    const remaining = (PAGE_HEIGHT - SAFE_BOTTOM_MARGIN) - y;

    let gapAfterDate = idealGapAfterDate;
    let gapEntreAssinantes = idealGapEntreAssinantes;
    if (remaining < idealHeight) {
        if (remaining >= compactHeight) {
            gapAfterDate = compactGapAfterDate;
            gapEntreAssinantes = compactGapEntreAssinantes;
        } else {
            doc.addPage();
            y = MARGIN_TOP;
        }
    }

    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text(`${data.cidade || 'Belém'} (PA), ${formatDate(data.data)}.`, PAGE_WIDTH - MARGIN_RIGHT, y, { align: 'right' });

    const sigX = PAGE_WIDTH / 2;

    y += gapAfterDate;
    drawFormattedSignature(doc, data.assinante1Nome, data.assinante1NomeGuerra, data.assinante1Cargo, data.assinante1Funcao, sigX, y, !!data.assinadoPae);

    if (data.assinante2Nome) {
        y += gapEntreAssinantes;
        drawFormattedSignature(doc, data.assinante2Nome, data.assinante2NomeGuerra, data.assinante2Cargo, data.assinante2Funcao, sigX, y, !!data.assinadoPae);
    }

    // CARIMBO DE RODAPÉ APENAS NA ÚLTIMA PÁGINA COM NUMERAÇÃO EM TODAS
    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        if (i === totalPages) {
            drawInstitutionalFooter(doc, data.setor || '', i, totalPages);
        } else {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.text(`Página ${i} de ${totalPages}`, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 10, { align: 'right' });
        }
    }
};