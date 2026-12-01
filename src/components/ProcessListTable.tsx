import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Process } from '../types/licitacao';
import { formatDate, getStoppageAlertBadge } from '../utils/formatters';
import { SECRETARIAS_MUNICIPAIS } from '../utils/constants';
import { parseSpreadsheetsToProcesses } from '../utils/excelImport';
import { 
  Search, 
  Filter, 
  Eye, 
  Clock, 
  Building2, 
  PlusCircle,
  XCircle,
  MapPin,
  Calendar,
  Upload,
  Trash2
} from 'lucide-react';

interface ProcessListTableProps {
  onOpenNewProcessModal?: () => void;
  onOpenEditProcessModal?: (process: Process) => void;
}

export const ProcessListTable: React.FC<ProcessListTableProps> = ({ 
  onOpenNewProcessModal,
}) => {
  const { 
    processes,
    filteredProcesses, 
    filters, 
    setFilters, 
    resetFilters, 
    setSelectedProcessId, 
    addProcessesBatch,
    clearAllProcesses,
    lockedSecretariat
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputKey, setInputKey] = useState(0);

  const handleDirectExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    setInputKey(prev => prev + 1);

    if (files.length === 0) return;

    const defaultSec = filters.secretariat !== 'todos' ? filters.secretariat : undefined;
    const { processes: importedList, errors } = await parseSpreadsheetsToProcesses(files, defaultSec);

    if (importedList.length > 0) {
      addProcessesBatch(importedList);
      const errMsg = errors.length > 0 ? `\n\nAvisos:\n${errors.join('\n')}` : '';
      alert(`${importedList.length} processo(s) importado(s) com sucesso de ${files.length} planilha(s)!${errMsg}`);
    } else {
      alert(errors.join('\n') || 'Nenhum processo válido encontrado na(s) planilha(s). Verifique as colunas.');
    }
  };

  const allSecretariats = React.useMemo(() => {
    const set = new Set<string>(SECRETARIAS_MUNICIPAIS);
    processes.forEach(p => {
      if (p.secretariat) set.add(p.secretariat);
    });
    return Array.from(set);
  }, [processes]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-md mb-6 overflow-hidden">
      
      {/* Filter Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold font-outfit text-slate-900 tracking-tight flex items-center gap-2">
              <Filter className="w-4 h-4 text-sky-600" />
              RELAÇÃO DE PROCESSOS E RESPECTIVOS ANDAMENTOS
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Acompanhamento direto de onde cada processo se encontra, qual o andamento atual e há quantos dias está no setor
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              key={inputKey}
              type="file"
              ref={fileInputRef}
              onChange={handleDirectExcelUpload}
              accept=".xlsx, .xls, .csv"
              multiple
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold shadow-xs transition-all"
            >
              <Upload className="w-4 h-4" />
              <span>Importar Planilha(s)</span>
            </button>

            {onOpenNewProcessModal && (
              <button
                type="button"
                onClick={() => {
                  onOpenNewProcessModal();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold shadow-xs transition-all"
              >
                <PlusCircle className="w-4 h-4 text-sky-600" />
                <span>Cadastro Manual</span>
              </button>
            )}

            {processes.length > 0 && !lockedSecretariat && (
              <button
                onClick={() => {
                  if (window.confirm('Deseja realmente apagar todos os processos do sistema para importar novas planilhas?')) {
                    clearAllProcesses();
                  }
                }}
                className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Resetar Dados</span>
              </button>
            )}

            {((!lockedSecretariat && filters.secretariat !== 'todos') || filters.overallStatus !== 'todos' || filters.overdueOnly || filters.stoppedOnly || filters.search) && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-all"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Limpar Filtros</span>
              </button>
            )}
          </div>
        </div>

        {/* Simplified Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          
          {/* Secretariat filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              {lockedSecretariat ? 'Secretaria Ativa (Acesso Restrito)' : 'Filtrar por Secretaria'}
            </label>
            <select
              value={lockedSecretariat || filters.secretariat}
              onChange={(e) => setFilters(prev => ({ ...prev, secretariat: e.target.value }))}
              disabled={Boolean(lockedSecretariat)}
              className={`w-full text-xs border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none font-medium ${
                lockedSecretariat ? 'bg-slate-100 cursor-not-allowed font-bold' : 'bg-white'
              }`}
            >
              {!lockedSecretariat && <option value="todos">Todas as Secretarias Cadastradas</option>}
              {allSecretariats.map(sec => (
                <option key={sec} value={sec}>{sec}</option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Situação / Alerta
            </label>
            <select
              value={filters.overallStatus}
              onChange={(e) => setFilters(prev => ({ ...prev, overallStatus: e.target.value }))}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none font-medium"
            >
              <option value="todos">Todos os Andamentos</option>
              <option value="em_andamento">Em Andamento Regular</option>
              <option value="aguardando_providencia">Cumprindo Ressalva / Providência</option>
              <option value="paralisado">Parado / Sem Movimentação Recente</option>
              <option value="concluido">Em Execução / Licitação Concluída</option>
            </select>
          </div>

          {/* Quick Checkboxes */}
          <div className="flex items-end gap-2 pb-0.5">
            <label className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold text-rose-800 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200 cursor-pointer hover:bg-rose-100/70 transition-colors">
              <input
                type="checkbox"
                checked={filters.overdueOnly}
                onChange={(e) => setFilters(prev => ({ ...prev, overdueOnly: e.target.checked }))}
                className="rounded border-rose-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Críticos (+15 dias)</span>
            </label>
            <label className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200 cursor-pointer hover:bg-amber-100/70 transition-colors">
              <input
                type="checkbox"
                checked={filters.stoppedOnly}
                onChange={(e) => setFilters(prev => ({ ...prev, stoppedOnly: e.target.checked }))}
                className="rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
              <span>Ressalvas / Atenção</span>
            </label>
          </div>

        </div>
      </div>

      {/* Table Content - Exact Columns: PROCESSO | DESCRIÇÃO | SECRETARIA | ANDAMENTO | SETOR | DATA / TEMPO */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-700">
          <thead className="bg-slate-900 text-[11px] font-bold uppercase tracking-wider text-white border-b border-slate-800">
            <tr>
              <th className="py-3.5 px-4">Processo</th>
              <th className="py-3.5 px-4">Descrição / Objeto</th>
              <th className="py-3.5 px-4">Secretaria</th>
              <th className="py-3.5 px-4">Andamento Atual</th>
              <th className="py-3.5 px-4">Setor Atual</th>
              <th className="py-3.5 px-4">Data da Movimentação</th>
              <th className="py-3.5 px-4">Tempo no Setor</th>
              <th className="py-3.5 px-4 text-right">Ações / Movimentação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {filteredProcesses.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-500">
                  <div className="max-w-md mx-auto space-y-3">
                    <Search className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="font-bold text-slate-700 text-sm">
                      {processes.length === 0
                        ? 'O sistema está zerado e pronto para receber as planilhas das Secretarias'
                        : 'Nenhum processo encontrado para os filtros selecionados'}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      {processes.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 rounded-lg hover:bg-sky-700 shadow-xs transition-all"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Importar Planilhas das Secretarias</span>
                        </button>
                      ) : (
                        <button
                          onClick={resetFilters}
                          className="px-3 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 rounded-lg hover:bg-sky-100 border border-sky-200"
                        >
                          Mostrar todos os processos
                        </button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              filteredProcesses.map((proc, index) => {
                const isConcluded = proc.overallStatus === 'concluido';
                const hasDate = Boolean(proc.lastUpdated && proc.lastUpdated.trim());
                const daysInSector = hasDate && !isConcluded ? (proc.stoppage?.daysStopped || 0) : 0;
                const badge = getStoppageAlertBadge(daysInSector, hasDate, isConcluded);
                const movementText = proc.currentMovement || proc.stoppage?.reason || 'Em tramitação';
                const sectorText = proc.currentSector || proc.stoppage?.location || '—';

                return (
                  <tr 
                    key={proc.id} 
                    className={`hover:bg-sky-50/60 transition-colors group cursor-pointer ${
                      index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                    }`}
                    onClick={() => setSelectedProcessId(proc.id)}
                  >
                    {/* PROCESSO */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="font-extrabold text-slate-900 font-outfit text-sm bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 group-hover:border-sky-300 group-hover:bg-sky-50">
                        {proc.processNumber}
                      </span>
                    </td>

                    {/* DESCRIÇÃO */}
                    <td className="py-4 px-4 max-w-md">
                      <p className="font-bold text-slate-900 leading-snug group-hover:text-sky-800 uppercase">
                        {proc.object}
                      </p>
                    </td>

                    {/* SECRETARIA */}
                    <td className="py-4 px-4 font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>{proc.secretariat}</span>
                      </span>
                    </td>

                    {/* ANDAMENTO */}
                    <td className="py-4 px-4 max-w-sm">
                      <span className="font-bold text-slate-800 bg-amber-50/90 text-amber-950 px-2.5 py-1 rounded-lg border border-amber-200 inline-block leading-snug uppercase text-[11px]">
                        {movementText}
                      </span>
                    </td>

                    {/* SETOR */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-sky-900 bg-sky-100/80 px-2.5 py-1 rounded-md border border-sky-200 text-xs">
                        <MapPin className="w-3.5 h-3.5 text-sky-700" />
                        {sectorText}
                      </span>
                    </td>

                    {/* DATA */}
                    <td className="py-4 px-4 whitespace-nowrap font-bold text-slate-800">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(proc.lastUpdated)}
                      </span>
                    </td>

                    {/* TEMPO NO SETOR */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${badge.colorClass}`}>
                        <Clock className="w-3 h-3" />
                        {badge.label}
                      </span>
                    </td>

                    {/* AÇÕES */}
                    <td className="py-4 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedProcessId(proc.id)}
                        title="Movimentar Processo para outra Secretaria, Atualizar Setor ou Mudar Fase"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 shadow-xs transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Movimentar / Fase</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
        <span className="font-semibold">Total listado: {filteredProcesses.length} processo(s)</span>
        <span className="text-[11px] text-slate-500">
          Clique em qualquer processo para abrir a linha do tempo ou atualizar o andamento
        </span>
      </div>

    </div>
  );
};
