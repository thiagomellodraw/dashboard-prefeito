import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  Calendar, 
  AlertOctagon, 
  FileText, 
  Zap, 
  Settings, 
  Building2, 
  ChevronRight,
  ShieldCheck,
  Award
} from 'lucide-react';

export type NavView = 'dashboard' | 'gantt' | 'atencao' | 'processos' | 'operador' | 'admin';

interface SidebarProps {
  currentView: NavView;
  onSelectView: (view: NavView) => void;
  onOpenNewProcessModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onSelectView, onOpenNewProcessModal }) => {
  const { currentUser, kpiMetrics } = useApp();

  const navItems = [
    {
      id: 'dashboard' as NavView,
      label: 'Painel Executivo Principal',
      icon: LayoutDashboard,
      badge: undefined,
    },
    {
      id: 'gantt' as NavView,
      label: 'Linha do Tempo (Gantt)',
      icon: Calendar,
      badge: undefined,
    },
    {
      id: 'atencao' as NavView,
      label: 'Central de Atenção',
      icon: AlertOctagon,
      badge: kpiMetrics.atrasadas + kpiMetrics.aguardandoProvidencias > 0 
        ? `${kpiMetrics.atrasadas + kpiMetrics.aguardandoProvidencias}` 
        : undefined,
      badgeColor: 'bg-amber-500 text-slate-950 font-bold',
    },
    {
      id: 'processos' as NavView,
      label: 'Todos os Processos',
      icon: FileText,
      badge: `${kpiMetrics.total}`,
    },
  ];

  if (currentUser.role === 'operador' || currentUser.role === 'admin') {
    navItems.push({
      id: 'operador' as NavView,
      label: 'Painel do Operador',
      icon: Zap,
      badge: 'Alimentação',
      badgeColor: 'bg-sky-600 text-white',
    });
  }

  if (currentUser.role === 'admin') {
    navItems.push({
      id: 'admin' as NavView,
      label: 'Gestão Administrador',
      icon: Settings,
      badge: 'Config',
      badgeColor: 'bg-purple-600 text-white',
    });
  }

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 hidden md:flex flex-col justify-between">
      <div className="space-y-6">
        
        {/* User Identity Card */}
        <div className="p-3.5 bg-slate-900 text-white rounded-xl shadow-md border border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-white shadow-xs font-outfit">
              {currentUser.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <span className="text-xs font-bold text-white block truncate">{currentUser.name}</span>
              <span className="text-[10px] text-sky-300 font-semibold block uppercase tracking-wider">
                {currentUser.role === 'prefeito' ? '👑 Prefeito' : currentUser.role === 'operador' ? '⚡ Operador' : '⚙️ Admin'}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-800 truncate">
            {currentUser.department}
          </p>
        </div>

        {/* Navigation Section */}
        <div className="space-y-1">
          <p className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider px-3 mb-2">
            Navegação do Painel
          </p>

          {navItems.map(item => {
            const Icon = item.icon;
            const active = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-all ${
                  active 
                    ? 'bg-sky-600 text-white font-bold shadow-sm' 
                    : 'text-slate-700 hover:bg-slate-100 font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>

                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${item.badgeColor || (active ? 'bg-sky-800 text-white' : 'bg-slate-200 text-slate-700')}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </div>

      {/* Footer Info */}
      <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-2">
        <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Sistema Licitações v2.4</span>
        </div>
        <p className="text-[10px] text-slate-400 leading-tight">
          Desenvolvido para acompanhamento executivo em tempo real da Gestão Municipal.
        </p>
      </div>

    </aside>
  );
};
