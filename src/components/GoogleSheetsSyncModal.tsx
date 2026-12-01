import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { SECRETARIAS_MUNICIPAIS } from '../utils/constants';
import { parseSpreadsheetsToProcesses } from '../utils/excelImport';
import { downloadSecretariatTemplate } from '../utils/excelTemplate';
import { fetchGoogleSheetAsExcelFile } from '../utils/googleSheetsClient';
import defaultGsheetsJson from '../../shared-gsheets.json';
import {
  FileSpreadsheet,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Search,
  X,
  Download,
  Link2,
  Clock,
  Sparkles,
  Trash2,
  Copy,
  Check
} from 'lucide-react';

export interface SecretariatSheetEntry {
  url: string;
  lastSync?: string;
  lastCount?: number;
  status?: 'idle' | 'syncing' | 'ok' | 'error';
  errorMessage?: string;
}

export interface GoogleSheetsConfigState {
  autoSync: boolean;
  sheets: Record<string, SecretariatSheetEntry>;
}

interface GoogleSheetsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActiveCountChange?: (count: number, isSyncing: boolean) => void;
}

const GSHEETS_LOCAL_STORAGE_KEY = 'licitacoes_gsheets_config_v1';

function getInitialBundledConfig(): GoogleSheetsConfigState {
  const bundled = defaultGsheetsJson as unknown as GoogleSheetsConfigState;
  const fallback: GoogleSheetsConfigState = {
    autoSync: typeof bundled?.autoSync === 'boolean' ? bundled.autoSync : true,
    sheets: bundled?.sheets && typeof bundled.sheets === 'object' ? { ...bundled.sheets } : {},
  };

  try {
    const saved = localStorage.getItem(GSHEETS_LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && parsed.sheets) {
        return {
          autoSync: typeof parsed.autoSync === 'boolean' ? parsed.autoSync : true,
          sheets: { ...fallback.sheets, ...parsed.sheets },
        };
      }
    }
  } catch {
    // Ignore invalid localStorage
  }
  return fallback;
}

export const GoogleSheetsSyncModal: React.FC<GoogleSheetsSyncModalProps> = ({
  isOpen,
  onClose,
  onActiveCountChange,
}) => {
  const { syncSecretariatFromSheet, lockedSecretariat } = useApp();
  const [config, setConfig] = useState<GoogleSheetsConfigState>(() => getInitialBundledConfig());
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedSec, setCopiedSec] = useState<string | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const configRef = useRef<GoogleSheetsConfigState>(config);
  configRef.current = config;

  // Save config to localStorage and local server (/api/gsheets-config when available)
  const saveConfigToServer = useCallback(async (nextConfig: GoogleSheetsConfigState) => {
    try {
      localStorage.setItem(GSHEETS_LOCAL_STORAGE_KEY, JSON.stringify(nextConfig));
    } catch {
      // Ignore storage quota issues
    }
    try {
      await fetch('/api/gsheets-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
    } catch {
      // Ignore when running on static hosting (GitHub Pages)
    }
  }, []);

  // Load config from local server on mount (gracefully keeps bundled/localStorage config on GitHub Pages)
  useEffect(() => {
    let mounted = true;
    const loadConfig = async () => {
      try {
        const res = await fetch('/api/gsheets-config');
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (mounted && data && typeof data === 'object') {
            setConfig({
              autoSync: typeof data.autoSync === 'boolean' ? data.autoSync : true,
              sheets: data.sheets && typeof data.sheets === 'object' ? data.sheets : {},
            });
          }
        }
      } catch {
        // Static hosting (GitHub Pages) uses bundled + localStorage config
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };
    loadConfig();
    return () => {
      mounted = false;
    };
  }, []);

  // Notify parent of active connected sheets count
  useEffect(() => {
    if (!onActiveCountChange) return;
    const activeCount = Object.values(config.sheets).filter(s => s?.url?.trim()).length;
    const anySyncing =
      isSyncingAll || Object.values(config.sheets).some(s => s?.status === 'syncing');
    onActiveCountChange(activeCount, anySyncing);
  }, [config.sheets, isSyncingAll, onActiveCountChange]);

  // Sync a single Secretariat's Google Sheet
  const syncSingleSecretariat = useCallback(
    async (secretariat: string, rawUrl?: string, silent = false) => {
      const targetUrl = (
        rawUrl !== undefined ? rawUrl : configRef.current.sheets[secretariat]?.url || ''
      ).trim();

      if (!targetUrl) return;

      setConfig(prev => ({
        ...prev,
        sheets: {
          ...prev.sheets,
          [secretariat]: {
            ...prev.sheets[secretariat],
            url: targetUrl,
            status: 'syncing',
            errorMessage: undefined,
          },
        },
      }));

      try {
        const fetchResult = await fetchGoogleSheetAsExcelFile(targetUrl, secretariat, !silent);

        if (!fetchResult.ok) {
          const errMsg = fetchResult.error;
          setConfig(prev => {
            const next: GoogleSheetsConfigState = {
              ...prev,
              sheets: {
                ...prev.sheets,
                [secretariat]: {
                  ...prev.sheets[secretariat],
                  url: targetUrl,
                  status: 'error',
                  errorMessage: errMsg,
                },
              },
            };
            saveConfigToServer(next);
            return next;
          });
          return;
        }

        const { processes: parsedProcesses, errors } = await parseSpreadsheetsToProcesses(
          [fetchResult.file],
          secretariat
        );

        const hasFatalReadError = errors.some(e => e.startsWith('Erro ao ler'));
        if (!hasFatalReadError) {
          if (parsedProcesses.length > 0) {
            syncSecretariatFromSheet(secretariat, parsedProcesses);
          }
          const nowStr = new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          setConfig(prev => {
            const next: GoogleSheetsConfigState = {
              ...prev,
              sheets: {
                ...prev.sheets,
                [secretariat]: {
                  url: targetUrl,
                  status: 'ok',
                  lastSync: nowStr,
                  lastCount: parsedProcesses.length,
                  errorMessage: undefined,
                },
              },
            };
            saveConfigToServer(next);
            return next;
          });
        } else {
          const emptyMsg = errors.join(' | ');
          setConfig(prev => {
            const next: GoogleSheetsConfigState = {
              ...prev,
              sheets: {
                ...prev.sheets,
                [secretariat]: {
                  ...prev.sheets[secretariat],
                  url: targetUrl,
                  status: 'error',
                  errorMessage: emptyMsg,
                },
              },
            };
            saveConfigToServer(next);
            return next;
          });
        }
      } catch (err: any) {
        if (!silent) {
          console.error(`Error syncing Google Sheet for ${secretariat}:`, err);
        }
        setConfig(prev => ({
          ...prev,
          sheets: {
            ...prev.sheets,
            [secretariat]: {
              ...prev.sheets[secretariat],
              url: targetUrl,
              status: 'error',
              errorMessage: 'Erro ao conectar com o servidor de sincronização.',
            },
          },
        }));
      }
    },
    [saveConfigToServer, syncSecretariatFromSheet]
  );

  // Sync all configured secretariats
  const syncAllConfiguredSheets = useCallback(
    async (silent = false) => {
      const entries = Object.entries(configRef.current.sheets).filter(
        ([, val]) => val && val.url && val.url.trim().length > 0
      );
      if (entries.length === 0) return;

      if (!silent) setIsSyncingAll(true);
      try {
        for (const [sec, entry] of entries) {
          await syncSingleSecretariat(sec, entry.url, silent);
          await new Promise(r => setTimeout(r, 250));
        }
      } finally {
        if (!silent) setIsSyncingAll(false);
      }
    },
    [syncSingleSecretariat]
  );

  // Background Auto-Sync Timer (runs every 60 seconds even when modal is closed)
  useEffect(() => {
    if (!isLoaded || !config.autoSync) return;

    const interval = setInterval(() => {
      syncAllConfiguredSheets(true);
    }, 60000);

    return () => clearInterval(interval);
  }, [isLoaded, config.autoSync, syncAllConfiguredSheets]);

  // Initial sync once loaded
  const didInitialSyncRef = useRef(false);
  useEffect(() => {
    if (isLoaded && !didInitialSyncRef.current) {
      didInitialSyncRef.current = true;
      syncAllConfiguredSheets(true);
    }
  }, [isLoaded, syncAllConfiguredSheets]);

  const handleUrlChange = (secretariat: string, newUrl: string) => {
    setConfig(prev => {
      const next: GoogleSheetsConfigState = {
        ...prev,
        sheets: {
          ...prev.sheets,
          [secretariat]: {
            ...prev.sheets[secretariat],
            url: newUrl,
            status: newUrl.trim() ? prev.sheets[secretariat]?.status || 'idle' : 'idle',
            errorMessage: undefined,
          },
        },
      };
      saveConfigToServer(next);
      return next;
    });
  };

  const handleRemoveUrl = (secretariat: string) => {
    setConfig(prev => {
      const nextSheets = { ...prev.sheets };
      delete nextSheets[secretariat];
      const next: GoogleSheetsConfigState = {
        ...prev,
        sheets: nextSheets,
      };
      saveConfigToServer(next);
      return next;
    });
  };

  const handleToggleAutoSync = () => {
    setConfig(prev => {
      const next: GoogleSheetsConfigState = {
        ...prev,
        autoSync: !prev.autoSync,
      };
      saveConfigToServer(next);
      return next;
    });
  };

  if (!isOpen) {
    return null;
  }

  const availableSecretariats = lockedSecretariat
    ? [lockedSecretariat]
    : SECRETARIAS_MUNICIPAIS.filter(sec =>
        sec.toLowerCase().includes(searchTerm.toLowerCase())
      );

  const connectedCount = Object.values(config.sheets).filter(s => s?.url?.trim()).length;

  return (
    <div className="fixed inset-0 z-[75] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 text-white flex items-start justify-between gap-4 border-b border-slate-800 shrink-0">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0 mt-0.5">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold font-outfit tracking-tight text-white">
                  SINCRONIZAÇÃO AUTOMÁTICA — GOOGLE PLANILHAS POR SECRETARIA
                </h2>
                <span className="text-[11px] font-extrabold bg-emerald-500 text-slate-950 px-2.5 py-0.5 rounded-full uppercase">
                  {connectedCount} de {SECRETARIAS_MUNICIPAIS.length} Conectadas
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Cadastre o link da Planilha Google de cada Secretaria. Sempre que a Secretaria atualizar a planilha, o painel atualiza automaticamente!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step-by-Step Banner & Controls */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3">
          <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 text-xs text-emerald-950">
              <p className="font-extrabold flex items-center gap-1.5 text-emerald-900">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                Como configurar a Planilha Google de cada Secretaria (3 passos rápidos):
              </p>
              <ol className="list-decimal list-inside space-y-0.5 text-[11px] text-emerald-800 font-medium">
                <li>
                  Baixe a <strong>Planilha Modelo</strong> ao lado e suba no Google Drive (criando 1 planilha para cada Secretaria).
                </li>
                <li>
                  Dentro do Google Planilhas, clique no botão <strong>Compartilhar</strong> (canto superior direito) e mude para <strong>"Qualquer pessoa com o link"</strong>.
                </li>
                <li>
                  Copie o link da planilha, cole na linha da Secretaria abaixo e clique em <strong>Sincronizar</strong>. Pronto!
                </li>
              </ol>
            </div>

            <button
              type="button"
              onClick={() => downloadSecretariatTemplate()}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-all shrink-0 cursor-pointer self-start lg:self-center"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Planilha Modelo (.xlsx)</span>
            </button>
          </div>

          {/* Search + Auto-sync toggle + Sync All */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {!lockedSecretariat ? (
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filtrar Secretaria..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            ) : (
              <div className="text-xs font-bold text-slate-700">
                Configurando Planilha Google exclusiva de: <span className="text-emerald-700">{lockedSecretariat}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Auto-Sync Toggle */}
              <button
                type="button"
                onClick={handleToggleAutoSync}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  config.autoSync
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-slate-100 text-slate-600 border-slate-300'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    config.autoSync ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>
                  Sync Automático (60s): <strong>{config.autoSync ? 'ATIVADO' : 'PAUSADO'}</strong>
                </span>
              </button>

              {/* Sync All Button */}
              <button
                type="button"
                onClick={() => syncAllConfiguredSheets(false)}
                disabled={isSyncingAll || connectedCount === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? 'animate-spin text-emerald-400' : 'text-emerald-400'}`} />
                <span>{isSyncingAll ? 'Sincronizando...' : 'Sincronizar Todas Agora'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Secretariats List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-100/60">
          {availableSecretariats.map(secretariat => {
            const entry = config.sheets[secretariat] || { url: '', status: 'idle' };
            const hasUrl = Boolean(entry.url && entry.url.trim());
            const isSyncing = entry.status === 'syncing';
            const isOk = entry.status === 'ok';
            const isError = entry.status === 'error';

            return (
              <div
                key={secretariat}
                className={`bg-white rounded-xl p-3.5 border transition-all shadow-2xs ${
                  isOk
                    ? 'border-emerald-300'
                    : isError
                      ? 'border-rose-300'
                      : hasUrl
                        ? 'border-sky-300'
                        : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Secretariat Name & Status Badge */}
                  <div className="min-w-[230px] shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-slate-900 font-outfit">
                        {secretariat}
                      </span>
                      {isOk && (
                        <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {entry.lastCount || 0} proc.
                        </span>
                      )}
                      {isError && (
                        <span className="text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          Erro
                        </span>
                      )}
                      {!hasUrl && (
                        <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                          Sem link
                        </span>
                      )}
                    </div>

                    {entry.lastSync && (
                      <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-emerald-600" />
                        Última sincronização: <strong>{entry.lastSync}</strong>
                      </p>
                    )}
                  </div>

                  {/* URL Input */}
                  <div className="flex-1">
                    <div className="relative">
                      <Link2 className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="url"
                        placeholder={`Cole aqui o link do Google Planilhas de ${secretariat}...`}
                        value={entry.url || ''}
                        onChange={e => handleUrlChange(secretariat, e.target.value)}
                        className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      />
                    </div>
                    {isError && entry.errorMessage && (
                      <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{entry.errorMessage}</span>
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!hasUrl || isSyncing}
                      onClick={() => syncSingleSecretariat(secretariat)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 transition-all cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>{isSyncing ? 'Lendo...' : 'Sincronizar'}</span>
                    </button>

                    {hasUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(entry.url);
                            setCopiedSec(secretariat);
                            setTimeout(() => setCopiedSec(null), 2000);
                          }}
                          title="Copiar link desta Planilha Google para enviar à Secretaria"
                          className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 border border-slate-200 transition-colors cursor-pointer"
                        >
                          {copiedSec === secretariat ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar Link</span>
                            </>
                          )}
                        </button>
                        <a
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Abrir Planilha Google em nova guia"
                          className="p-2 rounded-lg text-slate-600 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 border border-slate-200 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveUrl(secretariat)}
                          title="Remover link desta Secretaria"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-500">
            Os links ficam salvos no servidor e sincronizam automaticamente em todos os computadores da rede.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-extrabold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
