import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatDate, calculateBusinessDays } from '../utils/formatters';
import { STAGE_STATUS_COLORS, SECRETARIAS_MUNICIPAIS, DEFAULT_STAGES_TEMPLATE } from '../utils/constants';
import { 
  X, 
  Building2, 
  Clock, 
  History, 
  ChevronRight,
  AlertOctagon,
  MapPin,
  Send,
  ArrowRightLeft,
  Layers
} from 'lucide-react';

export const ProcessDetailModal: React.FC = () => {
  const { 
    processes, 
    selectedProcessId, 
    setSelectedProcessId, 
    setSelectedStageInfo,
    updateQuickMovement
  } = useApp();

  const [activeTab, setActiveTab] = useState<'etapas' | 'historico'>('etapas');
  const [newSecretariat, setNewSecretariat] = useState('');
  const [newStageOrder, setNewStageOrder] = useState<number>(1);
  const [newMovement, setNewMovement] = useState('');
  const [newSector, setNewSector] = useState('');
  const [newDate, setNewDate] = useState('2026-10-26');
  const [showQuickEdit, setShowQuickEdit] = useState(false);

  const process = processes.find(p => p.id === selectedProcessId);

  const activeStage = process?.stages.find(
    s => s.status === 'em_andamento' || s.status === 'atrasada' || s.status === 'atencao'
  ) || process?.stages[0];

  useEffect(() => {
    if (process) {
      setNewSecretariat(process.secretariat);
      setNewSector(process.currentSector || process.secretariat);
      setNewMovement(process.currentMovement || '');
      setNewDate('2026-10-26');
      const currentOrder =
        process.stages.find(s => s.status === 'em_andamento' || s.status === 'atrasada' || s.status === 'atencao')?.order || 1;
      setNewStageOrder(currentOrder);
      setShowQuickEdit(true);
    }
  }, [selectedProcessId, process?.id]);

  if (!selectedProcessId || !process) return null;

  const completedCount = process.stages.filter(s => s.status === 'concluida' || s.status === 'dispensada').length;
  const progressPercent = Math.round((completedCount / process.stages.length) * 100);

  const daysStopped = process.stoppage?.daysStopped || 0;
  const businessDaysStopped = process.lastUpdated 
    ? calculateBusinessDays(process.lastUpdated, '2026-10-26') 
    : 0;

  const handleSaveQuickMovement = (e: React.FormEvent) => {
    e.preventDefault();
    const finalMov = (newMovement.trim() || process.currentMovement || 'EM TRAMITAÇÃO').toUpperCase();
    const finalSec = (newSector.trim() || newSecretariat || process.secretariat).toUpperCase();
    updateQuickMovement(
      process.id,
      finalMov,
      finalSec,
      newDate,
      newSecretariat || process.secretariat,
      newStageOrder
    );
    setShowQuickEdit(false);
  };

  const handleDirectStageChange = (order: number, e: React.MouseEvent) => {
    e.stopPropagation();
    updateQuickMovement(
      process.id,
      process.currentMovement || 'EM TRAMITAÇÃO',
      process.currentSector || process.secretariat,
      process.lastUpdated || '2026-10-26',
      process.secretariat,
      order
    );
    setNewStageOrder(order);
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Top Header */}
        <div className="p-5 bg-slate-900 text-white flex items-start justify-between gap-4 border-b border-slate-800 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-extrabold bg-sky-500/20 text-sky-300 border border-sky-500/40 px-2.5 py-0.5 rounded-md font-outfit uppercase">
                PROCESSO Nº {process.processNumber}
              </span>
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                {process.secretariat}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-extrabold font-outfit text-white leading-tight uppercase">
              {process.object}
            </h2>
          </div>

          <button
            onClick={() => setSelectedProcessId(null)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto">

        {/* PROMINENT STATUS BOX FOR MAYOR (ONDE O PROCESSO ESTÁ AGORA) */}
        <div className={`p-4 sm:p-5 border-b relative ${
          process.overallStatus === 'concluido'
            ? 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 text-white border-emerald-800'
            : daysStopped > 15 
              ? 'bg-gradient-to-r from-rose-950 via-rose-900 to-slate-900 text-white border-rose-800'
              : 'bg-gradient-to-r from-slate-800 to-slate-900 text-white border-slate-700'
        }`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className={`p-2 rounded-lg text-white ${
                process.overallStatus === 'concluido'
                  ? 'bg-emerald-500 text-slate-950'
                  : daysStopped > 15
                    ? 'bg-rose-500 animate-bounce'
                    : 'bg-amber-500 text-slate-950'
              }`}>
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold font-outfit tracking-wide text-white uppercase">
                  {process.overallStatus === 'concluido'
                    ? 'EM EXECUÇÃO / LICITAÇÃO 100% CONCLUÍDA'
                    : process.lastUpdated && process.lastUpdated.trim()
                      ? `NO SETOR HÁ ${daysStopped} DIAS CORRIDOS (${businessDaysStopped} DIAS ÚTEIS)`
                      : 'AGUARDANDO DATA DA ÚLTIMA MOVIMENTAÇÃO'}
                </h3>
                <p className="text-xs text-slate-300">
                  {process.overallStatus === 'concluido' ? (
                    <strong>Processo já passou por todas as 7 fases da licitação e encontra-se em execução</strong>
                  ) : process.lastUpdated && process.lastUpdated.trim() ? (
                    <>Última movimentação registrada em <strong>{formatDate(process.lastUpdated)}</strong></>
                  ) : (
                    <strong>Sem data informada na planilha da Secretaria</strong>
                  )}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setNewSecretariat(process.secretariat);
                setNewSector(process.currentSector || process.secretariat);
                setNewMovement(process.currentMovement || '');
                setNewStageOrder(activeStage?.order || 1);
                setShowQuickEdit(!showQuickEdit);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold rounded-xl shadow-md transition-all shrink-0"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Movimentar Secretaria / Mudar Fase</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/70 p-3.5 rounded-xl border border-white/10 text-xs">
            <div>
              <span className="text-[10px] font-bold text-sky-400 uppercase block mb-0.5">Secretaria Atual / Setor</span>
              <span className="font-extrabold text-white text-sm flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{process.secretariat} ({process.currentSector || process.stoppage?.location})</span>
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-emerald-400 uppercase block mb-0.5">Fase Atual (Lei 14.133/2021)</span>
              <span className="font-extrabold text-emerald-300 text-sm flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{activeStage?.name || '1. Formalização da Demanda (DFD)'}</span>
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-amber-400 uppercase block mb-0.5">Andamento Atual Informado</span>
              <span className="font-extrabold text-amber-200 text-sm uppercase">
                {process.currentMovement || process.stoppage?.reason}
              </span>
            </div>
          </div>

          {/* Quick Update Form Inside Modal */}
          {showQuickEdit && (
            <form onSubmit={handleSaveQuickMovement} className="mt-3 p-4 bg-slate-900 rounded-xl border border-sky-500/50 space-y-3.5 text-xs shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <p className="font-extrabold text-sky-300 uppercase flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4" />
                  Movimentar Processo para outra Secretaria / Alterar Fase Atual:
                </p>
                <span className="text-[10px] text-slate-400">
                  Ao mudar a Secretaria, o processo passa a pertencer a ela até nova movimentação
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-sky-300 font-bold mb-1">
                    1. Para qual Secretaria / Órgão vai (Onde está agora)
                  </label>
                  <select
                    value={newSecretariat}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewSecretariat(val);
                      setNewSector(val);
                    }}
                    className="w-full p-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    {SECRETARIAS_MUNICIPAIS.map(sec => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-emerald-300 font-bold mb-1">
                    2. Fase Atual do Processo (Lei 14.133/2021)
                  </label>
                  <select
                    value={newStageOrder}
                    onChange={(e) => setNewStageOrder(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    {DEFAULT_STAGES_TEMPLATE.map(stg => (
                      <option key={stg.order} value={stg.order}>{stg.name}</option>
                    ))}
                    <option value={8}>✅ Em Execução / Licitação 100% Concluída</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">
                    3. Setor / Departamento Específico
                  </label>
                  <input
                    type="text"
                    value={newSector}
                    onChange={(e) => setNewSector(e.target.value)}
                    placeholder="Ex: DEPLAN, SEJUR, Contratações"
                    className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">
                    4. Novo Andamento / Providência
                  </label>
                  <input
                    type="text"
                    value={newMovement}
                    onChange={(e) => setNewMovement(e.target.value)}
                    placeholder="Ex: ENCAMINHADO PARA PARECER"
                    className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">
                    5. Data da Movimentação
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="flex-1 p-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                      required
                    />
                    <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg flex items-center gap-1.5 shadow-md transition-all">
                      <Send className="w-3.5 h-3.5" /> Salvar
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Progress Bar */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Avanço nas 7 Fases da Lei 14.133/2021 ({completedCount} de {process.stages.length} fases concluídas)</span>
              <span className="font-outfit text-sky-700 text-sm">{progressPercent}%</span>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-sky-600 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 bg-white border-b border-slate-200 text-xs font-bold text-slate-600">
          <button
            onClick={() => setActiveTab('etapas')}
            className={`py-3 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'etapas' 
                ? 'border-sky-600 text-sky-700 font-extrabold' 
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Fases do Processo ({process.stages.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('historico')}
            className={`py-3 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'historico' 
                ? 'border-sky-600 text-sky-700 font-extrabold' 
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico de Andamentos ({process.history.length})</span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="p-5">
          
          {activeTab === 'etapas' && (
            <div className="space-y-2.5">
              {process.stages.map((stg) => {
                const config = STAGE_STATUS_COLORS[stg.status];
                const isCurrentActiveStage = activeStage?.order === stg.order;
                return (
                  <div
                    key={stg.id}
                    onClick={() => setSelectedStageInfo({ process, stage: stg })}
                    className={`p-3.5 rounded-xl border transition-all hover:shadow-md cursor-pointer flex items-center justify-between gap-3 ${config.bg} ${config.border}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg font-bold text-xs ${config.text} bg-white shadow-2xs shrink-0`}>
                        Fase {stg.order}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-bold text-slate-900">
                            {stg.name}
                          </h4>
                          <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${config.text} bg-white border ${config.border}`}>
                            {stg.status.replace('_', ' ')}
                          </span>
                          {isCurrentActiveStage && (
                            <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-sky-600 text-white">
                              FASE ATUAL
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Setor: <strong>{stg.responsibleSector}</strong>
                        </p>

                        {stg.pendingReason && (
                          <p className="text-[11px] text-amber-950 font-bold mt-1 bg-white/80 px-2 py-1 rounded border border-amber-300 uppercase">
                            ➜ {stg.pendingReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isCurrentActiveStage && (
                        <button
                          type="button"
                          onClick={(e) => handleDirectStageChange(stg.order, e)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-sky-600 text-slate-700 hover:text-white border border-slate-300 hover:border-sky-600 transition-all shadow-2xs"
                        >
                          Definir como Fase Atual
                        </button>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'historico' && (
            <div className="space-y-3">
              {process.history.map((log) => (
                <div key={log.id} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span className="text-[11px] text-slate-500 font-bold">{formatDate(log.timestamp)}</span>
                  </div>
                  <p className="text-xs font-bold text-sky-900 uppercase">{log.details}</p>
                </div>
              ))}
            </div>
          )}

        </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <span>Data da última atualização: <strong>{formatDate(process.lastUpdated)}</strong></span>
          <button
            onClick={() => setSelectedProcessId(null)}
            className="px-4 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-all"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
