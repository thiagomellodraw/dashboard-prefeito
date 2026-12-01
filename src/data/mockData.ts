import { Process, User } from '../types/licitacao';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr-prefeito',
    name: 'Prefeito Municipal',
    email: 'prefeito@municipio.gov.br',
    role: 'prefeito',
    department: 'Gabinete do Prefeito',
  },
  {
    id: 'usr-operador',
    name: 'Operador de Acompanhamento',
    email: 'operador.licitacao@municipio.gov.br',
    role: 'operador',
    department: 'SECOMP / Licitações',
  },
  {
    id: 'usr-admin',
    name: 'Administrador Geral',
    email: 'admin@municipio.gov.br',
    role: 'admin',
    department: 'Secretaria Executiva de Gestão',
  },
];

export const MOCK_PROCESSES: Process[] = [];
