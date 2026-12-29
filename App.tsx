import React, { useState, useMemo, useEffect, useRef } from 'react';
import { DocumentType, DfdData, EtpData, RiscoData, OrcamentoData, TrBensData, TrServicosData, ControlePeca } from './types';
import { generatePdf } from './services/pdfGenerator';
import { DfdForm } from './components/DfdForm';
import { EtpForm } from './components/EtpForm';
import { RiscoForm } from './components/RiscoForm';
import { OrcamentoForm } from './components/OrcamentoForm';
import { TrBensForm } from './components/TrBensForm';
import { TrServicosForm } from './components/TrServicosForm';
import { RegistrarPecaModal } from './components/RegistrarPecaModal';
import { CatalogoPecas } from './components/CatalogoPecas';
import { aplicarControleAosDados } from './services/controlePeca';
import { useFormWithHistory } from './hooks/useFormWithHistory';
import { logoCBMPABase64 } from './assets/logoBase64';

// Gera um `id` novo e garantidamente único pra cada item de uma lista vinda de
// um arquivo JSON importado. É necessário porque os formulários identificam
// qual item editar comparando o campo `id` (ex.: handleItemChange em
// EtpForm.tsx e TrBensForm.tsx faz `item.id === id`) — se o JSON importado
// trouxer itens sem `id` (fica `undefined` em todos) ou com o mesmo `id`
// repetido, essa comparação vira verdadeira para MAIS DE UM item ao mesmo
// tempo, e editar um item acaba editando todos os outros junto.
// Combinamos o timestamp da importação com o índice do item na lista: o
// timestamp sozinho não bastaria, porque todos os itens são processados no
// mesmo instante (mesmo `Date.now()`), mas o índice nunca se repete dentro
// da mesma lista.
const regenerateIds = <T extends { id?: string }>(list: T[] | undefined): T[] | undefined => {
    if (!Array.isArray(list)) return list;
    const importTimestamp = Date.now();
    return list.map((item, index) => ({ ...item, id: `${importTimestamp}-${index}` }));
};

const today = new Date().toISOString().split('T')[0];

const initialSignatory = {
  cidade: 'Belém',
  data: today,
  nome: '',
  nomeGuerra: '',
  cargo: '',
  funcao: '',
};

const initialDfdState: DfdData = {
  ...initialSignatory,
  setor: '',
  numeroMemo: '',
  ano: new Date().getFullYear().toString(),
  unidade: '',
  problema: '',
  quantitativo: '',
  prazo: today,
  justificativaPrazo: '',
  statusPCA: '',
};

const initialEtpState: EtpData = {
  ...initialSignatory,
  setor: '',
  numero: '',
  ano: new Date().getFullYear().toString(),
  pae: '',
  necessidade: '',
  fontesPesquisa: [],
  fonteOutro: '',
  justificativaTecnica: '',
  restricaoFornecedores: '',
  tipoObjeto: [],
  natureza: '',
  monopolio: '',
  vigencia: '',
  vigenciaOutroNum: '',
  vigenciaOutroTipo: 'dias',
  prorrogacao: '',
  transicao: '',
  transicaoContrato: '',
  transicaoPrazo: '',
  padraoQualidade: [],
  sustentabilidade: [],
  sustentabilidadeOutro: '',
  prioridadeLeiTipo: '',
  prioridadeLeiJustificativa: '',
  treinamento: '',
  solucaoContratacao: '',
  garantiaContratual: '',
  garantiaOutroNum: '',
  garantiaOutroTipo: 'dias',
  assistenciaTecnica: '',
  justificativaAssistenciaTecnica: '',
  manutencao: '',
  metodoQuantitativo: [],
  metodoOutro: '',
  descricaoQuantitativo: '',
  itens: [],
  meiosPesquisa: [],
  meiosPesquisaOutro: '',
  parcelamento: '',
  motivosNaoParcelamento: [],
  motivosNaoParcelamentoOutro: '',
  contratacoesCorrelatas: '',
  contratacoesCorrelatasEspecificar: '',
  previsaoPCA: '',
  itemPCA: '',
  justificativaPCA: '',
  beneficios: [],
  beneficiosOutro: '',
  pendencias: '',
  pendenciasEspecificar: '',
  pendenciasResponsaveis: '',
  impactoAmbiental: '',
  impactos: '',
  medidasMitigacao: '',
  viabilidade: '',
};

const initialRiscoState: RiscoData = {
    ...initialSignatory,
    pae: '',
    riscos: []
};

const initialOrcamentoState: OrcamentoData = {
    setor: '',
    cidade: 'Belém',
    data: today,
    pae: '',
    tipoOrcamento: 'licitacao',
    numeroAta: '',
    anoAta: '2024',
    orgaoAta: '',
    estadoAta: '',
    participacaoAta: 'propria',
    fornecedorAta: '',
    cnpjFornecedorAta: '',
    modalidadeLicitacao: 'pregao_eletronico_comum',
    tipoObjetoOrcamento: 'bem_divisivel',
    itemGroups: [],
    fontesPesquisa: ['direta'], 
    justificativaAusenciaFonte: '',
    justificativaPesquisaDireta: '',
    fornecedoresDiretos: [],
    metodologia: '',
    precosEncontrados: {},
    precosIncluidos: {},
    houveDescarte: 'nao',
    justificativaDescarte: '',
    objetoAditivo: '',
    aditivoTempo: '',
    aditivoTempoQuantidade: '',
    aditivoTempoUnidade: 'meses',
    assinante1Nome: '',
    assinante1NomeGuerra: '',
    assinante1Cargo: '',
    assinante1Funcao: '',
    assinante2Nome: '',
    assinante2NomeGuerra: '',
    assinante2Cargo: '',
    assinante2Funcao: '',
    // NOVO: Campos para Credenciamento
    tabelaConsup: [],
    numeroResolucao: '484/2024',
    dataResolucao: '2024-01-24',
};

const initialTrBensState: TrBensData = {
    ...initialSignatory,
    pae: '',
    setor: '',
    itens: [],
    justificativaAgrupamento: '',
    motivoContratacao: '',
    naturezaBem: '',
    provaQualidade: '',
    justificativaProvaQualidade: '',
    amostra: '',
    amostraPrazo: '03 (três)',
    amostraPrazoRetirada: '05 (cinco)',
    justificativaAmostra: '',
    garantiaBem: '',
    garantiaBemMeses: '',
    garantiaItens: '',
    garantiaPeriodos: [],
    assistenciaTecnica: 'nao',
    assistenciaTecnicaItens: '',
    assistenciaTecnicaMeses: '',
    assistenciaTecnicaModo: '',
    formaContratacao: [],
    inexigibilidadeInciso: '',
    dispensaInciso: '',
    fundamentoLegal: '',
    criterioJulgamento: '',
    orcamentoSigiloso: '',
    justificativaOrcamentoSigiloso: '',
    criterioAceitabilidade: 'A proposta deve observar os valores unitários e global máximos aceitáveis conforme planilha de composição de preços do orçamento estimado. Para fins de verificação da compatibilidade entre o objeto ofertado e o pretendido, deverão ser encaminhados pelo licitante documentos que contenham as características do material ofertado, tais como marca, modelo, tipo, fabricante e procedência, conforme cada caso, além de outras informações pertinentes, a exemplo de catálogos, folhetos ou folders.',
    participacaoME: '',
    participacaoMEItens: '',
    itensParticipacaoExclusiva: '',
    itensParticipacaoExclusivaDesc: '',
    habilitacaoJuridica: [],
    habilitacaoFiscal: [],
    qualificacaoEconomica: [],
    habilitacaoTecnicaExigida: '',
    habilitacaoTecnicaQual: '',
    habilitacaoTecnicaPorque: '',
    qualificacoesTecnicas: [],
    qualificacoesTecnicasJustificativas: {},
    criterioSustentabilidade: '',
    criterioSustentabilidadeDesc: '',
    riscosAssumidos: '',
    riscosAssumidosDesc: '',
    participacaoConsorcio: '',
    participacaoConsorcioJustificativa: '',
    participacaoConsorcioPercentual: '10',
    subcontratacao: '',
    subcontratacaoOpcao: '',
    subcontratacaoDetalhes: '',
    formaEntregaTipo: '',
    entregaParcelasX: '',
    entregaParcelasY: '',
    entregaParcelasZ: '',
    localEntrega: '',
    prazoValidadePereciveis: '',
    prazoContrato: '',
    possibilidadeProrrogacao: '',
    pagamentoMeio: '',
    pagamentoOnde: '',
    pagamentoPrazoDias: '30 (trinta)',
    pagamentoRegularidade: `1- Por consulta ao SICAF ou Cadastramento Unificado de Licitante.\nou\n2- Pela apresentação dos documentos constantes no art. 68 da Lei Federal nº 14.133/21, quando não for possível consultar aos sistemas oficiais.`,
    pagamentoOpcoes: ['ordem_bancaria', 'banpara', 'prazo_NF', 'regularidade'],
    garantiaContratoTipo: '',
    garantiaContratoPorcentagem: '',
    garantiaContratoJustificativa: '',
    garantiaContratoNaoHaJustificativa: '',
    reajusteIndice: '',
    reajusteMeses: '',
    reajusteMarco: '',
    formaEntrega: '',
    entregaParcelas: '',
    entregaPrimeira: '',
    entregaAviso: '',
    prazoValidade: '',
    reajustePeriodo: '',
    dadosOrcamentariosFuncional: '',
    dadosOrcamentariosElemento: '',
    dadosOrcamentariosFonte: '',
};

const initialTrServicosState: TrServicosData = {
    ...initialSignatory,
    pae: '',
    setor: '',
    naturezaServico: '',
    itens: [],
    justificativaAgrupamento: '',
    motivoContratacao: '',
    justificativaContinuado: '',
    periodicidadeExecucao: '',
    garantiaServico: '',
    garantiaServicoMeses: '',
    formaContratacao: [],
    inexigibilidadeInciso: '',
    dispensaInciso: '',
    criterioJulgamento: '',
    orcamentoSigiloso: '',
    justificativaOrcamentoSigiloso: '',
    criterioAceitabilidade: 'A proposta deve observar os valores unitários e global máximos aceitáveis conforme planilha de composição de preços do orçamento estimado.',
    participacaoME: '',
    participacaoMEItens: '',
    itensParticipacaoExclusiva: '',
    itensParticipacaoExclusivaDesc: '',
    habilitacaoJuridica: [],
    habilitacaoFiscal: [],
    qualificacaoEconomica: [],
    habilitacaoTecnicaExigida: '',
    habilitacaoTecnicaQual: '',
    habilitacaoTecnicaPorque: '',
    qualificacoesTecnicas: [],
    qualificacoesTecnicasJustificativas: {},
    criterioSustentabilidade: '',
    criterioSustentabilidadeDesc: '',
    riscosAssumidos: '',
    riscosAssumidosDesc: '',
    participacaoConsorcio: '',
    participacaoConsorcioJustificativa: '',
    participacaoConsorcioPercentual: '10',
    subcontratacao: '',
    subcontratacaoOpcao: '',
    subcontratacaoDetalhes: '',
    vistoria: '',
    vistoriaDataInicio: '',
    vistoriaDataFim: '',
    vistoriaHorarioInicio: '',
    vistoriaHorarioFim: '',
    formaPrestacao: '',
    localPrestacao: '',
    horarioPrestacaoInicio: '',
    horarioPrestacaoFim: '',
    prazoContrato: '',
    possibilidadeProrrogacao: '',
    prorrogacaoFundamento: '',
    pagamentoPrazoDias: '30 (trinta)',
    pagamentoOpcoes: ['ordem_bancaria', 'banpara', 'prazo_NF', 'regularidade'],
    pagamentoRegularidade: `1- Por consulta ao SICAF ou Cadastramento Unificado de Licitante.\nou\n2- Pela apresentação dos documentos constantes no art. 68 da Lei Federal nº 14.133/21, quando não for possível consultar aos sistemas oficiais.`,
    pagamentoPeriodicidade: '',
    garantiaContratoTipo: '',
    garantiaContratoPorcentagem: '',
    garantiaContratoJustificativa: '',
    garantiaContratoNaoHaJustificativa: '',
    reajusteHavera: 'nao',
    reajusteIndice: '',
    reajusteMeses: '',
    reajusteMarco: '',
    reajusteDataBase: '',
    dadosOrcamentariosFuncional: '',
    dadosOrcamentariosElemento: '',
    dadosOrcamentariosFonte: '',
};

const documentOptions = [
    { 
        type: DocumentType.DFD, 
        title: "DFD", 
        description: "Documento de Formalização da Demanda", 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path fillRule="evenodd" d="M7.502 6h7.128A3.375 3.375 0 0118 9.375v9.375a3 3 0 003-3V6.108c0-1.505-1.125-2.811-2.664-2.94a48.972 48.972 0 00-.673-.05A3 3 0 0015 1.5h-1.5a3 3 0 00-2.663 1.618c-.225.015-.45.032-.673.05C8.662 3.295 7.554 4.542 7.502 6zM13.5 1.5h-3c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125h3c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125z" clipRule="evenodd" /><path fillRule="evenodd" d="M3 9.375C3 8.339 3.84 7.5 4.875 7.5h9.75c1.036 0 1.875.84 1.875 1.875v11.25c0 1.035-.84 1.875-1.875 1.875H4.875A1.875 1.875 0 013 20.625V9.375zM6 12a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75H6.75a.75.75 0 01-.75-.75V12zm2.25 0a.75.75 0 01.75-.75h3.75a.75.75 0 010 1.5H9a.75.75 0 01-.75-.75zM6 15a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75H6.75a.75.75 0 01-.75-.75V15zm2.25 0a.75.75 0 01.75-.75h3.75a.75.75 0 010 1.5H9a.75.75 0 01-.75-.75zM6 18a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75H6.75a.75.75 0 01-.75-.75V18zm2.25 0a.75.75 0 01.75-.75h3.75a.75.75 0 010 1.5H9a.75.75 0 01-.75-.75z" clipRule="evenodd" /></svg>,
        iconBg: 'bg-gradient-to-br from-blue-500 to-blue-600',
        borderColor: 'border-blue-500',
        textColor: 'text-gray-800'
    },
    { 
        type: DocumentType.ETP, 
        title: "ETP", 
        description: "Estudo Técnico Preliminar", 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path d="M12 2.25a8.25 8.25 0 00-8.25 8.25c0 2.62.9 4.976 2.4 6.744C7.71 19.122 9.074 20.25 10.5 20.25h3c1.425 0 2.79-.9 4.35-2.756 1.5-1.768 2.4-4.124 2.4-6.744A8.25 8.25 0 0012 2.25z" /><path fillRule="evenodd" d="M10.5 21.75a1.5 1.5 0 003 0v-.75h-3v.75z" clipRule="evenodd" /></svg>,
        iconBg: 'bg-gradient-to-br from-orange-400 to-orange-500',
        borderColor: 'border-orange-400',
        textColor: 'text-gray-800'
    },
    { 
        type: DocumentType.ORCAMENTO, 
        title: "Orçamento", 
        description: "Orçamento Estimado (Pesquisa de Preço)", 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path fillRule="evenodd" d="M4.5 2.25A2.25 2.25 0 002.25 4.5v15a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 19.5v-15a2.25 2.25 0 00-2.25-2.25h-15zM7.5 7.5a.75.75 0 000 1.5h9a.75.75 0 000-1.5h-9zm0 4.5a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75H8.25a.75.75 0 01-.75-.75v-.008zm3.75-.75a.75.75 0 00-.75.75v.008c0 .414.336.75.75.75h.008a.75.75 0 00.75-.75v-.008a.75.75 0 00-.75-.75h-.008zm3 .75a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75h-.008a.75.75 0 01-.75-.75v-.008zM8.25 15a.75.75 0 00-.75.75v.008c0 .414.336.75.75.75h.008a.75.75 0 00.75-.75v-.008a.75.75 0 00-.75-.75H8.25zm3.75.75a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75h-.008a.75.75 0 01-.75-.75v-.008zm3 .75a.75.75 0 00-.75.75v.008c0 .414.336.75.75.75h.008a.75.75 0 00.75-.75v-.008a.75.75 0 00-.75-.75h-.008z" clipRule="evenodd" /></svg>,
        iconBg: 'bg-gradient-to-br from-emerald-400 to-emerald-500',
        borderColor: 'border-emerald-500',
        textColor: 'text-gray-800'
    },
    { 
        type: DocumentType.RISCO, 
        title: "Análise de Risco", 
        description: "Análise de Risco", 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" /></svg>,
        iconBg: 'bg-gradient-to-br from-rose-500 to-rose-600',
        borderColor: 'border-rose-500',
        textColor: 'text-gray-800'
    },
    { 
        type: DocumentType.TR_BENS, 
        title: "TR (Bens)", 
        description: "Termo de Referência (Bens)", 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path d="M3.375 3C2.339 3 1.5 3.84 1.5 4.875v.75c0 1.036.84 1.875 1.875 1.875h17.25c1.035 0 1.875-.84 1.875-1.875v-.75C22.5 3.839 21.66 3 20.625 3H3.375z" /><path fillRule="evenodd" d="M3.087 9l.54 9.17c.108 1.84 1.62 3.33 3.465 3.33h9.816c1.845 0 3.357-1.49 3.465-3.33L20.913 9H3.087zm4.547 4.5a.75.75 0 000 1.5h8.732a.75.75 0 000-1.5H7.634z" clipRule="evenodd" /></svg>,
        iconBg: 'bg-blue-900',
        borderColor: 'border-blue-900',
        textColor: 'text-gray-800'
    },
    { 
        type: DocumentType.TR_SERVICOS, 
        title: "TR (Serviços)", 
        description: "Termo de Referência (Serviços sem dedicação exclusiva)", 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8"><path d="M3.375 3C2.339 3 1.5 3.84 1.5 4.875v.75c0 1.036.84 1.875 1.875 1.875h17.25c1.035 0 1.875-.84 1.875-1.875v-.75C22.5 3.839 21.66 3 20.625 3H3.375z" /><path fillRule="evenodd" d="M3.087 9l.54 9.17c.108 1.84 1.62 3.33 3.465 3.33h9.816c1.845 0 3.357-1.49 3.465-3.33L20.913 9H3.087zm4.547 4.5a.75.75 0 000 1.5h8.732a.75.75 0 000-1.5H7.634z" clipRule="evenodd" /></svg>,
        iconBg: 'bg-teal-700',
        borderColor: 'border-teal-700',
        textColor: 'text-gray-800'
    }
];

const DocumentSelector: React.FC<{onSelect: (docType: DocumentType) => void}> = ({ onSelect }) => (
    <div className="text-center">
        <div className="mb-3">
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">Departamento Geral de Administração</p>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">Diretoria de Apoio Logístico</p>
        </div>
        <div className="mb-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-800 dark:text-gray-100 tracking-wide">Gerador de Documentos RLC</h1>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 font-medium tracking-wider mt-1">Sistema de Elaboração de Documentos de Contratação</p>
        </div>
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-1">Selecione o Tipo de Documento</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-5">Clique em uma das opções abaixo para começar a preencher o formulário correspondente.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documentOptions.map(doc => (
                <button
                    key={doc.type}
                    onClick={() => onSelect(doc.type)}
                    className={`flex items-center gap-3 p-4 bg-white dark:bg-slate-800 border-2 ${doc.borderColor} rounded-xl shadow-md hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group text-left`}
                >
                    <div className={`absolute -top-5 -right-5 w-16 h-16 rounded-full opacity-20 transition-transform group-hover:scale-150 ${doc.iconBg}`}></div>

                    <div className={`p-2 rounded-lg text-white shadow-md flex-shrink-0 ${doc.iconBg}`}>
                        {React.cloneElement(doc.icon, { className: 'w-6 h-6' })}
                    </div>
                    <div className="min-w-0">
                        <span className={`block font-bold text-base leading-tight ${doc.textColor} dark:text-gray-100`}>{doc.title}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400 font-medium leading-tight truncate">{doc.description}</span>
                    </div>
                </button>
            ))}
        </div>
    </div>
);

const Toast: React.FC<{
  message: string;
  type: 'success' | 'info' | 'error';
  onClose: () => void;
}> = ({ message, type, onClose }) => {
  const baseClasses = "fixed top-5 left-1/2 -translate-x-1/2 max-w-sm w-full p-4 rounded-lg shadow-lg flex items-center gap-3 animate-fade-in-down z-50";
  const typeClasses = {
    success: 'bg-green-100 border border-green-400 text-green-800 dark:bg-green-900/90 dark:border-green-600 dark:text-green-300',
    info: 'bg-blue-100 border border-blue-400 text-blue-800 dark:bg-blue-900/90 dark:border-blue-600 dark:text-blue-300',
    error: 'bg-red-100 border border-red-400 text-red-800 dark:bg-red-900/90 dark:border-red-600 dark:text-red-300',
  };
   const Icon = {
    success: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    info: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    error: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  };

  return (
    <div className={`${baseClasses} ${typeClasses[type]}`} role="alert">
      <div className="flex-shrink-0">{Icon[type]}</div>
      <div className="flex-grow font-medium">{message}</div>
      <button onClick={onClose} className="ml-auto -mx-1.5 -my-1.5 p-1.5 rounded-lg inline-flex h-8 w-8 hover:bg-black/10 dark:hover:bg-white/20">
        <span className="sr-only">Dismiss</span>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 11-1.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
      </button>
    </div>
  );
};

function App() {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch (e) { /* localStorage indisponível */ }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    } catch (e) { /* localStorage indisponível */ }
  }, [isDarkMode]);

  const [docType, setDocType] = useState<DocumentType>(DocumentType.NONE);
  const [dfdData, setDfdData, undoDfd, canUndoDfd, resetDfdData] = useFormWithHistory<DfdData>(initialDfdState);
  const [etpData, setEtpData, undoEtp, canUndoEtp, resetEtpData] = useFormWithHistory<EtpData>(initialEtpState);
  const [riscoData, setRiscoData, undoRisco, canUndoRisco, resetRiscoData] = useFormWithHistory<RiscoData>(initialRiscoState);
  const [orcamentoData, setOrcamentoData, undoOrcamento, canUndoOrcamento, resetOrcamentoData] = useFormWithHistory<OrcamentoData>(initialOrcamentoState);
  const [trBensData, setTrBensData, undoTrBens, canUndoTrBens, resetTrBensData] = useFormWithHistory<TrBensData>(initialTrBensState);
  const [trServicosData, setTrServicosData, undoTrServicos, canUndoTrServicos, resetTrServicosData] = useFormWithHistory<TrServicosData>(initialTrServicosState);
  const [registrarAberto, setRegistrarAberto] = useState(false);
  const [catalogoAberto, setCatalogoAberto] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  
  // Referência para o input de arquivo oculto
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (toast) {
        const timer = setTimeout(() => {
            setToast(null);
        }, toast.type === 'error' && toast.message.length > 80 ? 10000 : 4000); 
        return () => clearTimeout(timer);
    }
  }, [toast]);
  
  const { undo, canUndo } = useMemo(() => {
    switch (docType) {
        case DocumentType.DFD: return { undo: undoDfd, canUndo: canUndoDfd };
        case DocumentType.ETP: return { undo: undoEtp, canUndo: canUndoEtp };
        case DocumentType.RISCO: return { undo: undoRisco, canUndo: canUndoRisco };
        case DocumentType.ORCAMENTO: return { undo: undoOrcamento, canUndo: canUndoOrcamento };
        case DocumentType.TR_BENS: return { undo: undoTrBens, canUndo: canUndoTrBens };
        case DocumentType.TR_SERVICOS: return { undo: undoTrServicos, canUndo: canUndoTrServicos };
        default: return { undo: () => {}, canUndo: false };
    }
  }, [docType, canUndoDfd, undoDfd, canUndoEtp, undoEtp, canUndoRisco, undoRisco, canUndoOrcamento, undoOrcamento, canUndoTrBens, undoTrBens, canUndoTrServicos, undoTrServicos]);
  
  const currentDocInfo = useMemo(() => documentOptions.find(d => d.type === docType), [docType]);

  const clearForm = () => {
    if (window.confirm('Tem certeza que deseja limpar todos os campos? Esta ação não pode ser desfeita.')) {
      switch (docType) {
        case DocumentType.DFD: resetDfdData(initialDfdState); break;
        case DocumentType.ETP: resetEtpData(initialEtpState); break;
        case DocumentType.RISCO: resetRiscoData(initialRiscoState); break;
        case DocumentType.ORCAMENTO: resetOrcamentoData(initialOrcamentoState); break;
        case DocumentType.TR_BENS: resetTrBensData(initialTrBensState); break;
        case DocumentType.TR_SERVICOS: resetTrServicosData(initialTrServicosState); break;
      }
    }
  };

  // --- Funções de Exportação e Importação ---

  const exportData = () => {
    if (!docType || docType === DocumentType.NONE) {
        setToast({ message: 'Selecione um tipo de documento para exportar.', type: 'info' });
        return;
    }

    let dataToExport;
    switch(docType) {
        case DocumentType.DFD: dataToExport = dfdData; break;
        case DocumentType.ETP: dataToExport = etpData; break;
        case DocumentType.RISCO: dataToExport = riscoData; break;
        case DocumentType.ORCAMENTO: dataToExport = orcamentoData; break;
        case DocumentType.TR_BENS: dataToExport = trBensData; break;
        case DocumentType.TR_SERVICOS: dataToExport = trServicosData; break;
        default: return;
    }

    const exportObject = {
        type: docType,
        version: '1.0',
        createdAt: new Date().toISOString(),
        data: dataToExport
    };

    const jsonString = JSON.stringify(exportObject, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // Nome do arquivo: TIPO_DATA.json
    const dateStr = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `${docType.toUpperCase()}_CBMPA_${dateStr}.json`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setToast({ message: 'Arquivo exportado com sucesso! Verifique sua pasta de downloads.', type: 'success' });
  };

  const triggerImport = () => {
      if (fileInputRef.current) {
          fileInputRef.current.click();
      }
  };

  // Carrega no sistema um pacote no formato do arquivo .json exportado (usado ao importar arquivo e ao abrir do catálogo).
  const carregarPacote = (parsed: any) => {
    if (!parsed || !parsed.type || !parsed.data) {
      throw new Error('Formato de arquivo inválido. O arquivo deve ser um JSON gerado por este sistema.');
    }
    // Aceita variações de escrita do tipo (maiúsculas, hífen em vez de sublinhado).
    const tipoNormalizado = String(parsed.type).trim().toLowerCase().replace(/[\s-]+/g, '_');
    const tiposValidos = Object.values(DocumentType).filter(t => t !== DocumentType.NONE) as string[];
    if (!tiposValidos.includes(tipoNormalizado)) {
         throw new Error(`Tipo de documento desconhecido: ${parsed.type}. Tipos aceitos: ${tiposValidos.join(', ')}.`);
    }
    parsed.type = tipoNormalizado;
    if (typeof parsed.data !== 'object' || Array.isArray(parsed.data)) {
         throw new Error('O campo "data" do arquivo está inválido.');
    }

    // Cada documento é completado com os valores padrão: campos que faltam no arquivo
    // (arquivo de versão antiga ou gerado por outra ferramenta) não derrubam mais a tela.
    const doArquivo = parsed.data;
    const listaOuPadrao = (lista: any, padrao: any[]) => Array.isArray(lista) ? lista : padrao;
    // Arquivo antigo: com "Não há" a justificativa ficava no campo do "Sim". Passa para o campo do "Não há".
    const migrarGarantia = (d: any) => (d.garantiaContratoTipo === 'nao_ha' && !String(d.garantiaContratoNaoHaJustificativa || '').trim() && String(d.garantiaContratoJustificativa || '').trim())
        ? { ...d, garantiaContratoNaoHaJustificativa: d.garantiaContratoJustificativa }
        : d;

    setDocType(parsed.type);

    switch(parsed.type) {
        case DocumentType.DFD: resetDfdData({ ...initialDfdState, ...doArquivo }); break;
        case DocumentType.ETP:
            resetEtpData({
                ...initialEtpState,
                ...doArquivo,
                itens: regenerateIds(listaOuPadrao(doArquivo.itens, initialEtpState.itens)) as any,
                padraoQualidade: regenerateIds(listaOuPadrao(doArquivo.padraoQualidade, initialEtpState.padraoQualidade)) as any,
            });
            break;
        case DocumentType.RISCO: resetRiscoData({ ...initialRiscoState, ...doArquivo }); break;
        case DocumentType.ORCAMENTO:
            resetOrcamentoData({
                ...initialOrcamentoState,
                ...doArquivo,
                itemGroups: listaOuPadrao(doArquivo.itemGroups, initialOrcamentoState.itemGroups).map((g: any) => ({ ...g, cotas: Array.isArray(g?.cotas) ? g.cotas : [] })),
                fontesPesquisa: listaOuPadrao(doArquivo.fontesPesquisa, initialOrcamentoState.fontesPesquisa),
                fornecedoresDiretos: listaOuPadrao(doArquivo.fornecedoresDiretos, initialOrcamentoState.fornecedoresDiretos),
                precosEncontrados: doArquivo.precosEncontrados && typeof doArquivo.precosEncontrados === 'object' ? doArquivo.precosEncontrados : initialOrcamentoState.precosEncontrados,
                precosIncluidos: doArquivo.precosIncluidos && typeof doArquivo.precosIncluidos === 'object' ? doArquivo.precosIncluidos : initialOrcamentoState.precosIncluidos,
            });
            break;
        case DocumentType.TR_BENS:
            resetTrBensData({
                ...initialTrBensState,
                ...migrarGarantia(doArquivo),
                itens: regenerateIds(listaOuPadrao(doArquivo.itens, initialTrBensState.itens)) as any,
            });
            break;
        case DocumentType.TR_SERVICOS:
            resetTrServicosData({
                ...initialTrServicosState,
                ...migrarGarantia(doArquivo),
                itens: regenerateIds(listaOuPadrao(doArquivo.itens, initialTrServicosState.itens)) as any,
            });
            break;
    }
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
          try {
              const content = e.target?.result as string;
              let parsed: any;
              try {
                  parsed = JSON.parse(content);
              } catch (jsonError) {
                  throw new Error(`O arquivo não é um JSON válido — parece incompleto ou cortado no final (comum quando uma IA interrompe a resposta). Gere o arquivo novamente. Detalhe: ${(jsonError as Error).message}`);
              }

              carregarPacote(parsed);

              setToast({ message: `Dados de ${parsed.type.toUpperCase()} importados com sucesso!`, type: 'success' });

          } catch (error) {
              console.error(error);
              setToast({ message: 'Erro ao importar: ' + (error as Error).message, type: 'error' });
          }
          
          if (fileInputRef.current) {
              fileInputRef.current.value = '';
          }
      };
      reader.readAsText(file);
  };

  // Dados e registro (número de controle) da peça aberta no momento.
  const dadosAtuais = (): any => {
    switch (docType) {
      case DocumentType.DFD: return dfdData;
      case DocumentType.ETP: return etpData;
      case DocumentType.RISCO: return riscoData;
      case DocumentType.ORCAMENTO: return orcamentoData;
      case DocumentType.TR_BENS: return trBensData;
      case DocumentType.TR_SERVICOS: return trServicosData;
      default: return null;
    }
  };

  // Grava o número de controle na peça. No DFD e no ETP, que já têm o campo de número, ele é preenchido ali.
  const aplicarControle = (c: ControlePeca) => {
    switch (docType) {
      case DocumentType.DFD: setDfdData(prev => aplicarControleAosDados(docType, prev, c)); break;
      case DocumentType.ETP: setEtpData(prev => aplicarControleAosDados(docType, prev, c)); break;
      case DocumentType.RISCO: setRiscoData(prev => aplicarControleAosDados(docType, prev, c)); break;
      case DocumentType.ORCAMENTO: setOrcamentoData(prev => aplicarControleAosDados(docType, prev, c)); break;
      case DocumentType.TR_BENS: setTrBensData(prev => aplicarControleAosDados(docType, prev, c)); break;
      case DocumentType.TR_SERVICOS: setTrServicosData(prev => aplicarControleAosDados(docType, prev, c)); break;
    }
    setRegistrarAberto(false);
    setToast({ message: `Peça registrada no catálogo: nº ${c.codigo}.`, type: 'success' });
  };

  // Reabre no sistema uma peça guardada no catálogo.
  const abrirDoCatalogo = (pacote: any) => {
    try {
      carregarPacote(pacote);
      setCatalogoAberto(false);
      setToast({ message: 'Peça aberta a partir do catálogo.', type: 'success' });
    } catch (error) {
      setToast({ message: 'Erro ao abrir a peça: ' + (error as Error).message, type: 'error' });
    }
  };

  const handleGeneratePdf = async () => {
    if (!docType) {
        setToast({ message: 'Por favor, selecione um tipo de documento.', type: 'error' });
        return;
    }
    
    setIsLoading(true);

    try {
        await new Promise(resolve => setTimeout(resolve, 50));

        if (docType === DocumentType.DFD) {
            const hasContent = dfdData.problema?.trim() && dfdData.quantitativo?.trim() && dfdData.justificativaPrazo?.trim();
            if (!hasContent) {
                setToast({ message: 'Campos vazios detectados. Gerando esqueleto do documento...', type: 'info' });
            }
            const result = generatePdf(docType, dfdData);
            if (!result.success) {
                setToast({ message: `Ocorreu um erro ao gerar o PDF: ${result.error}`, type: 'error' });
            }
        } else {
            let data;
            switch(docType) {
                case DocumentType.ETP: data = etpData; break;
                case DocumentType.RISCO: data = riscoData; break;
                case DocumentType.ORCAMENTO: data = orcamentoData; break;
                case DocumentType.TR_BENS: data = trBensData; break;
                case DocumentType.TR_SERVICOS: data = trServicosData; break;
                default: 
                    setToast({ message: 'Geração de PDF para este documento ainda não foi implementada.', type: 'info' }); 
                    return;
            }
            const result = generatePdf(docType, data);
            if (!result.success) {
                setToast({ message: `Ocorreu um erro ao gerar o PDF: ${result.error}`, type: 'error' });
            }
        }
    } catch (globalError) {
        console.error("Global PDF Generation Error:", globalError);
        setToast({ message: `Erro fatal na geração do documento: ${String(globalError)}`, type: 'error' });
    } finally {
        setIsLoading(false);
    }
  };

  const renderForm = () => {
    switch (docType) {
      case DocumentType.DFD:
        return <DfdForm data={dfdData} setData={setDfdData} />;
      case DocumentType.ETP:
        return <EtpForm data={etpData} setData={setEtpData} />;
      case DocumentType.RISCO:
        return <RiscoForm data={riscoData} setData={setRiscoData} />;
      case DocumentType.ORCAMENTO:
        return <OrcamentoForm data={orcamentoData} setData={setOrcamentoData} />;
      case DocumentType.TR_BENS:
        return <TrBensForm data={trBensData} setData={setTrBensData} />;
      case DocumentType.TR_SERVICOS:
        return <TrServicosForm data={trServicosData} setData={setTrServicosData} />;
      default:
        return <DocumentSelector onSelect={setDocType} />;
    }
  };

  return (
    <div className="bg-gradient-to-r from-blue-900 to-indigo-900 dark:from-slate-950 dark:to-slate-900 min-h-screen flex items-center justify-center p-4 sm:p-6 font-sans text-gray-900 dark:text-gray-100">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        {isLoading && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999]">
                <div className="flex flex-col items-center">
                    <div className="w-16 h-16 border-4 border-gray-600 border-t-red-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-white font-bold text-lg animate-pulse">Processando Documento...</p>
                </div>
            </div>
        )}
      
      {/* Input oculto para importação de arquivo */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".json" 
        onChange={handleFileImport} 
      />

      {registrarAberto && docType !== DocumentType.NONE && (
        <RegistrarPecaModal
          docType={docType}
          data={dadosAtuais()}
          controle={dadosAtuais()?.controle}
          onClose={() => setRegistrarAberto(false)}
          onRegistrada={aplicarControle}
        />
      )}
      {catalogoAberto && <CatalogoPecas onClose={() => setCatalogoAberto(false)} onAbrir={abrirDoCatalogo} />}

      <div className="w-full max-w-6xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-slate-700">
        <header className="bg-white text-red-700 p-3 sm:p-4 flex items-center justify-center gap-3 shadow-md border-b-4 border-red-700 relative">
          <img src={logoCBMPABase64} alt="Brasão do Corpo de Bombeiros Militar do Pará" className="h-12 w-12 sm:h-14 sm:w-14 object-contain flex-shrink-0" />
          <div className="text-left">
            <h1 className="text-base sm:text-lg font-extrabold tracking-wide">Corpo de Bombeiros Militar do Pará</h1>
            <p className="text-xs sm:text-sm font-medium text-red-600">Coordenadoria Estadual de Proteção e Defesa Civil</p>
          </div>
          <button
            onClick={() => setIsDarkMode(prev => !prev)}
            title={isDarkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
            aria-label={isDarkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
            className="absolute top-2 right-2 sm:top-3 sm:right-3 p-1.5 rounded-full text-red-300 hover:text-red-600 hover:bg-red-50 transition-colors opacity-60 hover:opacity-100"
          >
            {isDarkMode ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" /></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" /></svg>
            )}
          </button>
        </header>

        <main className="p-4 sm:p-7 bg-gray-50 dark:bg-slate-900">
          {docType === DocumentType.NONE ? (
             <>
                <DocumentSelector onSelect={setDocType} />
                <div className="mt-6 text-center border-t-2 pt-5 border-gray-200 dark:border-slate-700">
                    <p className="text-gray-600 dark:text-gray-300 font-medium mb-3 text-base">Já tem um trabalho salvo?</p>
                    <button
                        onClick={triggerImport}
                        className="bg-slate-700 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold py-2.5 px-7 rounded-xl transition transform hover:scale-105 hover:shadow-lg flex items-center gap-2 mx-auto"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        Importar Arquivo (.json)
                    </button>
                    <button
                        onClick={() => setCatalogoAberto(true)}
                        className="ml-0 sm:ml-3 mt-3 sm:mt-0 bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-7 rounded-xl transition transform hover:scale-105 hover:shadow-lg"
                    >
                        Catálogo de peças
                    </button>
                </div>
             </>
          ) : (
            <>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 border-b-2 pb-4 border-gray-200 dark:border-slate-700">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-800 dark:text-white flex items-center gap-3">
                        <span className="p-2 bg-gray-100 dark:bg-slate-800 rounded-lg">{currentDocInfo?.icon}</span>
                        {currentDocInfo?.description}
                    </h2>
                    <button onClick={() => setDocType(DocumentType.NONE)} className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-gray-200 font-bold py-2 px-6 rounded-xl transition-all shadow-sm flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
                        Mudar Documento
                    </button>
                </div>

                {/* Aqui renderiza o formulário selecionado. Garanta que dentro desses forms você também esteja usando bg-white/bg-slate-800 e text-gray-900/text-gray-100 */}
                <div className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">
                    {renderForm()}
                </div>
                
                {/* Footer de Ações Repaginado (Grid Responsivo) */}
                <div className="mt-10 pt-8 border-t-2 border-gray-200 dark:border-slate-700">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                        <button onClick={exportData} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-gray-200 font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Exportar
                        </button>
                        
                        <button onClick={triggerImport} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-gray-200 font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                            Importar
                        </button>
                        
                        <button
                            onClick={undo}
                            disabled={!canUndo}
                            className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-300 dark:border-blue-800 font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                            Desfazer
                        </button>
                        
                        <button onClick={clearForm} className="w-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:text-red-300 dark:border-red-800 font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            Limpar Tudo
                        </button>
                        
                        <button onClick={() => setRegistrarAberto(true)} className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-800 font-semibold py-3 px-4 rounded-xl transition flex items-center justify-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            {dadosAtuais()?.controle ? `Peça nº ${dadosAtuais().controle.codigo}` : 'Registrar peça'}
                        </button>

                        {/* Botão Principal em Destaque */}
                        <button onClick={handleGeneratePdf} className="w-full lg:col-span-1 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-extrabold py-3 px-4 rounded-xl transition transform hover:-translate-y-1 shadow-lg hover:shadow-xl flex items-center justify-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                            GERAR PDF
                        </button>
                    </div>
                </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;