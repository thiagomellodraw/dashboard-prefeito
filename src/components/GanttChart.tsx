import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/formatters';
import { STAGE_STATUS_COLORS } from '../utils/constants';
import { 
  Calendar, 
  SlidersHorizontal,
  MapPin
} from 'lucide-react';
import { parseISO, format, addDays, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type ZoomLevel = 'semanal' | 'mensal' | 'trimestral';

export const GanttChart: React.FC = () => {
  const { filteredProcesses, setSelectedProcessId, setSelectedStageInfo } = useApp();
  const [zoom, setZoom] = useState<ZoomLevel>('mensal');
  const [mobileMode, setMobileMode] = useState<'stepper' | 'gantt'>('stepper');

  const timelineStart = useMemo(() => parseISO('2026-08-20'), []);
  const timelineEnd = useMemo(() => parseISO('2026-12-05'), []);
  const today = useMemo(() => parseISO('2026-10-26'), []);

  const totalDays = useMemo(() => {
    return Math.max(1, differenceInDays(timelineEnd, timelineStart));
  }, [timelineStart, timelineEnd]);

  const timeHeader = useMemo(() => {
    const cols = [];
    let current = new Date(timelineStart);

    if (zoom === 'semanal') {
      while (current <= timelineEnd) {
        cols.push({
          date: new Date(current),
          label: format(current, "dd/MM", { locale: ptBR }),
          widthDays: 7,
        });
        current = addDays(current, 7);
      }
    } else if (zoom === 'trimestral') {
      while (current <= timelineEnd) {
        cols.push({
          date: new Date(current),
          label: format(current, "MMMM/yyyy", { locale: ptBR }),
          widthDays: 30,
        });
        current = addDays(current, 30);
      }
    } else {
      while (current <= timelineEnd) {
        cols.push({
          date: new Date(current),
          label: format(current, "dd/MMM", { locale: ptBR }).toUpperCase(),
          widthDays: 12,
        });
        current = addDays(current, 12);
      }
    }
    return cols;
  }, [zoom, timelineStart, timelineEnd]);

  const todayPositionPercent = useMemo(() => {
    const diff = differenceInDays(today, timelineStart);
    return Math.min(100, Math.max(0, (diff / totalDays) * 100));
  }, [today, timelineStart, totalDays]);

  const getBarPosition = (startStr: string, endStr: string) => {
    try {
      const s = parseISO(startStr);
      const e = parseISO(endStr);
      
      const startOffset = Math.max(0, differenceInDays(s, timelineStart));
      const duration = Math.max(1, differenceInDays(e, s) + 1);

      const left = (startOffset / totalDays) * 100;
      const width = (duration / totalDays) * 100;

      return {
        left: `${Math.min(99, Math.max(0, left))}%`,
        width: `${Math.min(100 - left, Math.max(1, width))}%`,
      };
    } catch {
      return { left: '0%', width: '10%' };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-md mb-6 overflow-hidden">
      
      {/* Header Controls */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold font-outfit text-slate-900 tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-sky-600" />
              LINHA DO TEMPO DOS PROCESSOS (GANTT)
            </h2>
            <span className="text-[11px] font-bold bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full border border-sky-200">
              {filteredProcesses.length} Processos
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Visualização das fases de cada processo e onde ele está posicionado na linha do tempo.
          </p>
        </div>

        {/* Zoom toggles */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg text-xs font-semibold text-slate-700">
            {(['semanal', 'mensal', 'trimestral'] as ZoomLevel[]).map(z => (
              <button
                key={z}
                onClick={() => setZoom(z)}
                className={`px-3 py-1 rounded-md transition-all capitalize ${
                  zoom === z ? 'bg-white text-sky-900 shadow-xs font-bold' : 'hover:text-slate-900'
                }`}
              >
                {z}
              </button>
            ))}
          </div>

          <button
            onClick={() => setMobileMode(mobileMode === 'stepper' ? 'gantt' : 'stepper')}
            className="md:hidden text-xs font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {mobileMode === 'stepper' ? 'Ver Gantt Completo' : 'Ver Lista Simplificada'}
          </button>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="px-5 py-2.5 bg-slate-100/60 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
        <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Cores das Fases:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-emerald-500 border border-emerald-600" />
          <span>Concluída</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-sky-500 border border-sky-600" />
          <span>Em andamento</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-500 border border-amber-600" />
          <span>Cumprindo Ressalva / Atenção</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-rose-500 border border-rose-600 animate-pulse" />
          <span>Parado há muito tempo</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-slate-300 border border-slate-400" />
          <span>Próximas Fases</span>
        </div>

        <div className="ml-auto flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
          <span>HOJE (26/10/2026)</span>
        </div>
      </div>

      {/* Desktop Gantt Interactive Chart */}
      <div className={`${mobileMode === 'stepper' ? 'hidden md:block' : 'block'} overflow-x-auto relative`}>
        <div className="min-w-[950px] relative">
          
          {/* Timeline Date Header Row */}
          <div className="flex border-b border-slate-200 bg-slate-100 sticky top-0 z-20 shadow-2xs text-xs font-bold text-slate-600">
            <div className="w-96 shrink-0 p-3 bg-slate-200/90 border-r border-slate-300 font-outfit uppercase tracking-wider text-slate-700 flex items-center justify-between">
              <span>Processo / Descrição</span>
              <span className="text-[10px] font-bold text-sky-800">Setor Atual</span>
            </div>

            <div className="flex-1 relative flex">
              {timeHeader.map((col, idx) => (
                <div
                  key={idx}
                  className="border-r border-slate-200/80 p-2 text-center text-[11px] font-semibold text-slate-600 flex-1 truncate"
                >
                  {col.label}
                </div>
              ))}

              {/* Vertical line for TODAY */}
              <div
                style={{ left: `${todayPositionPercent}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-rose-600 z-30 pointer-events-none shadow-sm"
              >
                <div className="absolute -top-1 -translate-x-1/2 bg-rose-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow">
                  HOJE
                </div>
              </div>
            </div>
          </div>

          {/* Processes Rows */}
          <div className="divide-y divide-slate-200">
            {filteredProcesses.map((proc, pIdx) => {
              const daysStopped = proc.stoppage?.daysStopped || 0;
              return (
                <div
                  key={proc.id}
                  className={`flex group transition-colors hover:bg-sky-50/40 ${
                    pIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                  }`}
                >
                  {/* Left Column: Process + Description + Current Sector */}
                  <div className="w-96 shrink-0 p-3.5 border-r border-slate-200 flex flex-col justify-center">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <button
                        onClick={() => setSelectedProcessId(proc.id)}
                        className="text-xs font-extrabold text-sky-800 hover:text-sky-900 hover:underline text-left font-outfit"
                      >
                        {proc.processNumber}
                      </button>

                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-sky-100 text-sky-900 px-2 py-0.5 rounded border border-sky-200 shrink-0">
                        <MapPin className="w-3 h-3 text-sky-700" />
                        {proc.currentSector || 'Secretaria'} ({daysStopped}d)
                      </span>
                    </div>

                    <p 
                      onClick={() => setSelectedProcessId(proc.id)}
                      className="text-xs font-bold text-slate-900 line-clamp-1 cursor-pointer hover:text-sky-700 uppercase"
                    >
                      {proc.object}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-amber-800 font-semibold mt-1 bg-amber-50/80 px-2 py-0.5 rounded border border-amber-200/60 truncate">
                      <span className="truncate">➜ {proc.currentMovement}</span>
                    </div>
                  </div>

                  {/* Right Timeline Canvas with Bars */}
                  <div className="flex-1 relative min-h-[76px] flex items-center py-2 px-1 overflow-hidden">
                    
                    {/* Vertical line for TODAY inside row */}
                    <div
                      style={{ left: `${todayPositionPercent}%` }}
                      className="absolute top-0 bottom-0 w-0.5 bg-rose-500/80 z-20 pointer-events-none border-r border-rose-600 border-dashed"
                    />

                    {/* Timeline grid background lines */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      {timeHeader.map((_, idx) => (
                        <div key={idx} className="flex-1 border-r border-slate-100" />
                      ))}
                    </div>

                    {/* Gantt Bars for each stage */}
                    <div className="w-full relative h-10 flex items-center">
                      {proc.stages.map((stage) => {
                        const { left, width } = getBarPosition(stage.targetStartDate, stage.targetEndDate);
                        const colorHex = STAGE_STATUS_COLORS[stage.status]?.gantt || '#cbd5e1';
                        
                        return (
                          <div
                            key={stage.id}
                            onClick={() => setSelectedStageInfo({ process: proc, stage })}
                            style={{
                              left,
                              width,
                              backgroundColor: colorHex,
                            }}
                            title={`${stage.name}\nAndamento: ${stage.pendingReason || stage.status.toUpperCase()}\nSetor: ${stage.responsibleSector}`}
                            className="absolute h-7 rounded-md shadow-xs border border-black/10 cursor-pointer transition-all hover:scale-y-110 hover:z-30 hover:shadow-md flex items-center justify-center px-1 group/bar"
                          >
                            <span className="text-[10px] font-bold text-white truncate drop-shadow-xs px-1 select-none">
                              {stage.order}. {stage.name.replace(/^\d+\.\s*/, '')}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>

    </div>
  );
};
