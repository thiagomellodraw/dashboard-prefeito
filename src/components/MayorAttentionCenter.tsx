import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/formatters';
import { SECRETARIAS_MUNICIPAIS } from '../utils/constants';
import { 
  AlertOctagon, 
  Clock, 
  MapPin, 
  Building2, 
  ArrowRight, 
  CheckCircle2,
  Calendar,
  Sparkles,
  Maximize2,
  Minimize2,
  Search,
  Tv,
  Filter,
  XCircle
} from 'lucide-react';

interface MayorAttentionCenterProps {
  forceFullscreen?: boolean;
  onExitForceFullscreen?: () => void;
}

export const MayorAttentionCenter: React.FC<MayorAttentionCenterProps> = ({
  forceFullscreen = false,
  onExitForceFullscreen
}) => {
  const { processes, filteredProcesses, setSelectedProcessId, filters, setFilters, lockedSecretariat } = useApp();
  const [isLocalFullscreen, setIsLocalFullscreen] = useState(false);
  const [statusQuickFilter, setStatusQuickFilter] = useState<'todos' | 'criticos' | 'atencao' | 'recentes' | 'execucao'>('todos');

  const isFullscreen = forceFullscreen || isLocalFullscreen;

  // All secretariats in the official order + any extra from imported spreadsheets
  const secretariatOptions = useMemo(() => {
    const counts = new Map<string, number>();
    processes.forEach(p => {
      const sec = p.secretariat || 'Administração';
      counts.set(sec, (counts.get(sec) || 0) + 1);
    });

    const allNames = new Set<string>([
      ...SECRETARIAS_MUNICIPAIS,
      ...Array.from(counts.keys()),
    ]);

    return Array.from(allNames).map(name => ({
      name,
      count: counts.get(name) || 0,
    }));
  }, [processes]);

  // Secretariats that actually have processes (for quick-click buttons)
  const activeSecretariats = useMemo(() => {
    return secretariatOptions.filter(s => s.count > 0);
  }, [secretariatOptions]);

  const enterFullscreen = useCallback(async () => {
    setIsLocalFullscreen(true);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore if browser blocks requestFullscreen
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    setIsLocalFullscreen(false);
    if (onExitForceFullscreen) {
      onExitForceFullscreen();
    }
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  }, [onExitForceFullscreen]);

  // Listen for ESC or browser exiting fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsLocalFullscreen(false);
        if (onExitForceFullscreen) onExitForceFullscreen();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        exitFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, exitFullscreen, onExitForceFullscreen]);

  // Sort processes by days since last movement (most stopped first, concluded/in-execution last)
  const sortedProcesses = React.useMemo(() => {
    return [...filteredProcesses].sort((a, b) => {
      const aDone = a.overallStatus === 'concluido' ? 1 : 0;
      const bDone = b.overallStatus === 'concluido' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const daysA = a.stoppage?.daysStopped || 0;
      const daysB = b.stoppage?.daysStopped || 0;
      return daysB - daysA;
    });
  }, [filteredProcesses]);

  // Quick status counters
  const stats = React.useMemo(() => {
    let criticos = 0;
    let atencao = 0;
    let recentes = 0;
    let execucao = 0;

    sortedProcesses.forEach(proc => {
      const isConcluded = proc.overallStatus === 'concluido';
      const hasDate = Boolean(proc.lastUpdated && proc.lastUpdated.trim());
      const stoppedDays = hasDate && !isConcluded ? (proc.stoppage?.daysStopped || 0) : 0;
      if (isConcluded) {
        execucao++;
      } else if (hasDate && stoppedDays > 15) {
        criticos++;
      } else if (!hasDate || (stoppedDays >= 7 && stoppedDays <= 15)) {
        atencao++;
      } else {
        recentes++;
      }
    });

    return { total: sortedProcesses.length, criticos, atencao, recentes, execucao };
  }, [sortedProcesses]);

  // Apply quick status filter
  const displayedProcesses = React.useMemo(() => {
    if (statusQuickFilter === 'todos') return sortedProcesses;
    return sortedProcesses.filter(proc => {
      const isConcluded = proc.overallStatus === 'concluido';
      const hasDate = Boolean(proc.lastUpdated && proc.lastUpdated.trim());
      const stoppedDays = hasDate && !isConcluded ? (proc.stoppage?.daysStopped || 0) : 0;
      if (statusQuickFilter === 'execucao') return isConcluded;
      if (isConcluded) return false;
      if (statusQuickFilter === 'criticos') return hasDate && stoppedDays > 15;
      if (statusQuickFilter === 'atencao') return !hasDate || (stoppedDays >= 7 && stoppedDays <= 15);
      if (statusQuickFilter === 'recentes') return hasDate && stoppedDays < 7;
      return true;
    });
  }, [sortedProcesses, statusQuickFilter]);

  if (sortedProcesses.length === 0 && !isFullscreen) {
    return null;
  }

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 text-white overflow-y-auto p-4 sm:p-6 lg:p-8'
          : 'bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-5 sm:p-6 text-white shadow-xl mb-6 border border-slate-700 relative overflow-hidden'
      }
    >
      {/* Background glow decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 border-b border-slate-700/80 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={`${isFullscreen ? 'text-xl sm:text-2xl' : 'text-lg'} font-extrabold font-outfit tracking-tight text-white`}>
                ONDE OS PROCESSOS ESTÃO AGORA — VISÃO RÁPIDA DO PREFEITO
              </h2>
              <span className="text-[11px] font-bold bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full uppercase">
                {displayedProcesses.length} Processos Monitorados
              </span>
              {isFullscreen && (
                <span className="text-[10px] font-extrabold bg-sky-500/20 text-sky-300 border border-sky-500/40 px-2.5 py-0.5 rounded-full uppercase flex items-center gap-1">
                  <Tv className="w-3 h-3" /> Modo Observatório • Tela Cheia
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Ordenados automaticamente pelos processos que estão há mais dias sem movimentação no setor
            </p>
          </div>
        </div>

        {/* Right Controls: Sort Badge + Fullscreen Toggle Button */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="text-xs font-semibold text-amber-300/90 flex items-center gap-1 bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-800/50">
            <Sparkles className="w-3.5 h-3.5" /> Ordenado por Tempo no Setor
          </span>

          {isFullscreen ? (
            <button
              type="button"
              onClick={exitFullscreen}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold uppercase tracking-wide shadow-lg shadow-rose-900/40 transition-all cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Sair da Tela Cheia (ESC)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={enterFullscreen}
              title="Abrir somente esta visão em Tela Cheia (igual ao Observatório Digital)"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold uppercase tracking-wide shadow-md shadow-sky-900/30 transition-all cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Tela Cheia (Modo TV)</span>
            </button>
          )}
        </div>
      </div>

      {/* FILTRAR PAINEL POR SECRETARIA (Inside Fullscreen Mode) */}
      {isFullscreen && !lockedSecretariat && (
        <div className="bg-slate-900/95 rounded-2xl border border-slate-700/90 shadow-lg p-4 mb-5 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Left label & current status */}
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold font-outfit uppercase tracking-wider text-white">
                    Filtrar Painel por Secretaria
                  </span>
                  {filters.secretariat !== 'todos' && (
                    <span className="text-[11px] font-bold bg-sky-500 text-slate-950 px-2.5 py-0.5 rounded-full">
                      Exibindo: {filters.secretariat}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  Clique em uma Secretaria abaixo ou escolha na lista para visualizar apenas os processos dela em Tela Cheia
                </p>
              </div>
            </div>

            {/* Right: Search + Dropdown selector + Reset button */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative min-w-[220px] sm:min-w-[250px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar nº processo, objeto ou setor..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-slate-800 border border-slate-600 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="relative min-w-[240px] sm:min-w-[290px]">
                <Filter className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={filters.secretariat}
                  onChange={(e) => setFilters(prev => ({ ...prev, secretariat: e.target.value }))}
                  className="w-full pl-8 pr-4 py-2 text-xs font-bold bg-slate-800 border border-slate-600 rounded-xl text-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all cursor-pointer"
                >
                  <option value="todos">Todas as Secretarias ({processes.length} processos)</option>
                  {secretariatOptions.map(sec => (
                    <option key={sec.name} value={sec.name}>
                      {sec.name} ({sec.count})
                    </option>
                  ))}
                </select>
              </div>

              {filters.secretariat !== 'todos' && (
                <button
                  type="button"
                  onClick={() => setFilters(prev => ({ ...prev, secretariat: 'todos' }))}
                  className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-rose-300 bg-rose-950/70 hover:bg-rose-900 border border-rose-700/70 rounded-xl transition-all shrink-0 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Ver Todas</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick-Select Pills for Secretariats that have processes */}
          {activeSecretariats.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-3 mt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setFilters(prev => ({ ...prev, secretariat: 'todos' }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filters.secretariat === 'todos'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                Todas ({processes.length})
              </button>

              {activeSecretariats.map(sec => {
                const isSelected = filters.secretariat === sec.name;
                return (
                  <button
                    key={sec.name}
                    type="button"
                    onClick={() => setFilters(prev => ({ ...prev, secretariat: isSelected ? 'todos' : sec.name }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-sky-500 text-slate-950 shadow-sm font-extrabold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700'
                    }`}
                  >
                    <span>{sec.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                        isSelected ? 'bg-slate-950 text-sky-300' : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {sec.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick Filter & Status Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-5 relative z-10">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusQuickFilter('todos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
              statusQuickFilter === 'todos'
                ? 'bg-white text-slate-900 border-white shadow-sm'
                : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            Todos ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusQuickFilter('criticos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
              statusQuickFilter === 'criticos'
                ? 'bg-rose-600 text-white border-rose-500 shadow-sm'
                : 'bg-rose-950/50 text-rose-300 border-rose-800/60 hover:bg-rose-900/50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Parados &gt; 15 dias ({stats.criticos})
          </button>
          <button
            type="button"
            onClick={() => setStatusQuickFilter('atencao')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
              statusQuickFilter === 'atencao'
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                : 'bg-amber-950/50 text-amber-300 border-amber-800/60 hover:bg-amber-900/50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Em Atenção / Sem Data ({stats.atencao})
          </button>
          <button
            type="button"
            onClick={() => setStatusQuickFilter('recentes')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
              statusQuickFilter === 'recentes'
                ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-sm'
                : 'bg-sky-950/50 text-sky-300 border-sky-800/60 hover:bg-sky-900/50'
            }`}
          >
            Recentes &lt; 7 dias ({stats.recentes})
          </button>
          <button
            type="button"
            onClick={() => setStatusQuickFilter('execucao')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
              statusQuickFilter === 'execucao'
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                : 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Em Execução / Concluídos ({stats.execucao})
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {displayedProcesses.length === 0 ? (
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-10 text-center text-slate-400 text-sm">
          Nenhum processo encontrado para o filtro selecionado.
        </div>
      ) : (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 ${isFullscreen ? 'xl:grid-cols-4' : ''} gap-4 relative z-10`}>
          {displayedProcesses.map(proc => {
            const isConcluded = proc.overallStatus === 'concluido';
            const hasDate = Boolean(proc.lastUpdated && proc.lastUpdated.trim());
            const stoppedDays = hasDate && !isConcluded ? (proc.stoppage?.daysStopped || 0) : 0;
            const isCritical = !isConcluded && hasDate && stoppedDays > 15;
            const isAttention = !isConcluded && (!hasDate || (stoppedDays >= 7 && stoppedDays <= 15));

            return (
              <div
                key={proc.id}
                onClick={() => setSelectedProcessId(proc.id)}
                className={`bg-slate-800/95 rounded-xl p-4 border transition-all flex flex-col justify-between group shadow-lg cursor-pointer ${
                  isConcluded
                    ? 'border-emerald-500/50 hover:border-emerald-400'
                    : isCritical 
                      ? 'border-rose-500/60 hover:border-rose-400' 
                      : isAttention 
                        ? 'border-amber-500/50 hover:border-amber-400' 
                        : 'border-slate-700 hover:border-sky-400'
                }`}
              >
                <div>
                  {/* Header tag: Process Number + Days Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-extrabold tracking-wider text-sky-300 bg-slate-900 px-2.5 py-1 rounded border border-slate-700 font-outfit">
                      PROC: {proc.processNumber}
                    </span>
                    
                    {isConcluded ? (
                      <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> EM EXECUÇÃO / CONCLUÍDO
                      </span>
                    ) : !hasDate ? (
                      <span className="text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" /> AGUARDANDO DATA
                      </span>
                    ) : isCritical ? (
                      <span className="text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2.5 py-1 rounded-full flex items-center gap-1 animate-pulse">
                        <Clock className="w-3 h-3 text-rose-400" /> PARADO HÁ {stoppedDays} DIAS
                      </span>
                    ) : isAttention ? (
                      <span className="text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" /> {stoppedDays} DIAS NO SETOR
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> {stoppedDays} DIAS (RECENTE)
                      </span>
                    )}
                  </div>

                  {/* Description / Object */}
                  <h3 className="text-xs font-extrabold text-white mb-3 leading-snug group-hover:text-amber-300 transition-colors uppercase">
                    {proc.object}
                  </h3>

                  {/* Essential Info Box: SETOR + ANDAMENTO + SECRETARIA */}
                  <div className="space-y-2 text-[11px] text-slate-300 mb-3 bg-slate-900/80 p-3 rounded-lg border border-slate-700/70">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <strong>Onde está (Setor):</strong>
                      </span>
                      <span className="font-extrabold text-sky-300 bg-sky-950/80 px-2 py-0.5 rounded border border-sky-800">
                        {proc.currentSector || proc.stoppage?.location}
                      </span>
                    </div>

                    <div className="pt-1.5 border-t border-slate-800/80">
                      <span className="text-[10px] uppercase font-bold text-amber-400 block mb-0.5">
                        Andamento Atual Informado:
                      </span>
                      <p className="text-white font-bold uppercase text-xs leading-snug">
                        {proc.currentMovement || proc.stoppage?.reason}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80 text-slate-400">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{proc.secretariat}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Footer Action */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-700/80 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <Calendar className="w-3.5 h-3.5 text-sky-400" />
                    <span>Última Data: <strong>{formatDate(proc.lastUpdated)}</strong></span>
                  </div>

                  <span className="flex items-center gap-1 text-xs font-bold text-amber-400 group-hover:translate-x-0.5 transition-transform">
                    <span>Ver Processo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
