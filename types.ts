// ===== types.ts - VERSÃO COMPLETA ATUALIZADA =====

export enum DocumentType {
  NONE = 'none',
  DFD = 'dfd',
  ETP = 'etp',
  RISCO = 'risco',
  ORCAMENTO = 'orcamento',
  TR_BENS = 'tr_bens',
  TR_SERVICOS = 'tr_servicos',
}

// Registro da peça no catálogo da Seção (número de controle nnnn/aaaa, um contador por tipo).
export interface ControlePeca {
  id: number;
  codigo: string; // ex.: 0012/2026
  numero: number;
  ano: number;
  autorNome?: string;   // quem confeccionou (escolhido ao registrar)
  autorGuerra?: string;
}

export interface Signatory {
  cidade: string;
  data: string;
  nome: string;
  nomeGuerra: string;
  cargo: string;
  funcao: string;
  assinadoPae?: boolean;
}

export interface DfdData extends Signatory {
  controle?: ControlePeca;
  setor: string;
  numeroMemo: string;
  ano: string;
  unidade: string;
  problema: string;
  quantitativo: string;
  prazo: string;
  justificativaPrazo: string;
  statusPCA: string;
}

export interface EtpItem {
  id: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
}

export interface EtpQualidadeItem {
  id: string;
  descricao: string;
}

export interface EtpData extends Signatory {
  controle?: ControlePeca;
  setor: string;
  numero: string;
  ano: string;
  pae: string;
  necessidade: string;
  fontesPesquisa: string[];
  fonteOutro: string;
  justificativaTecnica: string;
  restricaoFornecedores: string;
  tipoObjeto: string[];
  natureza: string;
  monopolio: string;
  vigencia: string;
  vigenciaOutroNum: string;
  vigenciaOutroTipo: 'dias' | 'meses' | 'anos';
  prorrogacao: string;
  transicao: string;
  transicaoContrato: string;
  transicaoPrazo: string;
  padraoQualidade: EtpQualidadeItem[];
  sustentabilidade: string[];
  sustentabilidadeOutro: string;
  prioridadeLeiTipo: string;
  prioridadeLeiJustificativa: string;
  treinamento: string;
  solucaoContratacao: string;
  garantiaContratual: string;
  garantiaOutroNum: string;
  garantiaOutroTipo: 'dias' | 'meses' | 'anos';
  assistenciaTecnica: string;
  justificativaAssistenciaTecnica: string;
  manutencao: string;
  metodoQuantitativo: string[];
  metodoOutro: string;
  descricaoQuantitativo: string;
  itens: EtpItem[];
  meiosPesquisa: string[];
  meiosPesquisaOutro: string;
  parcelamento: string;
  motivosNaoParcelamento: string[];
  motivosNaoParcelamentoOutro: string;
  contratacoesCorrelatas: string;
  contratacoesCorrelatasEspecificar: string;
  previsaoPCA: string;
  itemPCA: string;
  justificativaPCA: string;
  beneficios: string[];
  beneficiosOutro: string;
  pendencias: string;
  pendenciasEspecificar: string;
  pendenciasResponsaveis: string;
  impactoAmbiental: string;
  impactos: string;
  medidasMitigacao: string;
  viabilidade: string;
}

export interface RiskItem {
  id: string;
  descricao: string;
  probabilidade: string;
  impacto: string;
  dano: string;
  prevDesc: string;
  prevResp: string;
  contDesc: string;
  contResp: string;
}

export interface RiscoData extends Signatory {
  controle?: ControlePeca;
  pae: string;
  riscos: RiskItem[];
}

export interface OrcamentoItemCota {
  id: string;
  ordemTR: string;
  tipo: string;
  quantidade: number;
}

export interface OrcamentoItemGroup {
  id: string;
  itemTR: string;
  descricao: string;
  estimativaUnitaria: number;
  codigoSimas: string;
  unidade: string;
  quantidadeTotal: number;
  cotas: OrcamentoItemCota[];
  loteId?: string;
  // Campos específicos para Aditivo
  valorUnitarioContrato?: number;
  aditivoQuantidade?: number; // Quantidade a ser aditivada
  aditivoPercentual?: number; // Percentual do aditivo
  aditivoValorTotal?: number; // Valor total do aditivo
  tipoValor?: 'moeda' | 'percentual'; // Tipo do valor da pesquisa de preços
  aplicarCotaMeEpp?: boolean; // <-- ADICIONE ESTA LINHA
  adotarPrecoAta?: boolean; // Adesão à ata: adota o preço da ARP neste item mesmo que seja maior que o de mercado.
  numeroAtaAditivo?: string; // NOVO: Número da ata de origem (por item)
  fornecedorItem?: string; // Gerenciador/Partícipe e Adesão: fornecedor deste item (se vazio, vale o fornecedor padrão da ata)
  cnpjFornecedorItem?: string;
  quantidadeRegistrada?: number; // Gerenciador/Partícipe: quantidade registrada na ata para o item
}

export interface OrcamentoPrice {
  id: string;
  source: string;
  value: string;
}

export interface OrcamentoFornecedor {
  id: string;
  nome: string;
  justificativa: string;
  requisitos: 'sim' | 'nao' | '';
}

// ===== NOVO: Tipos para Credenciamento =====

export type NivelEscolaridade = 
  | 'mediotecnico'
  | 'graduado'
  | 'especialista'
  | 'mestre'
  | 'doutor'
  | 'posdoutor';

export const VALORES_CONSUP_2024: Record<string, number> = {
  mediotecnico: 80.00,
  graduado: 100.00,
  especialista: 110.00,
  mestre: 130.00,
  doutor: 150.00,
  posdoutor: 150.00,
};

export const LABELS_ESCOLARIDADE: Record<string, string> = {
  mediotecnico: 'Médio/Técnico',
  graduado: 'Graduado',
  especialista: 'Especialista',
  mestre: 'Mestre',
  doutor: 'Doutor',
  posdoutor: 'Pós-Doutor',
};

export interface InstrutorCredenciamento {
  nomeInstrutor: string;
  nivelEscolaridade: NivelEscolaridade;
  valorHoraAula: number;
  cargaHorariaInstrutor: number;
}

export interface TabelaConsupItem {
  id: string;
  disciplina: string;
  cargaHoraria: number;
  nivelEscolaridade: NivelEscolaridade;
  valorHoraAula: number;
  nomeInstrutor: string;
  instrutores: InstrutorCredenciamento[];
}

// ===== FIM dos Tipos de Credenciamento =====

export interface OrcamentoData {
  controle?: ControlePeca;
  setor: string;
  cidade: string;
  data: string;
  pae: string;
  tipoOrcamento: 'licitacao' | 'adesao_ata' | 'dispensa_licitacao' | 'aditivo_contratual' | 'credenciamento' | 'gerenciador_ata';
  numeroAta: string;
  anoAta: string;
  orgaoAta: string;
  estadoAta: string;
  fornecedorAta?: string; // Gerenciador/Partícipe: fornecedor registrado na ata
  cnpjFornecedorAta?: string; // CNPJ do fornecedor registrado na ata
  participacaoAta?: 'propria' | 'participe'; // Gerenciador/Partícipe: ata própria ou partícipe de ata de outro órgão
  modalidadeLicitacao: 'pregao_eletronico_comum' | 'pregao_eletronico_rp' | 'outra';
  tipoObjetoOrcamento?: 'bem_divisivel' | 'bem_nao_divisivel' | 'servico';
  itemGroups: OrcamentoItemGroup[];
  fontesPesquisa: string[];
  justificativaAusenciaFonte: string;
  justificativaPesquisaDireta: string;
  fornecedoresDiretos: OrcamentoFornecedor[];
  metodologia: 'menor' | 'media' | 'mediana' | '';
  metodologiaDescricao?: string;
  precosEncontrados: { [itemGroupId: string]: OrcamentoPrice[] };
  precosIncluidos: { [priceId: string]: boolean };
  houveDescarte: 'sim' | 'nao' | '';
  justificativaDescarte: string;
  
  // Campos específicos para Aditivo
  subTipoAditivo?: 'contrato' | 'ata'; // NOVO: Para separar aditivo de contrato x ata
  numeroContrato?: string;
  anoContrato?: string;
  objetoAditivo?: 'servico' | 'fornecimento_continuo' | ''; // Define se o fator tempo entra no cálculo do orçamento
  aditivoTempo?: 'sim' | 'nao' | '';
  aditivoTempoQuantidade?: string; // Alterado para string para permitir input livre
  aditivoTempoUnidade?: 'meses' | 'anos';
  haveraReajuste?: 'sim' | 'nao' | '';
  porcentagemReajuste?: number;
  indiceReajuste?: string;

  assinante1Nome: string;
  assinante1NomeGuerra: string;
  assinante1Cargo: string;
  assinante1Funcao: string;
  assinante2Nome: string;
  assinante2NomeGuerra: string;
  assinante2Cargo: string;
  assinante2Funcao: string;
  assinadoPae?: boolean;

  // NOVO: Campos para Credenciamento
  tabelaConsup?: TabelaConsupItem[];
  numeroResolucao?: string;
  dataResolucao?: string;
}

export interface GarantiaPeriodo {
  id: string;
  itemIds: string[];
  meses: string;
}

export interface TrBensItem extends EtpItem {
  grupo: string;
  item: string;
  codigoSimas: string;
  concorrencia: string;
  loteId?: string;
  aplicarCotaMeEpp?: boolean; // Controla se a reserva de cota ME/EPP (art. 48, Lei 14.133/21) é aplicada a este item/grupo.
}

// Campos comuns a todos os Termos de Referência (Bens, Serviços e futuros módulos,
// como serviços com dedicação exclusiva de mão de obra). Os motores de PDF e os
// blocos de formulário compartilhados (components/trCommon, services/pdf/trCommonGenerator)
// trabalham apenas com este contrato.
export interface TrCommonData extends Signatory {
  controle?: ControlePeca;
  pae: string;
  setor: string;
  itens: TrBensItem[];
  justificativaAgrupamento: string;
  motivoContratacao: string;
  formaContratacao: string[];
  inexigibilidadeInciso: string;
  dispensaInciso: string;
  criterioJulgamento: string;
  orcamentoSigiloso: string;
  justificativaOrcamentoSigiloso: string;
  criterioAceitabilidade: string;
  participacaoME: string;
  participacaoMEItens: string;
  itensParticipacaoExclusiva: string;
  itensParticipacaoExclusivaDesc: string;
  habilitacaoJuridica: string[];
  habilitacaoFiscal: string[];
  qualificacaoEconomica: string[];
  habilitacaoTecnicaExigida: string;
  habilitacaoTecnicaQual: string;
  habilitacaoTecnicaPorque: string;
  qualificacoesTecnicas: string[];
  qualificacoesTecnicasJustificativas: { [key: string]: string };
  criterioSustentabilidade: string;
  criterioSustentabilidadeDesc: string;
  riscosAssumidos: string;
  riscosAssumidosDesc: string;
  participacaoConsorcio: string;
  participacaoConsorcioJustificativa: string;
  participacaoConsorcioPercentual: string;
  subcontratacao: string;
  subcontratacaoOpcao: string;
  subcontratacaoDetalhes: string;
  prazoContrato: string;
  possibilidadeProrrogacao: string;
  pagamentoPrazoDias: string;
  pagamentoOpcoes: string[];
  pagamentoRegularidade: string;
  garantiaContratoTipo: string;
  garantiaContratoPorcentagem: string;
  garantiaContratoJustificativa: string;
  garantiaContratoNaoHaJustificativa?: string;
  reajusteIndice: string;
  reajusteMeses: string;
  reajusteMarco?: '' | 'orcamento' | 'proposta' | 'contrato';
  dadosOrcamentariosFuncional: string;
  dadosOrcamentariosElemento: string;
  dadosOrcamentariosFonte: string;
}

export interface TrServicosData extends TrCommonData {
  naturezaServico: '' | 'nao_continuado' | 'continuado';
  // Continuado
  justificativaContinuado: string;
  periodicidadeExecucao: string;
  pagamentoPeriodicidade: '' | 'mensal' | 'ordem_servico';
  reajusteDataBase: string;
  // Reajuste opcional no serviço não continuado
  reajusteHavera: '' | 'sim' | 'nao';
  prorrogacaoFundamento: string;
  // Garantia do serviço
  garantiaServico: '' | 'sim' | 'nao';
  garantiaServicoMeses: string;
  // Vistoria
  vistoria: '' | 'sim' | 'nao';
  vistoriaDataInicio: string;
  vistoriaDataFim: string;
  vistoriaHorarioInicio: string;
  vistoriaHorarioFim: string;
  // Forma e local de prestação
  formaPrestacao: '' | 'ordem_servico' | 'inicio_imediato';
  localPrestacao: string;
  horarioPrestacaoInicio: string;
  horarioPrestacaoFim: string;
}

export interface TrBensData extends Signatory {
  controle?: ControlePeca;
  pae: string;
  setor: string;
  itens: TrBensItem[];
  justificativaAgrupamento: string;
  motivoContratacao: string;
  naturezaBem: string;
  provaQualidade: string;
  justificativaProvaQualidade: string;
  amostra: string;
  amostraPrazo: string;
  amostraPrazoRetirada: string;
  justificativaAmostra: string;
  garantiaBem: string;
  garantiaBemMeses: string;
  garantiaItens: string;
  garantiaPeriodos?: GarantiaPeriodo[];
  assistenciaTecnica: string;
  assistenciaTecnicaItens: string;
  assistenciaTecnicaMeses: string;
  assistenciaTecnicaModo: string;
  formaContratacao: string[];
  inexigibilidadeInciso: string;
  dispensaInciso: string;
  fundamentoLegal: string;
  criterioJulgamento: string;
  orcamentoSigiloso: string;
  justificativaOrcamentoSigiloso: string;
  criterioAceitabilidade: string;
  participacaoME: string;
  participacaoMEItens: string;
  itensParticipacaoExclusiva: string;
  itensParticipacaoExclusivaDesc: string;
  
  habilitacaoJuridica: string[];
  habilitacaoFiscal: string[];
  qualificacaoEconomica: string[];
  habilitacaoTecnicaExigida: string;
  habilitacaoTecnicaQual: string;
  habilitacaoTecnicaPorque: string;
  qualificacoesTecnicas: string[];
  qualificacoesTecnicasJustificativas: { [key: string]: string };
  criterioSustentabilidade: string;
  criterioSustentabilidadeDesc: string;
  riscosAssumidos: string;
  riscosAssumidosDesc: string;
  participacaoConsorcio: string;
  participacaoConsorcioJustificativa: string;
  participacaoConsorcioPercentual: string;
  subcontratacao: string;
  subcontratacaoOpcao: string;
  subcontratacaoDetalhes: string;
  formaEntregaTipo: string;
  entregaParcelasX: string;
  entregaParcelasY: string;
  entregaParcelasZ: string;
  localEntrega: string;
  prazoValidadePereciveis: string;
  prazoContrato: string;
  possibilidadeProrrogacao: string;
  pagamentoMeio: string;
  pagamentoOnde: string;
  pagamentoPrazoDias: string;
  pagamentoRegularidade: string;
  pagamentoOpcoes: string[];
  garantiaContratoTipo: string;
  garantiaContratoPorcentagem: string;
  garantiaContratoJustificativa: string;
  garantiaContratoNaoHaJustificativa?: string;
  reajusteIndice: string;
  reajusteMeses: string;
  reajusteMarco?: '' | 'orcamento' | 'proposta' | 'contrato';
  formaEntrega: string;
  entregaParcelas: string;
  entregaPrimeira: string;
  entregaAviso: string;
  prazoValidade: string;
  reajustePeriodo: string;
  dadosOrcamentariosFuncional: string;
  dadosOrcamentariosElemento: string;
  dadosOrcamentariosFonte: string;
}