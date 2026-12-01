import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Stage } from '../types/licitacao';
import { SECRETARIAS_MUNICIPAIS, DEFAULT_STAGES_TEMPLATE } from '../utils/constants';
import { downloadSecretariatTemplate } from '../utils/excelTemplate';
import { parseSpreadsheetsToProcesses, buildStagesForProcess } from '../utils/excelImport';
import { PlusCircle, Settings, Upload, Download, Trash2 } from 'lucide-react';

interface AdminPanelProps {
  onClose?: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose }) => {
  const { addProcess, addProcessesBatch, clearAllProcesses, processes, lockedSecretariat, filters } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputKey, setInputKey] = useState(0);

  const initialSec = lockedSecretariat || (filters.secretariat !== 'todos' ? filters.secretariat : SECRETARIAS_MUNICIPAIS[0]);

  const [processNumber, setProcessNumber] = useState('');
  const [object, setObject] = useState('');
  const [secretariat, setSecretariat] = useState(initialSec);
  const [currentMovement, setCurrentMovement] = useState('');
  const [currentSector, setCurrentSector] = useState(lockedSecretariat || 'Compras e Licitação');
  const [lastUpdated, setLastUpdated] = useState('2026-10-27');
  const [activeStageOrder, setActiveStageOrder] = useState<number>(1);

  React.useEffect(() => {
    if (lockedSecretariat) {
      setSecretariat(lockedSecretariat);
      setCurrentSector(lockedSecretariat);
    }
  }, [lockedSecretariat]);

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    // Reset input immediately so subsequent clicks always trigger onChange
    e.target.value = '';
    setInputKey(prev => prev + 1);

    if (files.length === 0) return;

    const { processes: importedList, errors } = await parseSpreadsheetsToProcesses(files, secretariat);

    if (importedList.length > 0) {
      addProcessesBatch(importedList);
      const errMsg = errors.length > 0 ? `\n\nAvisos:\n${errors.join('\n')}` : '';
      alert(`${importedList.length} processo(s) importado(s) com sucesso de ${files.length} planilha(s)!${errMsg}`);
    } else {
      alert(errors.join('\n') || 'Nenhum processo válido encontrado na(s) planilha(s). Verifique as colunas.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!processNumber.trim() || !object.trim()) return;

    const generatedStages: Stage[] = buildStagesForProcess({
      isoDate: lastUpdated,
      movement: currentMovement.trim() || 'EM ANDAMENTO',
      sector: currentSector.trim() || 'SECRETARIA',
      stageOrder: activeStageOrder,
    });

    addProcess({
      processNumber: processNumber.trim(),
      object: object.trim().toUpperCase(),
      secretariat,
      currentMovement: currentMovement.trim().toUpperCase() || 'EM ANDAMENTO',
      currentSector: currentSector.trim().toUpperCase() || 'SECRETARIA',
      modality: 'pregao_eletronico',
      estimatedValue: 0,
      priority: 'alta',
      openingDate: lastUpdated,
      targetCompletionDate: '2026-11-30',
      originalTargetCompletionDate: '2026-11-30',
      managerInCharge: currentSector.trim().toUpperCase(),
      overallStatus: 'em_andamento',
      description: object.trim(),
      lastUpdated,
      stages: generatedStages,
      documents: [],
    });

    setProcessNumber('');
    setObject('');
    setCurrentMovement('');
    alert('Processo cadastrado com sucesso no painel!');
    if (onClose) onClose();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-6 mb-8 space-y-6">
      
      {/* Header */}
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-sky-100 text-sky-700">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold font-outfit text-slate-900">
              CADASTRO SIMPLIFICADO OU IMPORTAÇÃO POR PLANILHA
            </h2>
            <p className="text-xs text-slate-500">
              Baixe o modelo para enviar às Secretarias ou importe a planilha preenchida automaticamente
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={downloadSecretariatTemplate}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-all"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Baixar Modelo Excel</span>
          </button>

          <input
            key={inputKey}
            type="file"
            ref={fileInputRef}
            onChange={handleExcelUpload}
            accept=".xlsx, .xls, .csv"
            multiple
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Importar Planilha(s) Preenchida(s)</span>
          </button>

          {processes.length > 0 && !lockedSecretariat && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Tem certeza que deseja zerar todos os processos cadastrados no sistema?')) {
                  clearAllProcesses();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>Zerar Dados</span>
            </button>
          )}

          {onClose && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold text-xs ml-2">
              ✕ Fechar
            </button>
          )}
        </div>
      </div>

      {/* Form Grid */}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1 uppercase">1. Número do Processo *</label>
            <input
              type="text"
              value={processNumber}
              onChange={(e) => setProcessNumber(e.target.value)}
              placeholder="Ex: 040108/000003/2026"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 uppercase">2. Secretaria *</label>
            <select
              value={lockedSecretariat || secretariat}
              onChange={(e) => setSecretariat(e.target.value)}
              disabled={Boolean(lockedSecretariat)}
              className={`w-full p-2.5 border border-slate-300 rounded-lg text-xs font-semibold ${
                lockedSecretariat ? 'bg-slate-100 text-slate-700 cursor-not-allowed' : ''
              }`}
            >
              {SECRETARIAS_MUNICIPAIS.map(sec => (
                <option key={sec} value={sec}>{sec}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 uppercase">3. Fase Atual na Lei 14.133/21</label>
            <select
              value={activeStageOrder}
              onChange={(e) => setActiveStageOrder(Number(e.target.value))}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-semibold"
            >
              {DEFAULT_STAGES_TEMPLATE.map(s => (
                <option key={s.order} value={s.order}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1 uppercase">4. Descrição / Objeto do Processo *</label>
          <input
            type="text"
            value={object}
            onChange={(e) => setObject(e.target.value)}
            placeholder="Ex: CONTRATAÇÃO DE EMP. SALVA VIDAS"
            className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold uppercase"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block font-bold text-slate-700 mb-1 uppercase">5. Setor Onde Está *</label>
            <input
              type="text"
              value={currentSector}
              onChange={(e) => setCurrentSector(e.target.value)}
              placeholder="Ex: Secretaria de Compras, Procuradoria Geral..."
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold"
              required
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block font-bold text-slate-700 mb-1 uppercase">6. Andamento Atual *</label>
            <input
              type="text"
              value={currentMovement}
              onChange={(e) => setCurrentMovement(e.target.value)}
              placeholder="Ex: CUMPRINDO RESSALVAS DA MINUTA"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold uppercase"
              required
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block font-bold text-slate-700 mb-1 uppercase">7. Data da Movimentação *</label>
            <input
              type="date"
              value={lastUpdated}
              onChange={(e) => setLastUpdated(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-bold"
              required
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancelar
            </button>
          )}

          <button
            type="submit"
            className="flex items-center gap-1.5 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-md transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Salvar Processo no Painel</span>
          </button>
        </div>

      </form>

    </div>
  );
};
