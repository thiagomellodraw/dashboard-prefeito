import React, { useState } from 'react';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { X, Sparkles, Copy, Check, Database } from 'lucide-react';

interface SupabaseSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseSetupModal: React.FC<SupabaseSetupModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const sqlScript = `-- PAINEL EXECUTIVO DE LICITAÇÕES - PREFEITURA MUNICIPAL
-- Executar no SQL Editor do Supabase Dashboard

CREATE TABLE IF NOT EXISTS public.processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_number TEXT UNIQUE NOT NULL,
  bidding_number TEXT,
  object TEXT NOT NULL,
  secretariat TEXT NOT NULL,
  modality TEXT NOT NULL,
  estimated_value NUMERIC(15,2) NOT NULL,
  priority TEXT DEFAULT 'media',
  opening_date DATE NOT NULL,
  target_completion_date DATE NOT NULL,
  original_target_completion_date DATE NOT NULL,
  manager_in_charge TEXT NOT NULL,
  overall_status TEXT DEFAULT 'em_andamento',
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.processes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura pública autenticada" ON public.processes FOR SELECT USING (true);`;

  const copySql = () => {
    navigator.clipboard.writeText(sqlScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      
      <div 
        className="bg-white rounded-2xl p-6 max-w-xl w-full shadow-2xl border border-slate-200 space-y-4 animate-in fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-xl">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold font-outfit text-slate-900">
                INTEGRAÇÃO SUPABASE & RLS
              </h3>
              <p className="text-xs text-slate-500">
                Status da conexão com banco de dados PostgreSQL real
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Box */}
        <div className={`p-4 rounded-xl border text-xs flex items-center justify-between ${
          isSupabaseConfigured 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <div>
            <span className="font-bold block">
              {isSupabaseConfigured ? '🟢 Supabase Conectado' : '🟡 Modo Local / Demonstração Ativo (Pronto)'}
            </span>
            <p className="text-[11px] mt-0.5 opacity-90">
              {isSupabaseConfigured 
                ? 'Conexão ativa via variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
                : 'O sistema está rodando em modo autônomo com persistência em localStorage e 12 processos fictícios da Prefeitura.'}
            </p>
          </div>
        </div>

        {/* SQL Script Box */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-700">Script SQL de Banco (supabase_schema.sql):</span>
            <button
              onClick={copySql}
              className="flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-800"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado!' : 'Copiar SQL'}</span>
            </button>
          </div>
          <pre className="p-3 bg-slate-900 text-slate-200 rounded-xl text-[11px] font-mono overflow-x-auto max-h-48 border border-slate-800">
            {sqlScript}
          </pre>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
          >
            Entendido
          </button>
        </div>

      </div>

    </div>
  );
};
