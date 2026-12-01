import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileText, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  PauseCircle, 
  CheckCheck,
  TrendingUp,
  Filter
} from 'lucide-react';

export const ExecutiveKpiCards: React.FC = () => {
  const { kpiMetrics, filters, setFilters } = useApp();

  const cards = [
    {
      id: 'total',
      title: 'Total de Licitações',
      count: kpiMetrics.total,
      subtitle: 'Processos em gestão',
      icon: FileText,
      color: 'sky',
      border: 'hover:border-sky-400',
      bgIcon: 'bg-sky-50 text-sky-600 border-sky-200',
      activeFilter: filters.overallStatus === 'todos' && !filters.overdueOnly && !filters.stoppedOnly,
      onClick: () => setFilters(prev => ({ ...prev, overallStatus: 'todos', overdueOnly: false, stoppedOnly: false })),
    },
    {
      id: 'em_andamento',
      title: 'Em Andamento',
      count: kpiMetrics.emAndamento,
      subtitle: 'Fases regulares',
      icon: Clock,
      color: 'blue',
      border: 'hover:border-blue-400',
      bgIcon: 'bg-blue-50 text-blue-600 border-blue-200',
      activeFilter: filters.overallStatus === 'em_andamento',
      onClick: () => setFilters(prev => ({ ...prev, overallStatus: 'em_andamento', overdueOnly: false, stoppedOnly: false })),
    },
    {
      id: 'dentro_do_prazo',
      title: 'Dentro do Prazo',
      count: kpiMetrics.dentroDoPrazo,
      subtitle: 'Sem atrasos gerenciais',
      icon: CheckCircle2,
      color: 'emerald',
      border: 'hover:border-emerald-400',
      bgIcon: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      activeFilter: filters.overallStatus === 'dentro_do_prazo',
      onClick: () => setFilters(prev => ({ ...prev, overallStatus: 'dentro_do_prazo', overdueOnly: false, stoppedOnly: false })),
    },
    {
      id: 'atrasadas',
      title: 'Licitações Atrasadas',
      count: kpiMetrics.atrasadas,
      subtitle: 'Exigem atenção imediata',
      icon: AlertTriangle,
      color: 'rose',
      border: 'hover:border-rose-400',
      bgIcon: 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse',
      cardBadge: kpiMetrics.atrasadas > 0 ? 'Atenção' : undefined,
      activeFilter: filters.overdueOnly || filters.overallStatus === 'atrasado',
      onClick: () => setFilters(prev => ({ ...prev, overdueOnly: !prev.overdueOnly, overallStatus: 'todos', stoppedOnly: false })),
    },
    {
      id: 'aguardando',
      title: 'Aguardando Providências',
      count: kpiMetrics.aguardandoProvidencias,
      subtitle: 'Paralisadas ou pendentes',
      icon: PauseCircle,
      color: 'amber',
      border: 'hover:border-amber-400',
      bgIcon: 'bg-amber-100 text-amber-800 border-amber-300',
      activeFilter: filters.stoppedOnly || filters.overallStatus === 'paralisado',
      onClick: () => setFilters(prev => ({ ...prev, stoppedOnly: !prev.stoppedOnly, overallStatus: 'todos', overdueOnly: false })),
    },
    {
      id: 'concluidas',
      title: 'Licitações Concluídas',
      count: kpiMetrics.concluidas,
      subtitle: 'Homologadas / Contratadas',
      icon: CheckCheck,
      color: 'teal',
      border: 'hover:border-teal-400',
      bgIcon: 'bg-teal-50 text-teal-600 border-teal-200',
      activeFilter: filters.overallStatus === 'concluido',
      onClick: () => setFilters(prev => ({ ...prev, overallStatus: 'concluido', overdueOnly: false, stoppedOnly: false })),
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
      {cards.map(card => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            onClick={card.onClick}
            className={`text-left p-4 rounded-xl bg-white border transition-all duration-200 group relative shadow-2xs ${card.border} ${
              card.activeFilter 
                ? 'ring-2 ring-sky-500 border-sky-400 bg-sky-50/30' 
                : 'border-slate-200 hover:shadow-md'
            }`}
          >
            {card.activeFilter && (
              <span className="absolute top-2 right-2 flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded-full">
                <Filter className="w-2.5 h-2.5" /> Filtrado
              </span>
            )}

            <div className="flex items-center justify-between mb-2">
              <div className={`p-2 rounded-lg border ${card.bgIcon}`}>
                <Icon className="w-4 h-4" />
              </div>
              {card.cardBadge && (
                <span className="text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded">
                  {card.cardBadge}
                </span>
              )}
            </div>

            <div className="mt-1">
              <span className="text-2xl font-extrabold text-slate-900 font-outfit tracking-tight block">
                {card.count}
              </span>
              <p className="text-xs font-semibold text-slate-700 mt-0.5 truncate">
                {card.title}
              </p>
              <p className="text-[11px] text-slate-600 truncate mt-0.5">
                {card.subtitle}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
