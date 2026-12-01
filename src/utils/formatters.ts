import { format, parseISO, differenceInDays, addDays, isWeekend } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function formatCurrency(value: number): string {
  if (!value || value <= 0) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(dateString?: string): string {
  if (!dateString || !String(dateString).trim()) return 'Sem data informada';
  try {
    const date = parseISO(dateString);
    if (isNaN(date.getTime())) return 'Sem data informada';
    return format(date, 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateTimeString?: string): string {
  if (!dateTimeString) return '—';
  try {
    const date = parseISO(dateTimeString);
    return format(date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  } catch {
    return dateTimeString;
  }
}

export function calculateCalendarDays(startDateStr?: string, endDateStr: string = '2026-10-26'): number {
  if (!startDateStr || !String(startDateStr).trim()) return 0;
  try {
    const start = parseISO(startDateStr);
    const end = parseISO(endDateStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    const diff = differenceInDays(end, start);
    return diff >= 0 ? diff : 0;
  } catch {
    return 0;
  }
}

export function calculateBusinessDays(startDateStr?: string, endDateStr: string = '2026-10-26'): number {
  if (!startDateStr || !String(startDateStr).trim()) return 0;
  try {
    let start = parseISO(startDateStr);
    const end = parseISO(endDateStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    let count = 0;
    while (start <= end) {
      if (!isWeekend(start)) {
        count++;
      }
      start = addDays(start, 1);
    }
    return count > 0 ? count - 1 : 0;
  } catch {
    return 0;
  }
}

export function isProcessInExecution(movement?: string, overallStatus?: string): boolean {
  if (overallStatus === 'concluido') return true;
  if (!movement) return false;
  const norm = movement
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();

  if (
    norm === 'EXECUCAO' ||
    norm === 'EM EXECUCAO' ||
    norm.startsWith('EM EXECUCAO') ||
    norm.includes('EXECUCAO CONTRATUAL') ||
    norm === 'CONCLUIDO' ||
    norm === 'CONCLUIDA' ||
    norm === 'HOMOLOGADO' ||
    norm === 'HOMOLOGADA' ||
    norm.includes('CONTRATO ASSINADO') ||
    (norm.includes('ASSINADO EM') && norm.includes('CONTRATO'))
  ) {
    return true;
  }
  return false;
}

export function getStoppageAlertBadge(
  days: number,
  hasDate: boolean = true,
  isConcludedOrExecution: boolean = false
): { label: string; colorClass: string; severity: 'normal' | 'atencao' | 'alerta' } {
  if (isConcludedOrExecution) {
    return {
      label: 'EM EXECUÇÃO / LICITAÇÃO CONCLUÍDA',
      colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      severity: 'normal',
    };
  }
  if (!hasDate) {
    return {
      label: 'AGUARDANDO DATA',
      colorClass: 'bg-amber-100 text-amber-800 border-amber-300',
      severity: 'atencao',
    };
  }
  if (days <= 4) {
    return { label: `${days}d no setor (Recente)`, colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', severity: 'normal' };
  } else if (days <= 10) {
    return { label: `${days}d no setor (Atenção)`, colorClass: 'bg-amber-100 text-amber-800 border-amber-300', severity: 'atencao' };
  } else {
    return { label: `PARADO HÁ ${days} DIAS`, colorClass: 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse', severity: 'alerta' };
  }
}

const SIGLA_TO_FULL_NAME: Record<string, string> = {
  SEMAD: 'Administração',
  SECREA: 'Administração',
  SAD: 'Administração',
  SMA: 'Administração',
  SEMA: 'Ambiente e Saneamento',
  SEMAM: 'Ambiente e Saneamento',
  SEMMAM: 'Ambiente e Saneamento',
  SEAS: 'Ambiente e Saneamento',
  SEMO: 'Obras',
  SEMOB: 'Obras',
  SEINFRA: 'Obras',
  SEMED: 'Educação',
  SME: 'Educação',
  SEDUC: 'Educação',
  SEMS: 'Saúde',
  SMS: 'Saúde',
  SESAU: 'Saúde',
  FMS: 'Saúde',
  SEMTUR: 'Turismo',
  SETUR: 'Turismo',
  SEMUSP: 'Segurança Pública',
  SEMSP: 'Segurança Pública',
  SEMSERP: 'Serviços Públicos',
  SERP: 'Serviços Públicos',
  SEMOP: 'Ordem Pública, Posturas e Fiscalização',
  SEMOPF: 'Ordem Pública, Posturas e Fiscalização',
  SEOP: 'Ordem Pública, Posturas e Fiscalização',
  SETRANS: 'Mobilidade Urbana',
  SMTT: 'Mobilidade Urbana',
  SEMTRAN: 'Mobilidade Urbana',
  SEMMU: 'Mobilidade Urbana',
  SEHAB: 'Habitação e Regularização Fundiária',
  SEMHAB: 'Habitação e Regularização Fundiária',
  SEGOV: 'Governo e Eventos',
  SEMGOV: 'Governo e Eventos',
  SEMAS: 'Desenvolvimento Social',
  SMAS: 'Desenvolvimento Social',
  SEMDES: 'Desenvolvimento Social',
  SDSTRDH: 'Desenvolvimento Social',
  FMAS: 'Desenvolvimento Social',
  GAPRE: 'Gabinete do Prefeito',
  PGM: 'Procuradoria Geral',
  PROJU: 'Procuradoria Geral',
  CGM: 'Controladoria Geral',
  SCI: 'Controladoria Geral',
  SECOMP: 'Compras e Licitação',
  SEMCOMP: 'Compras e Licitação',
  SCL: 'Compras e Licitação',
  CPL: 'Compras e Licitação',
  SEFIN: 'Finanças e Orçamento',
  SMF: 'Finanças e Orçamento',
  SEFAZ: 'Finanças e Orçamento',
  SEPLAN: 'Finanças e Orçamento',
  SEPLAG: 'Finanças e Orçamento',
  SEMAT: 'Administração Tributária',
  FIPAC: 'FIPAC',
  IPC: 'IPC',
  FUNTEC: 'FUNTEC',
  IDAC: 'IDAC',
  SECULT: 'Cultura',
  PROCON: 'PROCON',
  SECTUR: 'Turismo',
};

export function matchOfficialSecretariat(raw?: string): string | null {
  if (!raw) return null;

  let text = String(raw).trim();
  if (!text) return null;

  text = text
    .replace(/^(planilha|levantamento|processos|licitacoes|licitações|relatorio|relatório|controle)\s*[-_:]?\s*/i, '')
    .trim();
  if (!text) return null;

  const normalizeAlphaNum = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');

  const upper = normalizeAlphaNum(text);
  if (SIGLA_TO_FULL_NAME[upper]) {
    return SIGLA_TO_FULL_NAME[upper];
  }

  // Check if there is a known acronym inside parentheses, e.g. "Fundação ... (FUNTEC)"
  const parenMatch = text.match(/\(([A-Za-z0-9/\s_-]{2,15})\)/);
  if (parenMatch && parenMatch[1]) {
    const parenSigla = normalizeAlphaNum(parenMatch[1]);
    if (SIGLA_TO_FULL_NAME[parenSigla]) {
      return SIGLA_TO_FULL_NAME[parenSigla];
    }
  }

  // Check if there is a known acronym after a dash/slash, e.g. "Secretaria ... - FUNTEC"
  const dashMatch = text.match(/[-/–—]\s*([A-Za-z0-9]{2,10})$/);
  if (dashMatch && dashMatch[1]) {
    const dashSigla = normalizeAlphaNum(dashMatch[1]);
    if (SIGLA_TO_FULL_NAME[dashSigla]) {
      return SIGLA_TO_FULL_NAME[dashSigla];
    }
  }

  const rawUpper = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  // Check specific foundations/institutes first before generic words like "EDUCAÇÃO" or "DESENVOLVIMENTO"
  if (rawUpper.includes('FUNTEC') || rawUpper.includes('CIENCIA E TECNOLOGIA') || rawUpper.includes('CIENCIA TECNOLOGIA')) return 'FUNTEC';
  if (rawUpper.includes('FIPAC') || rawUpper.includes('INSTITUTO DE PESCA') || rawUpper.includes('PESCA')) return 'FIPAC';
  if (rawUpper.includes('IDAC') || rawUpper.includes('INSTITUTO DE DESENVOLVIMENTO')) return 'IDAC';
  if (rawUpper.includes('PROCON') || rawUpper.includes('DEFESA DO CONSUMIDOR')) return 'PROCON';
  if (rawUpper.includes('PREVIDENCIA') || /\bIPC\b/.test(rawUpper)) return 'IPC';

  text = text.replace(/\s*\([A-Za-z0-9/\s_-]{2,15}\)\s*/g, ' ').trim();
  text = text.replace(/\s*[-/–—]\s*[A-Z]{2,10}$/, '').trim();
  text = text.replace(/^Secretaria\s+(Municipal\s+)?(de|do|da|dos|das)\s+/i, '').trim();

  const cleanUpper = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (SIGLA_TO_FULL_NAME[cleanUpper]) {
    return SIGLA_TO_FULL_NAME[cleanUpper];
  }

  if (cleanUpper.includes('FUNTEC') || cleanUpper.includes('CIENCIA E TECNOLOGIA')) return 'FUNTEC';
  if (cleanUpper.includes('FIPAC') || cleanUpper.includes('PESCA')) return 'FIPAC';
  if (cleanUpper.includes('INSTITUTO DE DESENVOLVIMENTO') || cleanUpper === 'IDAC' || cleanUpper.includes(' IDAC')) return 'IDAC';
  if (cleanUpper.includes('CULTURA') || cleanUpper.includes('SECULT')) return 'Cultura';
  if (cleanUpper.includes('DEFESA DO CONSUMIDOR') || cleanUpper.includes('PROCON')) return 'PROCON';
  if (cleanUpper === 'IPC' || cleanUpper.includes(' IPC') || cleanUpper.includes('PREVIDENCIA')) return 'IPC';
  if (cleanUpper.includes('TRIBUT') || cleanUpper.includes('SEMAT')) return 'Administração Tributária';
  if (cleanUpper.includes('ADMINISTRACAO') || cleanUpper.includes('AMINISTRACAO') || cleanUpper.includes('SECREA') || cleanUpper.includes('SEMAD')) return 'Administração';
  if (cleanUpper.includes('AMBIENTE') || cleanUpper.includes('SANEAMENTO') || cleanUpper.includes('SEMA')) return 'Ambiente e Saneamento';
  if (cleanUpper.includes('OBRA') || cleanUpper.includes('INFRAESTRUTURA') || cleanUpper.includes('SEMOB') || cleanUpper.includes('SEMO')) return 'Obras';
  if (cleanUpper.includes('EDUCACAO') || cleanUpper.includes('SEMED')) return 'Educação';
  if (cleanUpper.includes('SAUDE') || cleanUpper.includes('SESAU') || cleanUpper.includes('FMS')) return 'Saúde';
  if (cleanUpper.includes('TURISMO') || cleanUpper.includes('SEMTUR') || cleanUpper.includes('SETUR') || cleanUpper.includes('SECTUR')) return 'Turismo';
  if (cleanUpper.includes('SEGURANCA') || cleanUpper.includes('SEMUSP')) return 'Segurança Pública';
  if (cleanUpper.includes('SERVICOS PUBLICOS') || cleanUpper.includes('SEMSERP') || cleanUpper.includes('SERP')) return 'Serviços Públicos';
  if (cleanUpper.includes('ORDEM PUBLICA') || cleanUpper.includes('POSTURA') || cleanUpper.includes('FISCALIZACAO') || cleanUpper.includes('SEMOP')) return 'Ordem Pública, Posturas e Fiscalização';
  if (cleanUpper.includes('MOBILIDADE') || cleanUpper.includes('TRANSPORTE') || cleanUpper.includes('SETRANS') || cleanUpper.includes('SEMMU')) return 'Mobilidade Urbana';
  if (cleanUpper.includes('HABITACAO') || cleanUpper.includes('FUNDIARIA') || cleanUpper.includes('SEHAB') || cleanUpper.includes('SEMHAB') || cleanUpper.includes('REURB')) return 'Habitação e Regularização Fundiária';
  if (cleanUpper.includes('GOVERNO') || cleanUpper.includes('EVENTO') || cleanUpper.includes('SEGOV')) return 'Governo e Eventos';
  if (cleanUpper.includes('DESENVOLVIMENTO SOCIAL') || cleanUpper.includes('ASSISTENCIA SOCIAL') || cleanUpper.includes('SDSTRDH') || cleanUpper.includes('SEMAS') || cleanUpper.includes('FMAS')) return 'Desenvolvimento Social';
  if (cleanUpper.includes('GABINETE') || cleanUpper.includes('GAPRE')) return 'Gabinete do Prefeito';
  if (cleanUpper.includes('PROCURADORIA') || cleanUpper.includes('JURIDIC') || cleanUpper.includes('PGM') || cleanUpper.includes('PROJU')) return 'Procuradoria Geral';
  if (cleanUpper.includes('CONTROLADORIA') || cleanUpper.includes('CONTROLE INTERNO') || cleanUpper.includes('CGM')) return 'Controladoria Geral';
  if (cleanUpper.includes('COMPRA') || cleanUpper.includes('LICITAC') || cleanUpper.includes('SECOMP') || cleanUpper.includes('CPL')) return 'Compras e Licitação';
  if (cleanUpper.includes('FINANCA') || cleanUpper.includes('ORCAMENTO') || cleanUpper.includes('FAZENDA') || cleanUpper.includes('SEFIN') || cleanUpper.includes('SEPLAG')) return 'Finanças e Orçamento';

  return null;
}

export function formatSecretariatName(raw?: string): string {
  const matched = matchOfficialSecretariat(raw);
  if (matched) return matched;

  if (!raw) return 'Administração';
  const text = String(raw)
    .replace(/^(planilha|levantamento|processos|licitacoes|licitações|relatorio|relatório|controle)\s*[-_:]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text || 'Administração';
}

