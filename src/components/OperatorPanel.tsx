import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Process, Stage, StageStatus, StoppageInfo } from '../types/licitacao';
import { formatDate } from '../utils/formatters';
import { 
  Zap, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  PauseCircle, 
  Send, 
  FileEdit,
  History,
  ShieldAlert
} from 'lucide-react';

export const OperatorPanel: React.FC = () => {
  const { filteredProcesses: processes, updateStage, registerStoppage } = useApp();

  const [selectedProcId, setSelectedProcId] = useState<string>(processes[0]?.id || '');
  const [selectedStageId, setSelectedStageId] = useState<string>('');
  
  // Quick update form fields
  const [newStatus, setNewStatus] = useState<StageStatus>('em_andamento');
  const [pendingReason, setPendingReason] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [movementNote, setMovementNote] = useState('');

  // Stoppage Modal states
  const [isStoppageModalOpen, setIsStoppageModalOpen] = useState(false);
  const [stopLocation, setStopLocation] = useState('Procuradoria Geral do Município');
  const [stopReason, setStopReason] = useState('');
  const [stopResponsible, setStopResponsible] = useState('');
  const [stopNextAction, setStopNextAction] = useState('');

  const selectedProcess = processes.find(p => p.id === selectedProcId);

  // When selected process changes, set stage to first ongoing or incomplete stage
  React.useEffect(() => {
    if (selectedProcess) {
      const activeStage = selectedProcess.stages.find(s => s.status === 'em_andamento' || s.status === 'atencao' || s.status === 'atrasada') || selectedProcess.stages[0];
      if (activeStage) {
        setSelectedStageId(activeStage.id);
        setNewStatus(activeStage.status);
        setPendingReason(activeStage.pendingReason || '');
        setNextAction(activeStage.nextAction || '');
      }
    }
  }, [selectedProcId]);

  const handleQuickUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcId || !selectedStageId) return;

    updateStage(selectedProcId, selectedStageId, {
      status: newStatus,
      pendingReason: pendingReason || undefined,
      nextAction: nextAction || undefined,
    }, movementNote || undefined);

    setMovementNote('');
    alert('Andamento registrado com sucesso!');
  };

  const handleRegisterStoppageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcId || !stopReason || !stopResponsible) return;

    registerStoppage(selectedProcId, {
      isStopped: true,
      stopDate: '2026-10-08',
      location: stopLocation,
      reason: stopReason,
      responsible: stopResponsible,
      nextAction: stopNextAction || 'Concluir providências pendentes',
    });

    setIsStoppageModalOpen(false);
    setStopReason('');
    setStopResponsible('');
    alert('Paralisação registrada com sucesso no sistema!');
  };

  return (
    <div className="space-y-6 mb-8">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-900 to-slate-900 rounded-2xl p-6 text-white shadow-lg border border-sky-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Zap className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-extrabold font-outfit text-white">
              PAINEL DO OPERADOR — ALIMENTAÇÃO E REGISTRO DE MOVIMENTAÇÕES
            </h2>
          </div>
          <p className="text-xs text-sky-200 mt-1 max-w-2xl">
            Área exclusiva para atualização simples e rápida de fases, inclusão de pendências e registros de movimentações sem alterar etapas.
          </p>
        </div>

        <button
          onClick={() => setIsStoppageModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all shrink-0"
        >
          <PauseCircle className="w-4 h-4" />
          <span>Registrar Paralisação de Processo</span>
        </button>
      </div>

      {/* Main Grid: Quick Update Form + Pending Updates List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Quick Update Workflow Form */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-md p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold font-outfit text-slate-900 flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-sky-600" />
              REGISTRAR ANDAMENTO DA LICITAÇÃO
            </h3>
            <span className="text-xs font-semibold text-slate-500">Fluxo em 3 Passos</span>
          </div>

          <form onSubmit={handleQuickUpdate} className="space-y-4">
            
            {/* Step 1: Select Process */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                1. Selecionar Processo Licitatório
              </label>
              <select
                value={selectedProcId}
                onChange={(e) => setSelectedProcId(e.target.value)}
                className="w-full text-xs font-semibold p-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-900"
              >
                {processes.map(proc => (
                  <option key={proc.id} value={proc.id}>
                    {proc.processNumber} — {proc.object.slice(0, 60)}... ({proc.secretariat})
                  </option>
                ))}
              </select>
            </div>

            {selectedProcess && (
              <>
                {/* Step 2: Select Stage */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    2. Selecionar Etapa em Andamento
                  </label>
                  <select
                    value={selectedStageId}
                    onChange={(e) => {
                      setSelectedStageId(e.target.value);
                      const stg = selectedProcess.stages.find(s => s.id === e.target.value);
                      if (stg) {
                        setNewStatus(stg.status);
                        setPendingReason(stg.pendingReason || '');
                        setNextAction(stg.nextAction || '');
                      }
                    }}
                    className="w-full text-xs font-semibold p-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white text-slate-900"
                  >
                    {selectedProcess.stages.map(stg => (
                      <option key={stg.id} value={stg.id}>
                        {stg.name} [{stg.status.toUpperCase()}] — Responsible: {stg.responsibleSector}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Step 3: Update fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Situação da Etapa
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as StageStatus)}
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 font-bold"
                    >
                      <option value="concluida">🟢 Concluída (Inicia próxima etapa)</option>
                      <option value="em_andamento">🔵 Em Andamento Normal</option>
                      <option value="atencao">🟡 Exige Atenção</option>
                      <option value="atrasada">🔴 Atrasada</option>
                      <option value="dispensada">🟣 Dispensada / Não Aplicável</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Próxima Providência
                    </label>
                    <input
                      type="text"
                      value={nextAction}
                      onChange={(e) => setNextAction(e.target.value)}
                      placeholder="Ex: Concluir minuta do contrato..."
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Motivo de Pendência / Justificativa (opcional)
                    </label>
                    <input
                      type="text"
                      value={pendingReason}
                      onChange={(e) => setPendingReason(e.target.value)}
                      placeholder="Descreva o motivo caso haja retenção ou pendência..."
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Observação de Movimentação (Registrado no Histórico Imutável)
                    </label>
                    <textarea
                      rows={2}
                      value={movementNote}
                      onChange={(e) => setMovementNote(e.target.value)}
                      placeholder="Ex: Documentos recebidos via memorando nº 412/2026 e encaminhados para publicação."
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                  >
                    <Send className="w-4 h-4" />
                    <span>Salvar Andamento no Histórico</span>
                  </button>
                </div>
              </>
            )}

          </form>
        </div>

        {/* Right 1 Col: Recent Operator Activity & Needing Update Queue */}
        <div className="space-y-4">
          
          {/* Box: Processes Needing Update */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-4">
            <h4 className="text-xs font-bold font-outfit uppercase tracking-wider text-amber-800 flex items-center gap-1.5 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              PROCESSOS SEM ATUALIZAÇÃO RECENTE
            </h4>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {processes.filter(p => p.stoppage?.daysStopped ? p.stoppage.daysStopped >= 4 : false).slice(0, 5).map(proc => (
                <div
                  key={proc.id}
                  onClick={() => setSelectedProcId(proc.id)}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-sky-400 bg-slate-50 hover:bg-sky-50 transition-all cursor-pointer text-xs"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900">{proc.processNumber}</span>
                    <span className="text-[10px] font-extrabold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded">
                      {proc.stoppage?.daysStopped}d sem atualizar
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 line-clamp-1">{proc.object}</p>
                  <p className="text-[10px] text-slate-500 mt-1">Setor: {proc.stoppage?.location}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Box: Latest History Log Activity */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-4">
            <h4 className="text-xs font-bold font-outfit uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-3">
              <History className="w-4 h-4 text-sky-600" />
              ÚLTIMAS MOVIMENTAÇÕES NO PAINEL
            </h4>

            <div className="space-y-2 text-xs">
              {processes.flatMap(p => p.history).sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 5).map(log => (
                <div key={log.id} className="p-2 border-b border-slate-100 last:border-none">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-bold text-slate-800">{log.userName}</span>
                    <span>{log.timestamp}</span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{log.action}</p>
                  <p className="text-[10px] text-slate-500 line-clamp-1">{log.details}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Modal: Register Stoppage */}
      {isStoppageModalOpen && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-extrabold font-outfit text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                REGISTRAR PARALISAÇÃO DE PROCESSO
              </h3>
              <button onClick={() => setIsStoppageModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterStoppageSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Processo Licitatório</label>
                <select
                  value={selectedProcId}
                  onChange={(e) => setSelectedProcId(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs"
                >
                  {processes.map(p => (
                    <option key={p.id} value={p.id}>{p.processNumber} — {p.object.slice(0, 50)}...</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Local / Setor Onde Está Parado</label>
                <input
                  type="text"
                  value={stopLocation}
                  onChange={(e) => setStopLocation(e.target.value)}
                  placeholder="Ex: Procuradoria Geral / Setor de Finanças / CPL"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Motivo Detalhado da Paralisação</label>
                <textarea
                  rows={3}
                  value={stopReason}
                  onChange={(e) => setStopReason(e.target.value)}
                  placeholder="Ex: Aguardando parecer jurídico conclusivo referente a recurso interposto..."
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Servidor Responsável</label>
                  <input
                    type="text"
                    value={stopResponsible}
                    onChange={(e) => setStopResponsible(e.target.value)}
                    placeholder="Ex: Dr. Carlos Mendes"
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Próxima Providência</label>
                  <input
                    type="text"
                    value={stopNextAction}
                    onChange={(e) => setStopNextAction(e.target.value)}
                    placeholder="Ex: Emitir parecer"
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsStoppageModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
                >
                  Confirmar Paralisação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
