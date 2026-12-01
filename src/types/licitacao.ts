export type UserProfile = 'prefeito' | 'operador' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserProfile;
  department: string;
  avatar?: string;
}

export type ProcessPriority = 'baixa' | 'media' | 'alta' | 'urgente';

export type ProcessModality = 
  | 'pregao_eletronico' 
  | 'concorrencia' 
  | 'dispensa' 
  | 'inexigibilidade' 
  | 'leilao' 
  | 'dialogo_competitivo';

export type ProcessOverallStatus = 
  | 'em_andamento' 
  | 'dentro_do_prazo' 
  | 'atrasado' 
  | 'paralisado' 
  | 'aguardando_providencia' 
  | 'suspenso' 
  | 'concluido';

export type StageStatus = 
  | 'concluida' 
  | 'em_andamento' 
  | 'atencao' 
  | 'atrasada' 
  | 'nao_iniciada' 
  | 'dispensada';

export interface Stage {
  id: string;
  order: number;
  name: string;
  targetStartDate: string; // YYYY-MM-DD
  targetEndDate: string;   // YYYY-MM-DD
  actualStartDate?: string;
  actualEndDate?: string;
  responsibleSector: string;
  responsiblePerson: string;
  status: StageStatus;
  pendingReason?: string;
  nextAction?: string;
  lastUpdated: string;
  notes?: string;
  isWaived?: boolean;
}

export interface StoppageInfo {
  isStopped: boolean;
  daysStopped: number;
  stopDate?: string;
  location: string;
  reason: string;
  responsible: string;
  nextAction: string;
  expectedResumeDate?: string;
  isFormalSuspension?: boolean;
  waitingExternalAction?: boolean;
}

export interface DocumentAttachment {
  id: string;
  title: string;
  type: 'PDF' | 'DOCX' | 'XLSX' | 'ZIP' | 'IMG';
  url: string;
  uploadDate: string;
  size: string;
}

export interface AuditLog {
  id: string;
  processId: string;
  timestamp: string;
  userName: string;
  userRole: UserProfile;
  action: string;
  details: string;
  previousValue?: string;
  newValue?: string;
}

export interface Process {
  id: string;
  processNumber: string;         // Ex: "040108/000003/2026"
  biddingNumber?: string;
  object: string;                 // DESCRIÇÃO (Ex: "CONTRATAÇÃO DE EMP. SALVA VIDAS")
  secretariat: string;            // Secretaria solicitante (Ex: "Secretaria de Segurança Pública")
  currentMovement?: string;       // ANDAMENTO (Ex: "CUMPRINDO RESSALVAS DA MINUTA DO EDITAL")
  currentSector?: string;         // SETOR ATUAL (Ex: "SECOMP", "SEMUSP")
  modality: ProcessModality;
  estimatedValue: number;
  priority: ProcessPriority;
  openingDate: string;
  targetCompletionDate: string;
  originalTargetCompletionDate: string;
  actualCompletionDate?: string;
  managerInCharge: string;
  overallStatus: ProcessOverallStatus;
  description: string;
  stages: Stage[];
  stoppage?: StoppageInfo;
  documents: DocumentAttachment[];
  lastUpdated: string;            // DATA DA ÚLTIMA MOVIMENTAÇÃO (YYYY-MM-DD)
  history: AuditLog[];
  isDemo?: boolean;
}

export interface FilterState {
  search: string;
  secretariat: string;
  overallStatus: string;
  priority: string;
  overdueOnly: boolean;
  stoppedOnly: boolean;
  modality: string;
}
