import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { UserProfile } from '../types/licitacao';
import { parseSpreadsheetsToProcesses } from '../utils/excelImport';
import { 
  Building2, 
  Search, 
  ShieldCheck, 
  UserCheck, 
  Download, 
  ChevronDown,
  Sparkles,
  FileSpreadsheet,
  Upload,
  Maximize2,
  RefreshCw
} from 'lucide-react';

interface NavbarProps {
  onOpenExportModal: () => void;
  onOpenSupabaseModal: () => void;
  onOpenFullscreenOverview?: () => void;
  onOpenGoogleSheetsModal?: () => void;
  connectedSheetsCount?: number;
  isSyncingSheets?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenExportModal,
  onOpenSupabaseModal,
  onOpenFullscreenOverview,
  onOpenGoogleSheetsModal,
  connectedSheetsCount = 0,
  isSyncingSheets = false,
}) => {
  const { 
    currentUser, 
    switchUserRole, 
    filters, 
    setFilters, 
    reliabilityScore, 
    lastUpdatedTimestamp,
    addProcessesBatch
  } = useApp();

  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputKey, setInputKey] = useState(0);

  const handleNavbarExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const rolesConfig: Record<UserProfile, { title: string; badge: string; color: string; desc: string }> = {
    prefeito: { 
      title: 'Prefeito (Visão Executiva)', 
      badge: 'Leitura Exclusiva', 
      color: 'bg-emerald-600 text-white',
      desc: 'Acompanhamento estratégico em tempo real sem edição'
    },
    operador: { 
      title: 'Operador de Licitações', 
      badge: 'Atualização & Etapas', 
      color: 'bg-sky-600 text-white',
      desc: 'Registro de andamentos, pendências e fases'
    },
    admin: { 
      title: 'Administrador do Sistema', 
      badge: 'Gestão Completa', 
      color: 'bg-purple-600 text-white',
      desc: 'Cadastro de processos, etapas, usuários e RLS'
    },
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Municipal Identification */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-600 to-sky-800 flex items-center justify-center text-white shadow-md shadow-sky-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 font-outfit tracking-tight leading-none">
                  Painel Executivo de Licitações
                </h1>
                <span className="text-[10px] font-semibold bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full border border-sky-200 uppercase tracking-wider">
                  Gestão Municipal
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                <span>Prefeitura Municipal</span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600 font-medium">Gabinete do Prefeito</span>
              </p>
            </div>
          </div>

          {/* Center: Quick Search input */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Pesquisar por nº de processo, objeto, secretaria..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-100/80 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
              />
              {filters.search && (
                <button
                  onClick={() => setFilters(prev => ({ ...prev, search: '' }))}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Right section: Reliability indicator, Role Switcher, Export Button */}
          <div className="flex items-center gap-3 shrink-0">
            
            {/* Reliability score badge */}
            <div 
              title={`Score baseado na atualização dos registros nos últimos 7 dias. Última sincronização geral: ${lastUpdatedTimestamp}`}
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 cursor-help"
            >
              <ShieldCheck className={`w-4 h-4 ${reliabilityScore >= 80 ? 'text-emerald-600' : 'text-amber-600'}`} />
              <div className="flex flex-col text-left">
                <span className="text-[10px] uppercase font-semibold text-slate-600 leading-none">
                  Confiabilidade
                </span>
                <span className="font-bold text-slate-800 text-xs leading-tight">
                  {reliabilityScore}% dos dados atualizados
                </span>
              </div>
            </div>

            {/* Modo TV / Tela Cheia (Visão Rápida do Prefeito) */}
            {onOpenFullscreenOverview && (
              <button
                type="button"
                onClick={onOpenFullscreenOverview}
                title="Abrir somente 'Onde os Processos Estão Agora — Visão Rápida do Prefeito' em Tela Cheia"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-amber-300 bg-slate-900 hover:bg-slate-800 border border-amber-500/40 rounded-lg transition-all shadow-xs cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Tela Cheia (Visão Rápida)</span>
              </button>
            )}

            {/* Google Planilhas Sync Button (Opção 2 - 1 Planilha por Secretaria) */}
            {onOpenGoogleSheetsModal && (
              <button
                type="button"
                onClick={onOpenGoogleSheetsModal}
                title="Conectar e Sincronizar Automaticamente as Planilhas Google de cada Secretaria"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all shadow-xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSheets ? 'animate-spin' : ''}`} />
                <span>Google Planilhas (Sync)</span>
                {connectedSheetsCount > 0 && (
                  <span className="text-[10px] font-extrabold bg-emerald-900/70 text-emerald-100 px-1.5 py-0.2 rounded-full">
                    {connectedSheetsCount}
                  </span>
                )}
              </button>
            )}

            {/* Importar Planilha(s) Direto */}
            <input
              key={inputKey}
              type="file"
              ref={fileInputRef}
              onChange={handleNavbarExcelUpload}
              accept=".xlsx, .xls, .csv"
              multiple
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Importar Planilha(s) das Secretarias"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-all shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar Planilha(s)</span>
            </button>

            {/* Download Modelo Secretarias Button */}
            <button
              onClick={() => {
                import('../utils/excelTemplate').then(m => m.downloadSecretariatTemplate());
              }}
              title="Baixar Planilha Modelo em Excel para enviar às Secretarias"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-lg hover:bg-emerald-100 transition-all shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Baixar Planilha Modelo</span>
            </button>

            {/* Export Reports Button */}
            <button
              onClick={onOpenExportModal}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-all shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-sky-600" />
              <span>Relatórios</span>
            </button>

            {/* Supabase status / config button */}
            <button
              onClick={onOpenSupabaseModal}
              title="Ver status do Supabase e Script SQL"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Supabase SQL</span>
            </button>

            {/* Role Switcher Menu */}
            <div className="relative">
              <button
                onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all text-xs font-medium shadow-xs"
              >
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden sm:inline font-semibold">{rolesConfig[currentUser.role].title}</span>
                <span className="sm:hidden font-semibold capitalize">{currentUser.role}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isRoleDropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-150"
                  onClick={() => setIsRoleDropdownOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-[11px] uppercase font-bold text-slate-600 tracking-wider">
                      Alternar Perfil de Acesso
                    </p>
                    <p className="text-xs text-slate-500">
                      Simule como cada perfil visualiza o painel
                    </p>
                  </div>

                  {(['prefeito', 'operador', 'admin'] as UserProfile[]).map(role => {
                    const active = currentUser.role === role;
                    const config = rolesConfig[role];
                    return (
                      <button
                        key={role}
                        onClick={() => switchUserRole(role)}
                        className={`w-full text-left p-2.5 rounded-lg transition-all mb-1 flex items-start gap-2.5 ${
                          active 
                            ? 'bg-sky-50 border border-sky-200 text-slate-900' 
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className={`mt-0.5 text-xs px-1.5 py-0.5 rounded font-bold ${config.color}`}>
                          {role === 'prefeito' ? '👑' : role === 'operador' ? '⚡' : '⚙️'}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{config.title}</span>
                            <span className="text-[9px] font-semibold bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded">
                              {config.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {config.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </header>
  );
};
