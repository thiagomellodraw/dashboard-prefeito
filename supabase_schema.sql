-- PAINEL EXECUTIVO DE LICITAÇÕES - PREFEITURA MUNICIPAL
-- Script de Criação do Banco de Dados PostgreSQL / Supabase com RLS (Row Level Security)

-- 1. TABELA DE USUÁRIOS
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('prefeito', 'operador', 'admin')) NOT NULL DEFAULT 'prefeito',
  department TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABELA DE LICITAÇÕES
CREATE TABLE IF NOT EXISTS public.processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_number TEXT UNIQUE NOT NULL,
  bidding_number TEXT,
  object TEXT NOT NULL,
  secretariat TEXT NOT NULL,
  modality TEXT NOT NULL,
  estimated_value NUMERIC(15,2) NOT NULL,
  priority TEXT CHECK (priority IN ('baixa', 'media', 'alta', 'urgente')) DEFAULT 'media',
  opening_date DATE NOT NULL,
  target_completion_date DATE NOT NULL,
  original_target_completion_date DATE NOT NULL,
  actual_completion_date DATE,
  manager_in_charge TEXT NOT NULL,
  overall_status TEXT NOT NULL DEFAULT 'em_andamento',
  description TEXT,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABELA DE ETAPAS DAS LICITAÇÕES
CREATE TABLE IF NOT EXISTS public.stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id UUID REFERENCES public.processes(id) ON DELETE CASCADE,
  stage_order INT NOT NULL,
  name TEXT NOT NULL,
  target_start_date DATE NOT NULL,
  target_end_date DATE NOT NULL,
  actual_start_date DATE,
  actual_end_date DATE,
  responsible_sector TEXT NOT NULL,
  responsible_person TEXT NOT NULL,
  status TEXT CHECK (status IN ('concluida', 'em_andamento', 'atencao', 'atrasada', 'nao_iniciada', 'dispensada')) DEFAULT 'nao_iniciada',
  pending_reason TEXT,
  next_action TEXT,
  notes TEXT,
  is_waived BOOLEAN DEFAULT FALSE,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABELA DE PARALISAÇÕES E ATRASOS
CREATE TABLE IF NOT EXISTS public.stoppages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id UUID REFERENCES public.processes(id) ON DELETE CASCADE UNIQUE,
  is_stopped BOOLEAN DEFAULT TRUE,
  stop_date DATE DEFAULT CURRENT_DATE,
  location TEXT NOT NULL,
  reason TEXT NOT NULL,
  responsible TEXT NOT NULL,
  next_action TEXT NOT NULL,
  expected_resume_date DATE,
  is_formal_suspension BOOLEAN DEFAULT FALSE,
  waiting_external_action BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABELA DE HISTÓRICO DE MOVIMENTAÇÕES (AUDITORIA IMUTÁVEL)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id UUID REFERENCES public.processes(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  previous_value TEXT,
  new_value TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 6. HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stoppages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 7. POLÍTICAS DE ACESSO DE SEGURANÇA (RLS POLICIES)

-- Leitura: Prefeito, Operador e Admin podem ler todos os registros
CREATE POLICY "Leitura total para usuários autenticados" ON public.processes
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Leitura total de etapas para usuários autenticados" ON public.stages
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Leitura total de paralisações" ON public.stoppages
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Leitura total do histórico" ON public.audit_logs
  FOR SELECT USING (auth.role() = 'authenticated');

-- Inserção/Atualização: Apenas Operador e Admin
CREATE POLICY "Operador e Admin podem atualizar processos" ON public.processes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('operador', 'admin')
    )
  );

CREATE POLICY "Operador e Admin podem atualizar etapas" ON public.stages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('operador', 'admin')
    )
  );

CREATE POLICY "Operador e Admin podem registrar paralisações" ON public.stoppages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('operador', 'admin')
    )
  );

-- Histórico de auditoria: Ninguém pode deletar ou alterar registros (Imutabilidade)
CREATE POLICY "Leitura e inserção apenas no histórico" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
