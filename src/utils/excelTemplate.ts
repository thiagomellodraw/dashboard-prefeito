import * as XLSX from 'xlsx';
import { SECRETARIAS_MUNICIPAIS } from './constants';

export const FASES_LEI_14133_OPCOES = [
  '1. Formalização da Demanda (DFD)',
  '2. Estudo Técnico Preliminar (ETP) e Termo de Referência (TR)',
  '3. Pesquisa de Preços',
  '4. Minuta do Edital e Controle de Legalidade',
  '5. Divulgação do Edital (PNCP)',
  '6. Propostas, Julgamento e Habilitação',
  '7. Homologação e Adjudicação',
  '8. Em Execução / Licitação Concluída',
];

export const ANDAMENTOS_PADRAO_OPCOES = [
  'ELABORAÇÃO DE DFD / FASE INICIAL',
  'ELABORAÇÃO DE ETP E TERMO DE REFERÊNCIA',
  'EM COTAÇÃO / PESQUISA DE PREÇOS',
  'ELABORAÇÃO DE MINUTA DE EDITAL',
  'EM ANÁLISE JURÍDICA (PROCURADORIA)',
  'CUMPRINDO RESSALVAS DO PARECER / MINUTA',
  'EM ANÁLISE DA CONTROLADORIA GERAL',
  'AGUARDANDO PUBLICAÇÃO DO EDITAL',
  'EDITAL PUBLICADO / AGUARDANDO SESSÃO PÚBLICA',
  'EM FASE DE DISPUTA / JULGAMENTO / HABILITAÇÃO',
  'EM FASE DE RECURSO ADMINISTRATIVO',
  'AGUARDANDO HOMOLOGAÇÃO / ASSINATURA DE CONTRATO',
  'EXECUÇÃO',
];

export const SETORES_PADRAO_OPCOES = [
  'Compras e Licitação',
  'Procuradoria Geral',
  'Controladoria Geral',
  'Finanças e Orçamento',
  'Gabinete do Prefeito',
  ...SECRETARIAS_MUNICIPAIS.filter(
    s =>
      ![
        'Compras e Licitação',
        'Procuradoria Geral',
        'Controladoria Geral',
        'Finanças e Orçamento',
        'Gabinete do Prefeito',
      ].includes(s)
  ),
];

export const PRIORIDADES_OPCOES = ['Normal', 'Alta', 'Urgente'];

export function buildSecretariatTemplateBuffer(): Uint8Array {
  const templateRows: Record<string, string>[] = [
    {
      'SECRETARIA SOLICITANTE': 'Segurança Pública',
      'Nº DO PROCESSO': '040108/000003/2026',
      'DESCRIÇÃO / OBJETO DO PROCESSO': 'CONTRATAÇÃO DE EMP. SALVA VIDAS',
      'FASE DA LEI 14.133/2021 (1 a 7)': '4. Minuta do Edital e Controle de Legalidade',
      'ANDAMENTO ATUAL (O QUE ESTÁ ACONTECENDO)': 'CUMPRINDO RESSALVAS DO PARECER / MINUTA',
      'SETOR ONDE ESTÁ AGORA': 'Compras e Licitação',
      'DATA DA ÚLTIMA MOVIMENTAÇÃO': '22/10/2026',
      'PRIORIDADE (Normal, Alta ou Urgente)': 'Alta',
      'OBSERVAÇÕES / PRÓXIMA PROVIDÊNCIA (Opcional)': 'Devolver minuta corrigida para publicação',
    },
    {
      'SECRETARIA SOLICITANTE': 'Turismo',
      'Nº DO PROCESSO': '1403/2026',
      'DESCRIÇÃO / OBJETO DO PROCESSO': 'CALENDÁRIO DE EVENTOS',
      'FASE DA LEI 14.133/2021 (1 a 7)': '8. Em Execução / Licitação Concluída',
      'ANDAMENTO ATUAL (O QUE ESTÁ ACONTECENDO)': 'EXECUÇÃO',
      'SETOR ONDE ESTÁ AGORA': 'Turismo',
      'DATA DA ÚLTIMA MOVIMENTAÇÃO': '16/09/2026',
      'PRIORIDADE (Normal, Alta ou Urgente)': 'Normal',
      'OBSERVAÇÕES / PRÓXIMA PROVIDÊNCIA (Opcional)': 'Contrato em execução',
    },
  ];

  // Add 48 blank pre-formatted rows so dropdown arrows are immediately visible on rows 2..50 in Excel & Google Sheets
  for (let i = 0; i < 48; i++) {
    templateRows.push({
      'SECRETARIA SOLICITANTE': '',
      'Nº DO PROCESSO': '',
      'DESCRIÇÃO / OBJETO DO PROCESSO': '',
      'FASE DA LEI 14.133/2021 (1 a 7)': '',
      'ANDAMENTO ATUAL (O QUE ESTÁ ACONTECENDO)': '',
      'SETOR ONDE ESTÁ AGORA': '',
      'DATA DA ÚLTIMA MOVIMENTAÇÃO': '',
      'PRIORIDADE (Normal, Alta ou Urgente)': '',
      'OBSERVAÇÕES / PRÓXIMA PROVIDÊNCIA (Opcional)': '',
    });
  }

  const instructionsRows = [
    {
      'CAMPO DA PLANILHA': '1. SECRETARIA SOLICITANTE (Lista Suspensa)',
      'COMO PREENCHER':
        'Clique na seta da célula e escolha a Secretaria Oficial na lista suspensa (evita erros de digitação).',
    },
    {
      'CAMPO DA PLANILHA': '2. Nº DO PROCESSO',
      'COMO PREENCHER': 'Número oficial do processo administrativo (Ex: 040108/000003/2026 ou 1403/2026).',
    },
    {
      'CAMPO DA PLANILHA': '3. DESCRIÇÃO / OBJETO DO PROCESSO',
      'COMO PREENCHER': 'Descrição resumida e clara do que está sendo licitado ou contratado.',
    },
    {
      'CAMPO DA PLANILHA': '4. FASE DA LEI 14.133/2021 (Lista Suspensa)',
      'COMO PREENCHER':
        'Clique na seta da célula e selecione uma das 7 fases da Lei 14.133/2021 ou "8. Em Execução / Licitação Concluída".',
    },
    {
      'CAMPO DA PLANILHA': '5. ANDAMENTO ATUAL (Lista Suspensa ou Texto)',
      'COMO PREENCHER':
        'Escolha um dos andamentos padrão na lista suspensa (Ex: EXECUÇÃO, EM COTAÇÃO, CUMPRINDO RESSALVAS) ou digite o andamento específico.',
    },
    {
      'CAMPO DA PLANILHA': '6. SETOR ONDE ESTÁ AGORA (Lista Suspensa)',
      'COMO PREENCHER':
        'Clique na seta e escolha em qual Secretaria/Setor o processo está hoje (Ex: Compras e Licitação, Procuradoria Geral, Obras, etc.).',
    },
    {
      'CAMPO DA PLANILHA': '7. DATA DA ÚLTIMA MOVIMENTAÇÃO',
      'COMO PREENCHER':
        'Data em que o processo chegou nesse setor ou teve o último andamento (DD/MM/AAAA). Se ainda não houver data, deixe em branco.',
    },
    {
      'CAMPO DA PLANILHA': '8. PRIORIDADE (Lista Suspensa)',
      'COMO PREENCHER': 'Selecione na lista suspensa: Normal, Alta ou Urgente.',
    },
  ];

  // Build "Listas_Oficiais" sheet for Data Validation dropdown ranges
  const maxListLen = Math.max(
    SECRETARIAS_MUNICIPAIS.length,
    FASES_LEI_14133_OPCOES.length,
    ANDAMENTOS_PADRAO_OPCOES.length,
    SETORES_PADRAO_OPCOES.length,
    PRIORIDADES_OPCOES.length
  );

  const listasAoA: string[][] = [
    [
      'SECRETARIAS_OFICIAIS',
      'FASES_LEI_14133',
      'ANDAMENTOS_PADRAO',
      'SETORES_OFICIAIS',
      'PRIORIDADES',
    ],
  ];

  for (let i = 0; i < maxListLen; i++) {
    listasAoA.push([
      SECRETARIAS_MUNICIPAIS[i] || '',
      FASES_LEI_14133_OPCOES[i] || '',
      ANDAMENTOS_PADRAO_OPCOES[i] || '',
      SETORES_PADRAO_OPCOES[i] || '',
      PRIORIDADES_OPCOES[i] || '',
    ]);
  }

  const wb = XLSX.utils.book_new();

  const wsMain = XLSX.utils.json_to_sheet(templateRows);
  wsMain['!cols'] = [
    { wch: 36 },
    { wch: 22 },
    { wch: 45 },
    { wch: 48 },
    { wch: 45 },
    { wch: 34 },
    { wch: 28 },
    { wch: 28 },
    { wch: 42 },
  ];

  const wsGuide = XLSX.utils.json_to_sheet(instructionsRows);
  wsGuide['!cols'] = [{ wch: 42 }, { wch: 95 }];

  const wsLists = XLSX.utils.aoa_to_sheet(listasAoA);
  wsLists['!cols'] = [
    { wch: 38 },
    { wch: 52 },
    { wch: 48 },
    { wch: 38 },
    { wch: 18 },
  ];

  XLSX.utils.book_append_sheet(wb, wsMain, 'Preenchimento_Secretarias');
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Instrucoes_Preenchimento');
  XLSX.utils.book_append_sheet(wb, wsLists, 'Listas_Oficiais');

  // Write initial workbook to array and inject OpenXML <dataValidations> into sheet1.xml
  const rawBytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  const cfb = XLSX.CFB.read(rawBytes, { type: 'array' });
  const sheet1Entry = XLSX.CFB.find(cfb, '/xl/worksheets/sheet1.xml');

  if (sheet1Entry && sheet1Entry.content) {
    const decoder = new TextDecoder('utf-8');
    const encoder = new TextEncoder();
    const xmlStr = decoder.decode(
      sheet1Entry.content instanceof Uint8Array
        ? sheet1Entry.content
        : new Uint8Array(sheet1Entry.content as unknown as ArrayBuffer)
    );

    const secEndRow = SECRETARIAS_MUNICIPAIS.length + 1; // 26
    const faseEndRow = FASES_LEI_14133_OPCOES.length + 1; // 9
    const andEndRow = ANDAMENTOS_PADRAO_OPCOES.length + 1; // 14
    const setEndRow = SETORES_PADRAO_OPCOES.length + 1; // 26
    const priEndRow = PRIORIDADES_OPCOES.length + 1; // 4

    // OpenXML dataValidations block for Columns A, D, E, F, H (rows 2 to 500)
    const dataValidationsXml =
      `<dataValidations count="5">` +
      // Col A: SECRETARIA SOLICITANTE (strict dropdown)
      `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Secretaria Inválida" error="Por favor, selecione uma Secretaria oficial na lista suspensa." promptTitle="Secretaria Solicitante" prompt="Selecione a Secretaria na lista suspensa." sqref="A2:A500">` +
      `<formula1>Listas_Oficiais!$A$2:$A$${secEndRow}</formula1>` +
      `</dataValidation>` +
      // Col D: FASE DA LEI 14.133/2021 (strict dropdown)
      `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Fase Inválida" error="Selecione uma das fases oficiais na lista suspensa." promptTitle="Fase da Licitação" prompt="Escolha a fase atual (1 a 7) ou 8. Em Execução." sqref="D2:D500">` +
      `<formula1>Listas_Oficiais!$B$2:$B$${faseEndRow}</formula1>` +
      `</dataValidation>` +
      // Col E: ANDAMENTO ATUAL (dropdown suggestion + allows custom text)
      `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" promptTitle="Andamento Atual" prompt="Selecione um andamento padrão na lista ou digite o detalhe específico." sqref="E2:E500">` +
      `<formula1>Listas_Oficiais!$C$2:$C$${andEndRow}</formula1>` +
      `</dataValidation>` +
      // Col F: SETOR ONDE ESTÁ AGORA (dropdown suggestion + allows specific sector)
      `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" promptTitle="Setor Atual" prompt="Selecione a Secretaria/Setor onde o processo está agora." sqref="F2:F500">` +
      `<formula1>Listas_Oficiais!$D$2:$D$${setEndRow}</formula1>` +
      `</dataValidation>` +
      // Col H: PRIORIDADE (strict dropdown)
      `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Prioridade Inválida" error="Escolha Normal, Alta ou Urgente na lista suspensa." promptTitle="Prioridade" prompt="Selecione: Normal, Alta ou Urgente." sqref="H2:H500">` +
      `<formula1>Listas_Oficiais!$E$2:$E$${priEndRow}</formula1>` +
      `</dataValidation>` +
      `</dataValidations>`;

    const updatedXml = xmlStr.replace('</sheetData>', `</sheetData>${dataValidationsXml}`);
    sheet1Entry.content = encoder.encode(updatedXml);
    sheet1Entry.size = sheet1Entry.content.length;
  }

  const finalZip = XLSX.CFB.write(cfb, { fileType: 'zip', type: 'array' });
  return new Uint8Array(finalZip);
}

export function downloadSecretariatTemplate() {
  const bytes = buildSecretariatTemplateBuffer();
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Modelo_Levantamento_Licitacoes_Secretarias.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
