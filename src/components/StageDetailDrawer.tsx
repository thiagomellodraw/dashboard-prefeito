import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StageStatus } from '../types/licitacao';
import { formatDate } from '../utils/formatters';
import { STAGE_STATUS_COLORS } from '../utils/constants';
import { X, CheckCircle2, Clock, AlertTriangle, UserCheck, Calendar, ArrowRight, Save } from 'lucide-react';

export const StageDetailDrawer: React.FC = () => {
  const { selectedStageInfo, setSelectedStageInfo, currentUser, updateStage } = useApp();

  if (!selectedStageInfo) return null;

  const { process, stage } = selectedStageInfo;
  
  const [status, setStatus] = useState<StageStatus>(stage.status);
  const [actualStartDate, setActualStartDate] = useState(stage.actualStartDate || '');
  const [actualEndDate, setActualEndDate] = useState(stage.actualEndDate || '');
  const [pendingReason, setPendingReason] = useState(stage.pendingReason || '');
  const [nextAction, setNextAction] = useState(stage.nextAction || '');
  const [note, setNote] = useState('');

  const handleSave = () => {
    updateStage(process.id, stage.id, {
      status,
      actualStartDate: actualStartDate || undefined,
      actualEndDate: actualEndDate || undefined,
      pendingReason: pendingReason || undefined,
      nextAction: nextAction || undefined,
    }, note || undefined);

    setSelectedStageInfo(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
      
      <div 
        className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div>
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">
                {process.processNumber}
              </span>
              <h3 className="text-base font-extrabold font-outfit text-white leading-snug">
                {stage.name}
              </h3>
            </div>
            <button
              onClick={() => setSelectedStageInfo(null)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body details */}
          <div className="p-5 space-y-4">
            
            {/* Process Context Card */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">{process.object}</p>
              <p className="text-[11px] text-slate-500">{process.secretariat} • Gerente: {process.managerInCharge}</p>
            </div>

            {/* Current Responsibility */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-sky-50 rounded-xl border border-sky-200">
                <span className="text-[10px] font-bold text-sky-800 uppercase block">Setor Responsável</span>
                <span className="font-bold text-slate-900">{stage.responsibleSector}</span>
              </div>
              <div className="p-3 bg-sky-50 rounded-xl border border-sky-200">
                <span className="text-[10px] font-bold text-sky-800 uppercase block">Servidor Responsável</span>
                <span className="font-bold text-slate-900">{stage.responsiblePerson}</span>
              </div>
            </div>

            {/* Target Timeline */}
            <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Início Previsto</span>
                <span className="font-bold text-slate-800">{formatDate(stage.targetStartDate)}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Término Previsto</span>
                <span className="font-bold text-slate-800">{formatDate(stage.targetEndDate)}</span>
              </div>
            </div>

            {/* Operator Editing Form */}
            {currentUser.role !== 'prefeito' ? (
              <div className="space-y-4 pt-2 border-t border-slate-200">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-sky-700">
                  Atualizar Situação da Etapa (Operador/Admin)
                </h4>

                {/* Status select */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Situação da Etapa</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StageStatus)}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="concluida">Concluída</option>
                    <option value="em_andamento">Em Andamento</option>
                    <option value="atencao">Exige Atenção</option>
                    <option value="atrasada">Atrasada</option>
                    <option value="nao_iniciada">Não Iniciada</option>
                    <option value="dispensada">Dispensada / Não Aplicável</option>
                  </select>
                </div>

                {/* Dates input */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Data Real de Início</label>
                    <input
                      type="date"
                      value={actualStartDate}
                      onChange={(e) => setActualStartDate(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Data Real de Conclusão</label>
                    <input
                      type="date"
                      value={actualEndDate}
                      onChange={(e) => setActualEndDate(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                {/* Pending Reason */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Motivo de Pendência / Atraso (se houver)</label>
                  <input
                    type="text"
                    value={pendingReason}
                    onChange={(e) => setPendingReason(e.target.value)}
                    placeholder="Ex: Aguardando remessa de documentos adicionais pelo fornecedor"
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Next Action */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Próxima Providência</label>
                  <input
                    type="text"
                    value={nextAction}
                    onChange={(e) => setNextAction(e.target.value)}
                    placeholder="Ex: Encaminhar para assinatura do Procurador Geral em 12/10"
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Action Note */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Observação do Operador (Histórico)</label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Registre detalhes da movimentação..."
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
                  />
                </div>

              </div>
            ) : (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                <span className="font-bold text-slate-800 block">Visão Executiva do Prefeito</span>
                <p className="text-slate-600">
                  Status atual: <strong className="uppercase">{stage.status}</strong>
                </p>
                {stage.pendingReason && (
                  <p className="text-rose-700"><strong>Motivo registrado:</strong> {stage.pendingReason}</p>
                )}
                {stage.nextAction && (
                  <p className="text-emerald-800"><strong>Próxima ação:</strong> {stage.nextAction}</p>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Footer save button */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={() => setSelectedStageInfo(null)}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg"
          >
            Fechar
          </button>

          {currentUser.role !== 'prefeito' && (
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm transition-all"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Alterações</span>
            </button>
          )}
        </div>

      </div>

    </div>
  );
};
