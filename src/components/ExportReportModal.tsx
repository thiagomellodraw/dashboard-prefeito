import React from 'react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/formatters';
import { X, FileSpreadsheet, Download, Printer } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({ isOpen, onClose }) => {
  const { filteredProcesses, kpiMetrics, lastUpdatedTimestamp } = useApp();

  if (!isOpen) return null;

  const exportToExcel = () => {
    const data = filteredProcesses.map(p => ({
      'PROCESSO': p.processNumber,
      'DESCRIÇÃO': p.object,
      'SECRETARIA': p.secretariat,
      'ANDAMENTO': p.currentMovement || p.stoppage?.reason || '—',
      'SETOR': p.currentSector || p.stoppage?.location || '—',
      'DATA': formatDate(p.lastUpdated),
      'DIAS NO SETOR': p.stoppage?.daysStopped || 0,
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Relação de Processos');

    XLSX.writeFile(workbook, `Relacao_Processos_Prefeitura_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      
      <div 
        className="bg-white rounded-2xl p-6 max-w-2xl w-full shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-sky-100 text-sky-700 rounded-xl">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold font-outfit text-slate-900">
                EXPORTAR RELAÇÃO DE PROCESSOS E ANDAMENTOS
              </h3>
              <p className="text-xs text-slate-500">
                Gere a planilha Excel (PROCESSO | DESCRIÇÃO | ANDAMENTO | SETOR | DATA) ou imprima em PDF
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Report Summary Card */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-700">
          <p className="font-bold text-slate-900">Resumo da Listagem Atual:</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-medium pt-1">
            <div className="bg-white p-2 rounded border">
              <span className="text-[10px] text-slate-400 block">Total Exibido</span>
              <span className="font-extrabold text-slate-900 text-sm">{filteredProcesses.length}</span>
            </div>
            <div className="bg-white p-2 rounded border">
              <span className="text-[10px] text-rose-500 block">Críticos (+15d)</span>
              <span className="font-extrabold text-rose-700 text-sm">{kpiMetrics.atrasadas}</span>
            </div>
            <div className="bg-white p-2 rounded border">
              <span className="text-[10px] text-amber-500 block">Ressalvas / Atenção</span>
              <span className="font-extrabold text-amber-700 text-sm">{kpiMetrics.aguardandoProvidencias}</span>
            </div>
            <div className="bg-white p-2 rounded border">
              <span className="text-[10px] text-emerald-500 block">Recentes</span>
              <span className="font-extrabold text-emerald-700 text-sm">{kpiMetrics.dentroDoPrazo}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">
            Atualizado em: {lastUpdatedTimestamp}
          </p>
        </div>

        {/* Export Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 flex flex-col justify-between space-y-3 hover:border-emerald-400 transition-all">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-emerald-600 text-white shadow-xs">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Planilha em Excel (.xlsx)</h4>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Exporta a tabela com Processo, Descrição, Secretaria, Andamento, Setor e Data.
                </p>
              </div>
            </div>

            <button
              onClick={exportToExcel}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Excel (.xlsx)</span>
            </button>
          </div>

          <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/50 flex flex-col justify-between space-y-3 hover:border-sky-400 transition-all">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-sky-600 text-white shadow-xs">
                <Printer className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Relatório para Impressão / PDF</h4>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Formatação executiva para o Prefeito imprimir ou salvar como PDF.
                </p>
              </div>
            </div>

            <button
              onClick={handlePrintPdf}
              className="w-full py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Gerar / Imprimir PDF</span>
            </button>
          </div>

        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Fechar
          </button>
        </div>

      </div>

    </div>
  );
};
