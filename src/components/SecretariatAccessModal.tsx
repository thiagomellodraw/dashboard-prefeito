import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SECRETARIAS_MUNICIPAIS, SECRETARIAT_ACCESS_CODES, SECRETARIAT_CREDENTIALS } from '../utils/constants';
import { Lock, KeyRound, Building2, ShieldCheck, X, Crown, LogOut, Eye } from 'lucide-react';

interface SecretariatAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecretariatAccessModal: React.FC<SecretariatAccessModalProps> = ({ isOpen, onClose }) => {
  const { lockedSecretariat, loginAsSecretariat } = useApp();

  const [selectedSec, setSelectedSec] = useState<string>(lockedSecretariat || SECRETARIAS_MUNICIPAIS[0]);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [adminPasswordInput, setAdminPasswordInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [showCodesTable, setShowCodesTable] = useState<boolean>(!lockedSecretariat);

  if (!isOpen) return null;

  const handleSecretariatLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const expectedCode = (SECRETARIAT_ACCESS_CODES[selectedSec] || '').toLowerCase();
    const typed = passwordInput.trim().toLowerCase();

    if (typed === expectedCode || typed === 'admin2026' || typed === 'prefeito2026') {
      loginAsSecretariat(selectedSec);
      setPasswordInput('');
      onClose();
    } else {
      setErrorMsg('Código de acesso incorreto para esta Secretaria.');
    }
  };

  const handleReturnToGeneralView = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const typed = adminPasswordInput.trim().toLowerCase();
    if (typed === 'prefeito2026' || typed === 'admin2026' || typed === 'prefeito' || typed === 'admin') {
      loginAsSecretariat(null);
      setAdminPasswordInput('');
      onClose();
    } else {
      setErrorMsg('Senha de Gestão Geral / Prefeito incorreta (use prefeito2026 ou admin2026).');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-outfit text-white uppercase tracking-wide">
                Acesso Seguro por Secretaria
              </h2>
              <p className="text-xs text-slate-400">
                Cada Secretaria acessa apenas o seu próprio painel para criar, movimentar e alterar a fase dos seus processos
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1">
          {/* Current Access Status Banner */}
          <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            lockedSecretariat
              ? 'bg-sky-50 border-sky-200 text-sky-950'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}>
            <div className="flex items-center gap-3">
              {lockedSecretariat ? (
                <Building2 className="w-6 h-6 text-sky-600 shrink-0" />
              ) : (
                <Crown className="w-6 h-6 text-emerald-600 shrink-0" />
              )}
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider block opacity-75">
                  Modo de Acesso Atual
                </span>
                <span className="text-sm font-extrabold font-outfit">
                  {lockedSecretariat
                    ? `Painel Restrito: Secretaria de ${lockedSecretariat}`
                    : 'Visão Geral Executiva (Prefeito / Administração Geral)'}
                </span>
              </div>
            </div>

            {lockedSecretariat && (
              <form onSubmit={handleReturnToGeneralView} className="flex items-center gap-2">
                <input
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="Senha Prefeito/Admin"
                  className="px-3 py-1.5 text-xs bg-white border border-sky-300 rounded-lg text-slate-800 w-40 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-all shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Voltar à Visão Geral</span>
                </button>
              </form>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {/* Secretariat Login Form */}
          <form onSubmit={handleSecretariatLogin} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
            <h3 className="text-xs font-extrabold font-outfit uppercase text-slate-800 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-sky-600" />
              Entrar no Painel Exclusivo de uma Secretaria
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Selecione a Secretaria / Órgão
                </label>
                <select
                  value={selectedSec}
                  onChange={(e) => {
                    setSelectedSec(e.target.value);
                    setErrorMsg('');
                  }}
                  className="w-full p-2.5 text-xs font-bold bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {SECRETARIAS_MUNICIPAIS.map(sec => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Código de Acesso da Secretaria
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Digite a senha da Secretaria..."
                    className="flex-1 p-2.5 text-xs font-bold bg-white border border-slate-300 rounded-lg text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold rounded-lg shadow-sm transition-all shrink-0"
                  >
                    Acessar Painel
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Admin Credentials Reference Table (Visible when in General View or toggled) */}
          {!lockedSecretariat && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-3 flex items-center justify-between border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-extrabold text-slate-800 uppercase">
                    Relação de Códigos de Acesso por Secretaria (Uso do Administrador)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCodesTable(!showCodesTable)}
                  className="text-xs font-bold text-sky-700 hover:underline"
                >
                  {showCodesTable ? 'Ocultar códigos' : 'Mostrar códigos'}
                </button>
              </div>

              {showCodesTable && (
                <div className="p-3 bg-white max-h-60 overflow-y-auto">
                  <p className="text-[11px] text-slate-500 mb-2">
                    Prefeito / Admin Geral — Login: <code className="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">prefeito</code> | Senha: <code className="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">prefeito2026</code>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SECRETARIAT_CREDENTIALS.map(cred => (
                      <div
                        key={cred.secretariat}
                        className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="truncate pr-2">
                          <span className="font-bold text-slate-800 block truncate">{cred.secretariat}</span>
                          <span className="text-[11px] text-slate-500">
                            Login: <code className="font-extrabold text-slate-800">{cred.login}</code> • Senha: <code className="font-extrabold text-sky-700">{cred.password}</code>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            loginAsSecretariat(cred.secretariat);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-100 hover:bg-sky-600 text-sky-800 hover:text-white font-bold text-[11px] rounded-md transition-colors shrink-0"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Entrar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
