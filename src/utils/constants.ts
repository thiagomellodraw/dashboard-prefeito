import { Stage } from '../types/licitacao';

export const SECRETARIAS_MUNICIPAIS = [
  'Administração',
  'Ambiente e Saneamento',
  'Obras',
  'Educação',
  'Saúde',
  'Turismo',
  'Segurança Pública',
  'Serviços Públicos',
  'Ordem Pública, Posturas e Fiscalização',
  'Mobilidade Urbana',
  'Habitação e Regularização Fundiária',
  'Governo e Eventos',
  'Desenvolvimento Social',
  'Gabinete do Prefeito',
  'Procuradoria Geral',
  'Controladoria Geral',
  'Compras e Licitação',
  'Finanças e Orçamento',
  'Administração Tributária',
  'FIPAC',
  'IPC',
  'FUNTEC',
  'IDAC',
  'PROCON',
  'Cultura',
];

export interface SecretariatCredential {
  secretariat: string;
  login: string;
  password: string;
}

export const SECRETARIAT_CREDENTIALS: SecretariatCredential[] = [
  { secretariat: 'Administração', login: 'administracao', password: 'adm2026' },
  { secretariat: 'Ambiente e Saneamento', login: 'ambiente', password: 'ambiente2026' },
  { secretariat: 'Obras', login: 'obras', password: 'obras2026' },
  { secretariat: 'Educação', login: 'educacao', password: 'educacao2026' },
  { secretariat: 'Saúde', login: 'saude', password: 'saude2026' },
  { secretariat: 'Turismo', login: 'turismo', password: 'turismo2026' },
  { secretariat: 'Segurança Pública', login: 'seguranca', password: 'seguranca2026' },
  { secretariat: 'Serviços Públicos', login: 'servicos', password: 'servicos2026' },
  { secretariat: 'Ordem Pública, Posturas e Fiscalização', login: 'ordempublica', password: 'ordem2026' },
  { secretariat: 'Mobilidade Urbana', login: 'mobilidade', password: 'mobilidade2026' },
  { secretariat: 'Habitação e Regularização Fundiária', login: 'habitacao', password: 'habitacao2026' },
  { secretariat: 'Governo e Eventos', login: 'governo', password: 'governo2026' },
  { secretariat: 'Desenvolvimento Social', login: 'social', password: 'social2026' },
  { secretariat: 'Gabinete do Prefeito', login: 'gabinete', password: 'gabinete2026' },
  { secretariat: 'Procuradoria Geral', login: 'procuradoria', password: 'pgm2026' },
  { secretariat: 'Controladoria Geral', login: 'controladoria', password: 'cgm2026' },
  { secretariat: 'Compras e Licitação', login: 'compras', password: 'compras2026' },
  { secretariat: 'Finanças e Orçamento', login: 'financas', password: 'financas2026' },
  { secretariat: 'Administração Tributária', login: 'tributaria', password: 'tributaria2026' },
  { secretariat: 'FIPAC', login: 'fipac', password: 'fipac2026' },
  { secretariat: 'IPC', login: 'ipc', password: 'ipc2026' },
  { secretariat: 'FUNTEC', login: 'funtec', password: 'funtec2026' },
  { secretariat: 'IDAC', login: 'idac', password: 'idac2026' },
  { secretariat: 'PROCON', login: 'procon', password: 'procon2026' },
  { secretariat: 'Cultura', login: 'cultura', password: 'cultura2026' },
];

export const SECRETARIAT_ACCESS_CODES: Record<string, string> = Object.fromEntries(
  SECRETARIAT_CREDENTIALS.map(c => [c.secretariat, c.password])
);

// 7 Fases Principais da Nova Lei de Licitações (Lei nº 14.133/2021)
export const DEFAULT_STAGES_TEMPLATE: Omit<Stage, 'id' | 'targetStartDate' | 'targetEndDate' | 'lastUpdated'>[] = [
  {
    order: 1,
    name: '1. Formalização da Demanda (DFD)',
    responsibleSector: 'Secretaria Solicitante',
    responsiblePerson: 'Secretaria',
    status: 'nao_iniciada',
    nextAction: 'Definir necessidade da compra ou serviço e formalizar DFD',
  },
  {
    order: 2,
    name: '2. ETP e Termo de Referência',
    responsibleSector: 'Secretaria Solicitante',
    responsiblePerson: 'Equipe de Planejamento',
    status: 'nao_iniciada',
    nextAction: 'Elaborar Estudo Técnico Preliminar e Termo de Referência',
  },
  {
    order: 3,
    name: '3. Pesquisa de Preços',
    responsibleSector: 'Compras e Licitação',
    responsiblePerson: 'Setor de Cotações',
    status: 'nao_iniciada',
    nextAction: 'Realizar e aprovar pesquisa de preços de mercado',
  },
  {
    order: 4,
    name: '4. Minuta do Edital e Controle de Legalidade',
    responsibleSector: 'Procuradoria Geral',
    responsiblePerson: 'Procuradoria Geral',
    status: 'nao_iniciada',
    nextAction: 'Elaborar minuta do edital e emitir parecer jurídico',
  },
  {
    order: 5,
    name: '5. Divulgação do Edital (PNCP)',
    responsibleSector: 'Compras e Licitação',
    responsiblePerson: 'Agente de Contratação',
    status: 'nao_iniciada',
    nextAction: 'Publicar edital no Portal Nacional de Contratações Públicas (PNCP)',
  },
  {
    order: 6,
    name: '6. Propostas, Julgamento e Habilitação',
    responsibleSector: 'Compras e Licitação',
    responsiblePerson: 'Pregoeiro / Comissão',
    status: 'nao_iniciada',
    nextAction: 'Realizar disputa, julgamento de propostas e habilitação',
  },
  {
    order: 7,
    name: '7. Homologação e Adjudicação',
    responsibleSector: 'Gabinete do Prefeito',
    responsiblePerson: 'Prefeito Municipal',
    status: 'nao_iniciada',
    nextAction: 'Homologar resultado e convocar para assinatura contratual',
  },
];

export const LEI_14133_PHASES_INFO = [
  {
    phase: '1. Fase Preparatória (Etapa Interna)',
    description: 'Planejamento prévio: DFD, Estudo Técnico Preliminar (ETP), Termo de Referência (TR), pesquisa de mercado, adequação orçamentária, minuta do edital e parecer jurídico da Procuradoria (PGM).',
    color: 'border-l-4 border-l-sky-500 bg-sky-50/50',
  },
  {
    phase: '2. Divulgação do Edital (Etapa Externa)',
    description: 'Publicação oficial no PNCP (Portal Nacional de Contratações Públicas) e Diário Oficial, dando transparência e prazo aos interessados.',
    color: 'border-l-4 border-l-indigo-500 bg-indigo-50/50',
  },
  {
    phase: '3. Apresentação de Propostas e Lances',
    description: 'Cadastro de propostas pelos fornecedores e disputa de lances abertos/fechados no sistema eletrônico.',
    color: 'border-l-4 border-l-blue-500 bg-blue-50/50',
  },
  {
    phase: '4. Julgamento (Regra da Inversão de Fases)',
    description: 'Conforme a Lei nº 14.133/2021, julga-se a proposta em 1º lugar e só depois habilita-se o vencedor provisório.',
    color: 'border-l-4 border-l-amber-500 bg-amber-50/50',
  },
  {
    phase: '5. Habilitação',
    description: 'Verificação documental do vencedor: habilitação jurídica, qualificação técnica, econômico-financeira, fiscal, social e trabalhista.',
    color: 'border-l-4 border-l-purple-500 bg-purple-50/50',
  },
  {
    phase: '6. Fase Recursal',
    description: 'Análise de intenção de recursos interpostos por licitantes contra o julgamento ou habilitação.',
    color: 'border-l-4 border-l-rose-500 bg-rose-50/50',
  },
  {
    phase: '7. Homologação e Adjudicação (Pós-Licitatória)',
    description: 'Assinatura do Prefeito homologando a legalidade, atribuição oficial do objeto e convocação para assinatura do Contrato / ARP.',
    color: 'border-l-4 border-l-emerald-500 bg-emerald-50/50',
  },
];

export const MODALITY_LABELS: Record<string, string> = {
  pregao_eletronico: 'Pregão Eletrônico',
  concorrencia: 'Concorrência Pública',
  dispensa: 'Dispensa / Contratação Direta',
  inexigibilidade: 'Inexigibilidade',
  leilao: 'Leilão Público',
  dialogo_competitivo: 'Diálogo Competitivo',
};

export const STATUS_LABELS: Record<string, string> = {
  em_andamento: 'Em Andamento',
  dentro_do_prazo: 'Dentro do Prazo',
  atrasado: 'Atrasado',
  paralisado: 'Parado / Sem Movimentação',
  aguardando_providencia: 'Cumprindo Ressalvas / Providência',
  suspenso: 'Suspenso Formalmente',
  concluido: 'Concluído',
};

export const PRIORITY_LABELS: Record<string, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
};

export const STAGE_STATUS_COLORS: Record<string, { bg: string; text: string; border: string; gantt: string }> = {
  concluida: { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300', gantt: '#10b981' },
  em_andamento: { bg: 'bg-sky-100', text: 'text-sky-800', border: 'border-sky-300', gantt: '#0284c7' },
  atencao: { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300', gantt: '#f59e0b' },
  atrasada: { bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-300', gantt: '#ef4444' },
  nao_iniciada: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-300', gantt: '#cbd5e1' },
  dispensada: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300', gantt: '#a855f7' },
};
