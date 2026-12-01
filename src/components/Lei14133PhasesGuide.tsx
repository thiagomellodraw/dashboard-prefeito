import React, { useState } from 'react';
import { LEI_14133_PHASES_INFO } from '../utils/constants';
import { BookOpen, ChevronDown, ChevronUp, Scale, CheckCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export const Lei14133PhasesGuide: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-6 overflow-hidden">
      
      {/* Header Bar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 bg-gradient-to-r from-slate-900 to-sky-950 text-white flex items-center justify-between gap-3 text-left transition-all hover:bg-slate-800"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold font-outfit tracking-tight text-white">
                RITO DA NOVA LEI DE LICITAÇÕES (LEI Nº 14.133/2021)
              </h3>
              <span className="text-[10px] font-bold bg-sky-500 text-slate-950 px-2 py-0.5 rounded-full uppercase">
                7 Fases Principais
              </span>
            </div>
            <p className="text-xs text-sky-200/90 mt-0.5">
              Sequência normativa obrigatória dividida em Etapa Interna e Etapa Externa com Inversão de Fases
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
          <span>{isOpen ? 'Ocultar Guia' : 'Ver Rito Legal'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Expandable Content */}
      {isOpen && (
        <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-4 text-xs animate-in fade-in duration-200">
          
          <div className="bg-sky-50 p-3.5 rounded-xl border border-sky-200 text-sky-900 leading-relaxed font-medium">
            <p>
              💡 <strong>Regra da Inversão de Fases (Art. 17 da Lei 14.133/2021):</strong> O procedimento licitatório segue a sequência em que o <strong>Julgamento das Propostas antecede a Habilitação Documental</strong>. Analisa-se apenas os documentos do licitante vencedor provisório, garantindo maior agilidade e eficiência à administração municipal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {LEI_14133_PHASES_INFO.map((item, idx) => (
              <div 
                key={idx} 
                className={`p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs ${item.color} flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-slate-900 text-white">
                      Fase {idx + 1}
                    </span>
                    {idx <= 3 ? (
                      <span className="text-[9px] font-bold text-sky-700 bg-sky-100 px-1.5 py-0.2 rounded">
                        Etapa Interna
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                        Etapa Externa
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs mt-1 mb-1">
                    {item.phase.replace(/^\d+\.\s*/, '')}
                  </h4>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};
