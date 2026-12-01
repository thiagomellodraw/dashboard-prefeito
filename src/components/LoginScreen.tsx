import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SECRETARIAT_CREDENTIALS } from '../utils/constants';
import { Building2, Lock, User, LogIn, ShieldCheck, AlertCircle } from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { loginAsSecretariat } = useApp();

  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const normalize = (val: string) =>
    val
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanLogin = normalize(loginInput);
    const cleanPass = passwordInput.trim().toLowerCase();

    // Check Mayor / General Admin login
    if (
      (cleanLogin === 'prefeito' && (cleanPass === 'prefeito2026' || cleanPass === 'prefeito')) ||
      (cleanLogin === 'admin' && (cleanPass === 'admin2026' || cleanPass === 'admin')) ||
      (cleanLogin === 'gabinetedoprefeito' && cleanPass === 'prefeito2026')
    ) {
      loginAsSecretariat(null);
      return;
    }

    // Check Secretariat login + password
    const matchedCred = SECRETARIAT_CREDENTIALS.find(
      cred =>
        (normalize(cred.login) === cleanLogin || normalize(cred.secretariat) === cleanLogin) &&
        cred.password.toLowerCase() === cleanPass
    );

    if (matchedCred) {
      loginAsSecretariat(matchedCred.secretariat);
      return;
    }

    setErrorMsg('Login ou senha incorretos. Verifique o usuário e a senha da sua Secretaria.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Top Banner */}
        <div className="p-6 bg-slate-900 text-white text-center border-b border-slate-800">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white mx-auto mb-3 shadow-lg shadow-sky-500/30">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-extrabold font-outfit tracking-tight text-white uppercase">
            Painel Executivo de Licitações
          </h1>
          <p className="text-xs text-sky-300 font-medium mt-1">
            Prefeitura Municipal de Arraial do Cabo • Acesso Restrito
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-700 mb-1.5">
              Login da Secretaria / Usuário
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={loginInput}
                onChange={(e) => {
                  setLoginInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Ex: cultura, turismo, compras, prefeito..."
                className="w-full pl-10 pr-4 py-2.5 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-700 mb-1.5">
              Senha de Acesso
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Digite sua senha..."
                className="w-full pl-10 pr-4 py-2.5 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-2"
          >
            <LogIn className="w-4 h-4" />
            <span>Entrar no Sistema</span>
          </button>
        </form>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-center gap-2 text-[11px] text-slate-500 font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Ambiente Seguro • Controle Individual por Secretaria</span>
        </div>
      </div>
    </div>
  );
};
