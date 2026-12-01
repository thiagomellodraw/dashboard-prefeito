import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { SECRETARIAS_MUNICIPAIS } from '../utils/constants';
import { Building2, Filter, XCircle, Lock, PlusCircle, KeyRound, LogOut } from 'lucide-react';

interface GlobalSecretariatFilterBarProps {
  onOpenAccessModal?: () => void;
  onOpenNewProcessModal?: () => void;
}

export const GlobalSecretariatFilterBar: React.FC<GlobalSecretariatFilterBarProps> = ({
  onOpenAccessModal,
  onOpenNewProcessModal,
}) => {
  const { processes, filters, setFilters, lockedSecretariat, logout } = useApp();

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

  if (lockedSecretariat) {
    const myCount = processes.filter(p => p.secretariat === lockedSecretariat).length;
    return (
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white rounded-2xl border border-sky-800 shadow-md p-4 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-500/40 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold font-outfit uppercase tracking-wider text-white">
                  PAINEL EXCLUSIVO DA SECRETARIA: {lockedSecretariat}
                </span>
                <span className="text-[11px] font-bold bg-emerald-500 text-slate-950 px-2.5 py-0.5 rounded-full">
                  {myCount} processo(s) nesta Secretaria
                </span>
              </div>
              <p className="text-[11px] text-sky-200 mt-0.5">
                Acesso seguro ativo: você visualiza e gerencia apenas os processos que estão atualmente em <strong>{lockedSecretariat}</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenNewProcessModal && (
              <button
                type="button"
                onClick={onOpenNewProcessModal}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs rounded-xl shadow-sm transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Criar Processo ({lockedSecretariat})</span>
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair / Trocar Login</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        
        {/* Left label & current status */}
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-100 text-sky-700 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold font-outfit uppercase tracking-wider text-slate-900">
                Filtrar Painel por Secretaria
              </span>
              {filters.secretariat !== 'todos' && (
                <span className="text-[11px] font-bold bg-sky-600 text-white px-2.5 py-0.5 rounded-full">
                  Exibindo: {filters.secretariat}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Selecione uma Secretaria para filtrar indicadores, alertas, cronograma Gantt e processos em todas as telas
            </p>
          </div>
        </div>

        {/* Right: Dropdown selector + Reset button + Secretariat Login button */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative min-w-[240px] sm:min-w-[290px]">
            <Filter className="w-3.5 h-3.5 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={filters.secretariat}
              onChange={(e) => setFilters(prev => ({ ...prev, secretariat: e.target.value }))}
              className="w-full pl-8 pr-4 py-2 text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:ring-2 focus:ring-sky-500 focus:bg-white focus:outline-none transition-all"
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
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all shrink-0"
            >
              <XCircle className="w-4 h-4" />
              <span>Ver Todas</span>
            </button>
          )}

          {onOpenAccessModal && (
            <button
              type="button"
              onClick={onOpenAccessModal}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-all shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5 text-sky-400" />
              <span>Logins Secretarias</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>

      </div>

      {/* Quick-Select Pills for Secretariats that have processes */}
      {activeSecretariats.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-3 mt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setFilters(prev => ({ ...prev, secretariat: 'todos' }))}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filters.secretariat === 'todos'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-800 border border-transparent hover:border-sky-200'
                }`}
              >
                <span>{sec.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-sky-800 text-white' : 'bg-slate-200/80 text-slate-700'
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
  );
};
