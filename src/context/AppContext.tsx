import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Process, User, UserProfile, FilterState, Stage, StoppageInfo, AuditLog, ProcessOverallStatus } from '../types/licitacao';
import { MOCK_PROCESSES, INITIAL_USERS } from '../data/mockData';
import bundledProcessesJson from '../../shared-processes.json';
import { calculateCalendarDays, formatSecretariatName, matchOfficialSecretariat, isProcessInExecution } from '../utils/formatters';
import { buildStagesForProcess, inferStageOrderFromText } from '../utils/excelImport';

interface AppContextType {
  currentUser: User;
  switchUserRole: (role: UserProfile) => void;
  isAuthenticated: boolean;
  lockedSecretariat: string | null;
  loginAsSecretariat: (secretariat: string | null) => void;
  logout: () => void;
  processes: Process[];
  filteredProcesses: Process[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  selectedProcessId: string | null;
  setSelectedProcessId: (id: string | null) => void;
  selectedStageInfo: { process: Process; stage: Stage } | null;
  setSelectedStageInfo: (info: { process: Process; stage: Stage } | null) => void;
  
  // Actions
  addProcess: (newProcess: Omit<Process, 'id' | 'history'>) => void;
  addProcessesBatch: (newProcesses: Omit<Process, 'id' | 'history'>[]) => void;
  syncSecretariatFromSheet: (secretariat: string, sheetProcesses: Omit<Process, 'id' | 'history'>[]) => void;
  clearAllProcesses: () => void;
  updateProcess: (updatedProcess: Process, changeReason?: string) => void;
  updateQuickMovement: (
    processId: string,
    movement: string,
    sector: string,
    date: string,
    newSecretariat?: string,
    newStageOrder?: number
  ) => void;
  updateStage: (processId: string, stageId: string, updatedStage: Partial<Stage>, note?: string) => void;
  registerStoppage: (processId: string, stoppageData: Omit<StoppageInfo, 'daysStopped'>) => void;
  resolveStoppage: (processId: string, resolutionNote: string) => void;
  
  // Stats & Indicators
  kpiMetrics: {
    total: number;
    emAndamento: number;
    dentroDoPrazo: number;
    atrasadas: number;
    aguardandoProvidencias: number;
    concluidas: number;
  };
  reliabilityScore: number;
  lastUpdatedTimestamp: string;
}

const DEFAULT_FILTERS: FilterState = {
  search: '',
  secretariat: 'todos',
  overallStatus: 'todos',
  priority: 'todos',
  overdueOnly: false,
  stoppedOnly: false,
  modality: 'todos',
};

const AppContext: React.Context<AppContextType | undefined> =
  (globalThis as any).__LICITACOES_APP_CONTEXT__ ||
  ((globalThis as any).__LICITACOES_APP_CONTEXT__ = createContext<AppContextType | undefined>(undefined));

const LOCAL_STORAGE_KEY = 'licitacoes_prefeitura_real_v7';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]);
  const [processes, setProcesses] = useState<Process[]>(() => {
    localStorage.removeItem('licitacoes_prefeitura_real');
    localStorage.removeItem('licitacoes_prefeitura_real_v2');
    localStorage.removeItem('licitacoes_prefeitura_real_v3');
    localStorage.removeItem('licitacoes_prefeitura_real_v4');
    localStorage.removeItem('licitacoes_prefeitura_real_v5');
    localStorage.removeItem('licitacoes_prefeitura_real_v6');
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Process[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(proc => {
            const hasOverlappingStages =
              proc.stages &&
              proc.stages.length > 1 &&
              proc.stages.every(s => s.targetStartDate === proc.stages[0].targetStartDate);

            if (!hasOverlappingStages) return proc;

            return {
              ...proc,
              stages: buildStagesForProcess({
                isoDate: proc.lastUpdated,
                movement: proc.currentMovement || 'EM TRAMITAÇÃO',
                sector: proc.currentSector || 'SECRETARIA',
                stageOrder: inferStageOrderFromText(proc.currentMovement || '', proc.currentSector || ''),
              }),
            };
          });
        }
      } catch (e) {
        console.error('Failed to parse saved processes', e);
      }
    }
    const bundled = bundledProcessesJson as unknown as Process[];
    return Array.isArray(bundled) && bundled.length > 0 ? bundled : MOCK_PROCESSES;
  });

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('licitacoes_auth_active') === 'true';
  });
  const [lockedSecretariat, setLockedSecretariat] = useState<string | null>(() => {
    const savedSec = sessionStorage.getItem('licitacoes_auth_sec');
    return savedSec && savedSec !== 'null' ? savedSec : null;
  });
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
  const [selectedStageInfo, setSelectedStageInfo] = useState<{ process: Process; stage: Stage } | null>(null);
  const [lastUpdatedTimestamp, setLastUpdatedTimestamp] = useState<string>('27/10/2026 10:55');
  const [isServerSynced, setIsServerSynced] = useState(false);
  const hasLocalApiRef = React.useRef<boolean>(false);
  const lastLocalWriteRef = React.useRef<number>(0);

  const syncToServer = (data: Process[]) => {
    lastLocalWriteRef.current = Date.now();
    if (!hasLocalApiRef.current) return;
    fetch('/api/processes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(() => {});
  };

  // Initial sync with local network server + periodic polling for Mayor's view (when running locally)
  useEffect(() => {
    let mounted = true;
    let interval: ReturnType<typeof setInterval> | null = null;

    fetch('/api/processes')
      .then(async res => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Static hosting mode');
        }
        return res.json();
      })
      .then((serverData: Process[]) => {
        if (!mounted) return;
        hasLocalApiRef.current = true;
        if (Array.isArray(serverData) && serverData.length > 0) {
          setProcesses(serverData);
        } else if (processes.length > 0) {
          // Push existing localStorage data to the shared network server
          syncToServer(processes);
        }
        setIsServerSynced(true);

        interval = setInterval(() => {
          // Do not overwrite local state if a local write happened in the last 8 seconds
          if (Date.now() - lastLocalWriteRef.current < 8000) return;

          fetch('/api/processes')
            .then(res => (res.ok ? res.json() : null))
            .then((latestData: Process[] | null) => {
              if (!mounted || !Array.isArray(latestData)) return;
              if (Date.now() - lastLocalWriteRef.current < 8000) return;
              setProcesses(prev => {
                if (JSON.stringify(prev) !== JSON.stringify(latestData)) {
                  return latestData;
                }
                return prev;
              });
            })
            .catch(() => {});
        }, 5000);
      })
      .catch(() => {
        hasLocalApiRef.current = false;
        if (mounted) setIsServerSynced(true);
      });

    return () => {
      mounted = false;
      if (interval) clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(processes));
    if (isServerSynced) {
      syncToServer(processes);
    }
  }, [processes, isServerSynced]);

  const switchUserRole = (role: UserProfile) => {
    const user = INITIAL_USERS.find(u => u.role === role) || INITIAL_USERS[0];
    setCurrentUser(user);
    if (role === 'prefeito' || role === 'admin') {
      setLockedSecretariat(null);
    }
  };

  const loginAsSecretariat = (secretariat: string | null) => {
    setIsAuthenticated(true);
    setLockedSecretariat(secretariat);
    sessionStorage.setItem('licitacoes_auth_active', 'true');
    sessionStorage.setItem('licitacoes_auth_sec', secretariat || 'null');

    if (secretariat) {
      setFilters(prev => ({ ...prev, secretariat }));
      setCurrentUser({
        id: `sec-${secretariat}`,
        name: secretariat,
        role: 'operador',
        department: secretariat,
        email: '',
      });
    } else {
      setFilters(prev => ({ ...prev, secretariat: 'todos' }));
      setCurrentUser(INITIAL_USERS[0]);
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setLockedSecretariat(null);
    sessionStorage.removeItem('licitacoes_auth_active');
    sessionStorage.removeItem('licitacoes_auth_sec');
    setSelectedProcessId(null);
    setSelectedStageInfo(null);
    setFilters(DEFAULT_FILTERS);
  };

  const resetFilters = () =>
    setFilters({
      ...DEFAULT_FILTERS,
      secretariat: lockedSecretariat || 'todos',
    });

  // Recalculate days since last movement based on 2026-10-26 and ensure non-overlapping stage dates
  const processedList = useMemo(() => {
    return processes.map(proc => {
      const inExecution = isProcessInExecution(proc.currentMovement, proc.overallStatus);
      const days = inExecution ? 0 : calculateCalendarDays(proc.lastUpdated, '2026-10-26');
      const isLongStopped = !inExecution && days > 15;
      const cleanSecretariat = formatSecretariatName(proc.secretariat);
      const exactSector = (proc.currentSector || proc.stoppage?.location || cleanSecretariat).trim();

      // Auto-repair stages if all stages had identical targetStartDate, if an active/completed stage was placed after HOJE, or if inExecution has incomplete stages
      const needsStageRebuild =
        !proc.stages ||
        proc.stages.length === 0 ||
        proc.stages.every(s => s.targetStartDate === proc.stages[0].targetStartDate) ||
        proc.stages.some(s => s.status !== 'nao_iniciada' && s.targetEndDate > '2026-10-26') ||
        (inExecution && proc.stages.some(s => s.status !== 'concluida'));

      const repairedStages = needsStageRebuild
        ? buildStagesForProcess({
            isoDate: proc.lastUpdated,
            movement: proc.currentMovement || 'EM TRAMITAÇÃO',
            sector: exactSector,
            stageOrder: inExecution ? 8 : inferStageOrderFromText(proc.currentMovement || '', exactSector),
          })
        : proc.stages;

      return {
        ...proc,
        secretariat: cleanSecretariat,
        currentSector: exactSector,
        managerInCharge: proc.managerInCharge || exactSector,
        overallStatus: inExecution ? 'concluido' : proc.overallStatus,
        stages: repairedStages,
        stoppage: {
          isStopped: !inExecution && (isLongStopped || Boolean(proc.stoppage?.isStopped)),
          daysStopped: days,
          stopDate: proc.lastUpdated,
          location: exactSector,
          reason: proc.currentMovement || proc.stoppage?.reason || 'Em tramitação',
          responsible: exactSector,
          nextAction: inExecution ? 'Em execução contratual' : (proc.stoppage?.nextAction || 'Dar andamento na fase atual'),
        }
      };
    });
  }, [processes]);

  // Filtered Processes Logic
  const filteredProcesses = useMemo(() => {
    return processedList.filter(p => {
      if (filters.search.trim()) {
        const query = filters.search.toLowerCase();
        const matchesQuery = 
          p.processNumber.toLowerCase().includes(query) ||
          p.object.toLowerCase().includes(query) ||
          (p.currentMovement && p.currentMovement.toLowerCase().includes(query)) ||
          (p.currentSector && p.currentSector.toLowerCase().includes(query)) ||
          p.secretariat.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }

      const activeSecFilter = lockedSecretariat || filters.secretariat;
      if (activeSecFilter !== 'todos' && p.secretariat !== activeSecFilter) {
        return false;
      }

      if (filters.overallStatus !== 'todos' && p.overallStatus !== filters.overallStatus) {
        return false;
      }

      if (filters.priority !== 'todos' && p.priority !== filters.priority) {
        return false;
      }

      if (filters.overdueOnly) {
        const isOverdue = p.overallStatus !== 'concluido' && (p.overallStatus === 'atrasado' || p.overallStatus === 'paralisado' || (p.stoppage?.daysStopped || 0) > 15);
        if (!isOverdue) return false;
      }

      if (filters.stoppedOnly) {
        const isStopped = p.overallStatus !== 'concluido' && (p.overallStatus === 'paralisado' || p.overallStatus === 'aguardando_providencia' || (p.stoppage?.daysStopped || 0) >= 7);
        if (!isStopped) return false;
      }

      return true;
    });
  }, [processedList, filters, lockedSecretariat]);

  // KPI Metrics Calculation (filtered by Secretariat & Search so KPIs reflect selected Secretariat)
  const secretariatFilteredList = useMemo(() => {
    const activeSecFilter = lockedSecretariat || filters.secretariat;
    return processedList.filter(p => {
      if (activeSecFilter !== 'todos' && p.secretariat !== activeSecFilter) {
        return false;
      }
      if (filters.search.trim()) {
        const query = filters.search.toLowerCase();
        const matchesQuery =
          p.processNumber.toLowerCase().includes(query) ||
          p.object.toLowerCase().includes(query) ||
          (p.currentMovement && p.currentMovement.toLowerCase().includes(query)) ||
          (p.currentSector && p.currentSector.toLowerCase().includes(query)) ||
          p.secretariat.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }
      return true;
    });
  }, [processedList, filters.secretariat, filters.search, lockedSecretariat]);

  const kpiMetrics = useMemo(() => {
    const total = secretariatFilteredList.length;
    const emAndamento = secretariatFilteredList.filter(p => p.overallStatus === 'em_andamento' || p.overallStatus === 'aguardando_providencia').length;
    const dentroDoPrazo = secretariatFilteredList.filter(p => p.overallStatus === 'concluido' || ((p.stoppage?.daysStopped || 0) <= 7 && Boolean(p.lastUpdated))).length;
    const atrasadas = secretariatFilteredList.filter(p => p.overallStatus !== 'concluido' && ((p.stoppage?.daysStopped || 0) > 15 || p.overallStatus === 'atrasado' || p.overallStatus === 'paralisado')).length;
    const aguardandoProvidencias = secretariatFilteredList.filter(p => p.overallStatus !== 'concluido' && (p.overallStatus === 'aguardando_providencia' || (p.stoppage?.daysStopped || 0) >= 7)).length;
    const concluidas = secretariatFilteredList.filter(p => p.overallStatus === 'concluido').length;

    return { total, emAndamento, dentroDoPrazo, atrasadas, aguardandoProvidencias, concluidas };
  }, [secretariatFilteredList]);

  const reliabilityScore = useMemo(() => {
    if (secretariatFilteredList.length === 0) return 100;
    let freshCount = 0;
    secretariatFilteredList.forEach(p => {
      const daysSinceUpdate = calculateCalendarDays(p.lastUpdated, '2026-10-26');
      if (daysSinceUpdate <= 10) {
        freshCount++;
      }
    });
    return Math.round((freshCount / secretariatFilteredList.length) * 100);
  }, [secretariatFilteredList]);

  // Action: Add Process
  const addProcess = (newProcessData: Omit<Process, 'id' | 'history'>) => {
    addProcessesBatch([newProcessData]);
  };

  const addProcessesBatch = (newProcessesList: Omit<Process, 'id' | 'history'>[]) => {
    if (newProcessesList.length === 0) return;
    const timestamp = '27/10/2026';
    lastLocalWriteRef.current = Date.now();

    const createdList: Process[] = newProcessesList.map((newProcessData, idx) => {
      const uniqueSuffix = `${idx}-${Math.random().toString(36).slice(2, 7)}`;
      const newId = `proc-${Date.now()}-${uniqueSuffix}`;

      const initialLog: AuditLog = {
        id: `log-${Date.now()}-${uniqueSuffix}`,
        processId: newId,
        timestamp: newProcessData.lastUpdated || '2026-10-27',
        userName: newProcessData.currentSector || currentUser.name,
        userRole: currentUser.role,
        action: 'Cadastro / Andamento Inicial',
        details: `${newProcessData.currentMovement || 'Processo cadastrado'} — Setor: ${newProcessData.currentSector || 'Secretaria'}`,
      };

      return {
        ...newProcessData,
        id: newId,
        history: [initialLog],
      };
    });

    setProcesses(prev => {
      const updated = [...createdList, ...prev];
      syncToServer(updated);
      return updated;
    });
    setLastUpdatedTimestamp(timestamp);
  };

  const syncSecretariatFromSheet = (
    secretariat: string,
    sheetProcesses: Omit<Process, 'id' | 'history'>[]
  ) => {
    if (!secretariat || sheetProcesses.length === 0) return;
    const cleanTargetSec = formatSecretariatName(secretariat);

    setProcesses(prev => {
      const existingSecList = prev.filter(
        p => formatSecretariatName(p.secretariat) === cleanTargetSec
      );
      const otherList = prev.filter(
        p => formatSecretariatName(p.secretariat) !== cleanTargetSec
      );

      const usedExistingIds = new Set<string>();
      let hasAnyChange = existingSecList.length !== sheetProcesses.length;

      const updatedSecList: Process[] = sheetProcesses.map((item, idx) => {
        const normNum = (item.processNumber || '').trim().toUpperCase();
        const normObj = (item.object || '').trim().toUpperCase();

        // Try exact match by processNumber + object first, then by processNumber
        let matched = existingSecList.find(
          e =>
            !usedExistingIds.has(e.id) &&
            (e.processNumber || '').trim().toUpperCase() === normNum &&
            (e.object || '').trim().toUpperCase() === normObj
        );
        if (!matched && normNum) {
          matched = existingSecList.find(
            e =>
              !usedExistingIds.has(e.id) &&
              (e.processNumber || '').trim().toUpperCase() === normNum
          );
        }

        if (matched) {
          usedExistingIds.add(matched.id);
          const changed =
            (matched.currentMovement || '') !== (item.currentMovement || '') ||
            (matched.currentSector || '') !== (item.currentSector || '') ||
            (matched.lastUpdated || '') !== (item.lastUpdated || '') ||
            (matched.object || '') !== (item.object || '') ||
            matched.overallStatus !== item.overallStatus;

          if (!changed) {
            return matched;
          }

          hasAnyChange = true;
          const syncLog: AuditLog = {
            id: `log-gsheet-${Date.now()}-${idx}`,
            processId: matched.id,
            timestamp: item.lastUpdated || new Date().toISOString().split('T')[0],
            userName: `Google Planilhas (${cleanTargetSec})`,
            userRole: 'operador',
            action: 'Sincronização Automática Google Planilhas',
            details: `Andamento: "${item.currentMovement}" | Setor: "${item.currentSector}"`,
          };

          return {
            ...matched,
            ...item,
            secretariat: cleanTargetSec,
            id: matched.id,
            history: [syncLog, ...(matched.history || [])],
          };
        }

        hasAnyChange = true;
        const uniqueSuffix = `${idx}-${Math.random().toString(36).slice(2, 7)}`;
        const newId = `proc-gsheet-${Date.now()}-${uniqueSuffix}`;
        const initialLog: AuditLog = {
          id: `log-gsheet-${Date.now()}-${uniqueSuffix}`,
          processId: newId,
          timestamp: item.lastUpdated || new Date().toISOString().split('T')[0],
          userName: `Google Planilhas (${cleanTargetSec})`,
          userRole: 'operador',
          action: 'Importado via Google Planilhas',
          details: `${item.currentMovement || 'Processo sincronizado'} — Setor: ${item.currentSector || cleanTargetSec}`,
        };

        return {
          ...item,
          secretariat: cleanTargetSec,
          id: newId,
          history: [initialLog],
        };
      });

      if (!hasAnyChange) {
        return prev;
      }

      lastLocalWriteRef.current = Date.now();
      const merged = [...updatedSecList, ...otherList];
      syncToServer(merged);
      setLastUpdatedTimestamp(
        new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
      );
      return merged;
    });
  };

  const clearAllProcesses = () => {
    setProcesses([]);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    syncToServer([]);
    setSelectedProcessId(null);
    setSelectedStageInfo(null);
    setLastUpdatedTimestamp(new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
  };

  // Action: Quick Movement Update (Secretariat transfer + Sector + Movement + Stage + Date)
  const updateQuickMovement = (
    processId: string,
    movement: string,
    sector: string,
    date: string,
    newSecretariat?: string,
    newStageOrder?: number
  ) => {
    lastLocalWriteRef.current = Date.now();
    setProcesses(prev => {
      const updated = prev.map(p => {
        if (p.id === processId) {
          const prevSec = p.secretariat;
          const targetSecretariat = newSecretariat
            ? formatSecretariatName(newSecretariat)
            : (matchOfficialSecretariat(sector) || p.secretariat);

          const finalSector = (sector || targetSecretariat).trim();
          const finalMovement = (movement || p.currentMovement || 'EM TRAMITAÇÃO').trim();

          const currentActiveStage = p.stages.find(
            s => s.status === 'em_andamento' || s.status === 'atrasada' || s.status === 'atencao'
          );
          const inExecution = newStageOrder === 8 || isProcessInExecution(finalMovement);
          const stageOrder =
            inExecution
              ? 8
              : newStageOrder && newStageOrder >= 1 && newStageOrder <= 7
                ? newStageOrder
                : currentActiveStage?.order || inferStageOrderFromText(finalMovement, finalSector);

          const updatedStages = buildStagesForProcess({
            isoDate: date,
            movement: finalMovement,
            sector: finalSector,
            stageOrder,
          });

          const daysStopped = inExecution ? 0 : calculateCalendarDays(date, '2026-10-26');
          const movUpper = finalMovement.toUpperCase();
          const overallStatus: ProcessOverallStatus =
            inExecution || (stageOrder === 7 && (movUpper.includes('CONCLU') || movUpper.includes('HOMOLOG')))
              ? 'concluido'
              : daysStopped > 15
                ? 'paralisado'
                : daysStopped >= 7 || movUpper.includes('RESSALVA')
                  ? 'aguardando_providencia'
                  : 'em_andamento';

          const secTransferred = prevSec !== targetSecretariat;
          const actionLabel = secTransferred
            ? `Movimentado de ${prevSec} ➔ ${targetSecretariat}`
            : `Atualização de Andamento / Fase (${targetSecretariat})`;

          const auditLog: AuditLog = {
            id: `log-${Date.now()}`,
            processId,
            timestamp: date,
            userName: finalSector,
            userRole: currentUser.role,
            action: actionLabel,
            details: `Fase ${stageOrder} — ${finalMovement} — Local/Setor: ${finalSector} (Secretaria Atual: ${targetSecretariat})`,
          };

          return {
            ...p,
            secretariat: targetSecretariat,
            currentMovement: finalMovement,
            currentSector: finalSector,
            managerInCharge: finalSector,
            lastUpdated: date,
            overallStatus,
            stages: updatedStages,
            history: [auditLog, ...p.history],
          };
        }
        return p;
      });
      syncToServer(updated);
      return updated;
    });
  };

  const updateProcess = (updatedProcess: Process, changeReason?: string) => {
    const timestamp = '26/10/2026';
    const auditLog: AuditLog = {
      id: `log-${Date.now()}`,
      processId: updatedProcess.id,
      timestamp,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: 'Edição de Dados',
      details: changeReason || 'Informações do processo atualizadas.',
    };

    setProcesses(prev => prev.map(p => {
      if (p.id === updatedProcess.id) {
        return {
          ...updatedProcess,
          history: [auditLog, ...p.history],
        };
      }
      return p;
    }));
  };

  const updateStage = (processId: string, stageId: string, updatedStageFields: Partial<Stage>, note?: string) => {
    const timestamp = '2026-10-26';
    setProcesses(prev => prev.map(p => {
      if (p.id === processId) {
        const stageIndex = p.stages.findIndex(s => s.id === stageId);
        if (stageIndex === -1) return p;

        const oldStage = p.stages[stageIndex];
        const newStage = { ...oldStage, ...updatedStageFields, lastUpdated: timestamp };

        const updatedStages = [...p.stages];
        updatedStages[stageIndex] = newStage;

        if (updatedStageFields.status === 'concluida' && !newStage.actualEndDate) {
          newStage.actualEndDate = timestamp;
        }

        if (updatedStageFields.status === 'concluida' && stageIndex < updatedStages.length - 1) {
          const nextStage = updatedStages[stageIndex + 1];
          if (nextStage.status === 'nao_iniciada') {
            updatedStages[stageIndex + 1] = {
              ...nextStage,
              status: 'em_andamento',
              actualStartDate: timestamp,
              lastUpdated: timestamp,
            };
          }
        }

        const auditLog: AuditLog = {
          id: `log-${Date.now()}`,
          processId,
          timestamp,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: `Etapa: ${oldStage.name}`,
          details: note || `Situação alterada para "${newStage.status}".`,
        };

        return {
          ...p,
          stages: updatedStages,
          lastUpdated: timestamp,
          history: [auditLog, ...p.history],
        };
      }
      return p;
    }));
  };

  const registerStoppage = (processId: string, stoppageData: Omit<StoppageInfo, 'daysStopped'>) => {
    const timestamp = '2026-10-26';
    setProcesses(prev => prev.map(p => {
      if (p.id === processId) {
        const auditLog: AuditLog = {
          id: `log-${Date.now()}`,
          processId,
          timestamp,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: 'Registro de Pendência / Paralisação',
          details: `${stoppageData.reason} — Local: ${stoppageData.location}`,
        };

        return {
          ...p,
          overallStatus: 'paralisado',
          currentMovement: stoppageData.reason,
          currentSector: stoppageData.location,
          stoppage: {
            ...stoppageData,
            daysStopped: 0,
            stopDate: stoppageData.stopDate || timestamp,
          },
          lastUpdated: stoppageData.stopDate || timestamp,
          history: [auditLog, ...p.history],
        };
      }
      return p;
    }));
  };

  const resolveStoppage = (processId: string, resolutionNote: string) => {
    const timestamp = '2026-10-26';
    setProcesses(prev => prev.map(p => {
      if (p.id === processId) {
        const auditLog: AuditLog = {
          id: `log-${Date.now()}`,
          processId,
          timestamp,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: 'Novo Andamento Registrado',
          details: resolutionNote,
        };

        return {
          ...p,
          overallStatus: 'em_andamento',
          currentMovement: resolutionNote,
          stoppage: undefined,
          lastUpdated: timestamp,
          history: [auditLog, ...p.history],
        };
      }
      return p;
    }));
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        switchUserRole,
        isAuthenticated,
        lockedSecretariat,
        loginAsSecretariat,
        logout,
        processes: processedList,
        filteredProcesses,
        filters,
        setFilters,
        resetFilters,
        selectedProcessId,
        setSelectedProcessId,
        selectedStageInfo,
        setSelectedStageInfo,
        addProcess,
        addProcessesBatch,
        syncSecretariatFromSheet,
        clearAllProcesses,
        updateProcess,
        updateQuickMovement,
        updateStage,
        registerStoppage,
        resolveStoppage,
        kpiMetrics,
        reliabilityScore,
        lastUpdatedTimestamp,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
