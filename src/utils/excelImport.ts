import * as XLSX from 'xlsx';
import { Process, Stage, StageStatus } from '../types/licitacao';
import { DEFAULT_STAGES_TEMPLATE, SECRETARIAS_MUNICIPAIS } from './constants';
import { calculateCalendarDays, formatSecretariatName, matchOfficialSecretariat, isProcessInExecution } from './formatters';

export function normalizeKey(str: unknown): string {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STAGE_DATE_RANGES: Array<{ start: string; end: string }> = [
  { start: '2026-08-22', end: '2026-09-05' }, // 1. Formalização da Demanda (DFD)
  { start: '2026-09-06', end: '2026-09-20' }, // 2. ETP e Termo de Referência
  { start: '2026-09-21', end: '2026-10-05' }, // 3. Pesquisa de Preços
  { start: '2026-10-06', end: '2026-10-21' }, // 4. Minuta do Edital e Controle de Legalidade
  { start: '2026-10-22', end: '2026-11-04' }, // 5. Divulgação do Edital (PNCP)
  { start: '2026-11-05', end: '2026-11-19' }, // 6. Propostas, Julgamento e Habilitação
  { start: '2026-11-20', end: '2026-12-03' }, // 7. Homologação e Adjudicação
];

export function inferStageOrderFromText(
  movement: string,
  sector: string,
  rawStageField?: string
): number {
  if (rawStageField) {
    const match = String(rawStageField).match(/([1-8])/);
    if (match) {
      return Number(match[1]);
    }
  }

  const text = normalizeKey(`${movement} ${rawStageField || ''}`);
  const secNorm = normalizeKey(sector);

  // 1. Formalização da Demanda (DFD) - check early if waiting for demands / initial planning
  if (
    text.includes('AGUARDANDO DEMANDA') ||
    text.includes('AGUARANDO DEMANDA') ||
    text.includes('DFD') ||
    text.includes('FORMALIZACAO DA DEMANDA') ||
    text.includes('ELABORACAO PROCESSUAL') ||
    text.includes('ABERTURA DE PROCESSO') ||
    text.includes('AUTUACAO') ||
    text.includes('FASE INICIAL') ||
    text === 'INICIO'
  ) {
    return 1;
  }

  // 7. Homologação e Adjudicação
  if (
    text.includes('HOMOLOG') ||
    text.includes('ADJUDIC') ||
    text.includes('ASSINATURA DE CONTRATO') ||
    text.includes('ASSINATURA DO CONTRATO') ||
    text.includes('FORMALIZACAO DO CONTRATO') ||
    text.includes('EMPENHO') ||
    text.includes('ATA DE REGISTRO') ||
    text.includes('CONCLUID') ||
    text.includes('FINALIZAD') ||
    text.includes('AGUARDANDO MATERIAL')
  ) {
    return 7;
  }

  // 6. Propostas, Julgamento e Habilitação
  if (
    text.includes('DISPUTA') ||
    text.includes('SESSAO PUBLICA') ||
    text.includes('LANCE') ||
    text.includes('JULGAMENTO') ||
    text.includes('HABILITACAO') ||
    text.includes('RECURSO') ||
    text.includes('PREGOEIRO') ||
    text.includes('AMOSTRA') ||
    text.includes('ABERTURA DE PROPOSTA') ||
    text.includes('ANALISE DE PROPOSTA')
  ) {
    return 6;
  }

  // 5. Divulgação do Edital (PNCP)
  if (
    text.includes('PUBLICACAO DO EDITAL') ||
    text.includes('DIVULGACAO DO EDITAL') ||
    text.includes('PNCP') ||
    text.includes('AVISO DE LICITACAO') ||
    text.includes('EDITAL PUBLICADO') ||
    text.includes('PARA PUBLICACAO') ||
    text.includes('AGENDADO PREGAO')
  ) {
    return 5;
  }

  // 4. Minuta do Edital e Controle de Legalidade
  if (
    text.includes('MINUTA') ||
    text.includes('EDITAL') ||
    text.includes('PARECER') ||
    text.includes('JURIDIC') ||
    text.includes('PROCURADORIA') ||
    text.includes('PGM') ||
    text.includes('LEGALIDADE') ||
    text.includes('CONTROLE INTERNO') ||
    text.includes('CGM') ||
    secNorm.includes('PGM') ||
    secNorm.includes('PROCURADORIA') ||
    secNorm.includes('JURIDIC')
  ) {
    return 4;
  }

  // 3. Pesquisa de Preços
  if (
    text.includes('PESQUISA DE PRECO') ||
    text.includes('PESQUISA MERCADOLOGICA') ||
    text.includes('COTACAO') ||
    text.includes('MAPA DE PRECO') ||
    text.includes('MAPA COMPARATIVO') ||
    text.includes('ORCAMENT') ||
    text.includes('DOTACAO') ||
    text.includes('RESERVA ORCAMENTARIA') ||
    text.includes('PRECO') ||
    secNorm.includes('FINANCAS') ||
    secNorm.includes('FAZENDA') ||
    secNorm.includes('CONTABILIDADE')
  ) {
    return 3;
  }

  // 1. Formalização da Demanda (DFD)
  if (
    text.includes('DFD') ||
    text.includes('FORMALIZACAO DA DEMANDA') ||
    text.includes('ELABORACAO PROCESSUAL') ||
    text.includes('ABERTURA DE PROCESSO') ||
    text.includes('AUTUACAO') ||
    text.includes('FASE INICIAL')
  ) {
    return 1;
  }

  // 2. ETP e Termo de Referência
  if (
    text.includes('ETP') ||
    text.includes('ESTUDO TECNICO') ||
    text.includes('TERMO DE REFERENCIA') ||
    text.includes('PROJETO BASICO') ||
    text.includes('RESSALVA') ||
    text.includes('JUNTADA') ||
    text.includes('ELABORACAO')
  ) {
    return 2;
  }

  if (secNorm.includes('SECOMP') || secNorm.includes('COMPRAS') || secNorm.includes('CPL')) {
    return 3;
  }

  return 2;
}

export function buildStagesForProcess(params: {
  isoDate: string;
  movement: string;
  sector: string;
  stageOrder?: number;
  nextActionObs?: string;
}): Stage[] {
  const { isoDate, movement, sector, stageOrder, nextActionObs } = params;
  const inExecution = stageOrder === 8 || isProcessInExecution(movement);
  const activeOrder = inExecution ? 7 : (stageOrder || inferStageOrderFromText(movement, sector));
  const daysStopped = calculateCalendarDays(isoDate, '2026-10-26');
  const movNorm = normalizeKey(movement);

  let activeStatus: StageStatus = 'em_andamento';
  if (inExecution) {
    activeStatus = 'concluida';
  } else if (daysStopped > 15) {
    activeStatus = 'atrasada';
  } else if (daysStopped >= 7 || movNorm.includes('RESSALVA') || movNorm.includes('PENDENCIA')) {
    activeStatus = 'atencao';
  }

  // Timeline bounds:
  // Past + Present (stages 1..activeOrder): distributed from 2026-08-21 up to 2026-10-26 (HOJE)
  // Future (stages activeOrder+1..7): distributed from 2026-10-27 up to 2026-12-03 (after HOJE)
  const timelineStartMs = Date.parse('2026-08-21T00:00:00Z');
  const todayMs = Date.parse('2026-10-26T00:00:00Z');
  const timelineEndMs = Date.parse('2026-12-03T00:00:00Z');
  const dayMs = 86400000;

  const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

  return DEFAULT_STAGES_TEMPLATE.map((stgTemplate, idx) => {
    const order = idx + 1;

    let startIso = '2026-10-01';
    let endIso = '2026-10-26';

    if (order <= activeOrder) {
      const totalPastDays = Math.round((todayMs - timelineStartMs) / dayMs); // 66 days
      const slotDays = Math.floor(totalPastDays / activeOrder);
      const sMs = timelineStartMs + (order - 1) * slotDays * dayMs;
      const eMs = order === activeOrder ? todayMs : timelineStartMs + (order * slotDays - 1) * dayMs;
      startIso = toIso(sMs);
      endIso = toIso(Math.max(sMs, eMs));
    } else {
      const futureCount = 7 - activeOrder;
      const futureStartMs = todayMs + dayMs; // 2026-10-27
      const totalFutureDays = Math.round((timelineEndMs - futureStartMs) / dayMs); // 37 days
      const futureIdx = order - activeOrder - 1;
      const slotDays = Math.floor(totalFutureDays / futureCount);
      const sMs = futureStartMs + futureIdx * slotDays * dayMs;
      const eMs = order === 7 ? timelineEndMs : futureStartMs + ((futureIdx + 1) * slotDays - 1) * dayMs;
      startIso = toIso(sMs);
      endIso = toIso(Math.max(sMs, eMs));
    }

    let status: StageStatus = 'nao_iniciada';
    if (inExecution || order < activeOrder) {
      status = 'concluida';
    } else if (order === activeOrder) {
      status = activeStatus;
    }

    return {
      ...stgTemplate,
      id: `stg-${order}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      targetStartDate: startIso,
      targetEndDate: endIso,
      actualStartDate: order <= activeOrder ? startIso : undefined,
      actualEndDate: inExecution || order < activeOrder ? endIso : undefined,
      lastUpdated: isoDate,
      status,
      responsibleSector: order === activeOrder ? sector.trim() : stgTemplate.responsibleSector,
      pendingReason: order === activeOrder ? movement.toUpperCase() : undefined,
      nextAction: order === activeOrder && nextActionObs ? nextActionObs : undefined,
    };
  });
}

function parseFlexibleDate(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';

  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(excelEpoch.getTime() + raw * 86400000);
    return d.toISOString().slice(0, 10);
  }

  const str = String(raw).trim();
  if (!str) return '';

  // Check if numeric string (Excel serial as string)
  if (/^\d{5}(\.\d+)?$/.test(str)) {
    const serial = Number(str);
    const parsed = XLSX.SSF.parse_date_code(serial);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 3) {
      const p0 = parts[0].trim();
      const p1 = parts[1].trim();
      const p2 = parts[2].trim().slice(0, 4);
      if (isNaN(Number(p0)) || isNaN(Number(p1)) || isNaN(Number(p2))) return '';
      if (Number(p1) > 12 && Number(p0) <= 12) {
        const year = p2.length === 2 ? `20${p2}` : p2;
        return `${year}-${p0.padStart(2, '0')}-${p1.padStart(2, '0')}`;
      }
      const year = p2.length === 2 ? `20${p2}` : p2;
      return `${year}-${p1.padStart(2, '0')}-${p0.padStart(2, '0')}`;
    } else if (parts.length === 2) {
      const p0 = parts[0].trim();
      const p1 = parts[1].trim();
      if (!isNaN(Number(p0)) && !isNaN(Number(p1)) && Number(p0) >= 1 && Number(p0) <= 31 && Number(p1) >= 1 && Number(p1) <= 12) {
        return `2026-${p1.padStart(2, '0')}-${p0.padStart(2, '0')}`;
      }
    }
  }

  if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].slice(0, 2).padStart(2, '0')}`;
      }
      const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2].slice(0, 4);
      return `${year}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }

  return '';
}

export async function parseSpreadsheetsToProcesses(
  files: File[],
  defaultSecretariat: string = SECRETARIAS_MUNICIPAIS[0]
): Promise<{ processes: Omit<Process, 'id' | 'history'>[]; errors: string[] }> {
  const importedProcesses: Omit<Process, 'id' | 'history'>[] = [];
  const errors: string[] = [];

  for (const file of files) {
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });

      let fileCount = 0;
      const fileNameClean = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();

      for (const sheetName of wb.SheetNames) {
        const normSheetName = normalizeKey(sheetName);
        if (normSheetName.includes('INSTRUCOES') || normSheetName.includes('LISTAS OFICIAIS')) continue;

        const ws = wb.Sheets[sheetName];
        if (!ws) continue;

        const matrix = XLSX.utils.sheet_to_json<any[]>(ws, {
          header: 1,
          raw: true,
          defval: '',
        });

        if (!matrix || matrix.length === 0) continue;

        // Find the true header row by scoring rows in the first 25 lines
        // A real header row has multiple non-empty cells matching column keywords (not a single merged title cell)
        let headerRowIndex = -1;
        let bestScore = 0;
        let bannerSecretariat: string | null = null;

        for (let r = 0; r < Math.min(matrix.length, 25); r++) {
          const rawRow = matrix[r] || [];
          const rowCells = rawRow.map(normalizeKey);
          const nonEmptyCount = rowCells.filter(c => c.length > 0).length;

          // Check if a banner/title row in the top lines names the Secretariat
          if (nonEmptyCount >= 1 && nonEmptyCount <= 3 && !bannerSecretariat) {
            const joinedRow = rawRow.map(c => String(c ?? '').trim()).filter(Boolean).join(' ');
            const matchedBanner = matchOfficialSecretariat(joinedRow);
            if (matchedBanner) {
              bannerSecretariat = matchedBanner;
            }
          }

          if (nonEmptyCount < 2) continue;

          let score = 0;
          if (rowCells.some(c => c.includes('PROCESSO') || c.includes('PROTOCOLO') || c.includes('PROC') || c === 'N' || c.includes('NUMERO') || c.includes('SEI') || c.includes('ADM'))) score += 2;
          if (rowCells.some(c => c.includes('DESCRI') || c.includes('OBJETO') || c.includes('ASSUNTO') || c.includes('DEMANDA') || c.includes('HISTORICO') || c.includes('ESPECIFICACAO'))) score += 2;
          if (rowCells.some(c => c.includes('ANDAMENTO') || c.includes('SITUACAO') || c.includes('STATUS') || c.includes('MOVIMENTACAO') || c.includes('FASE'))) score += 2;
          if (rowCells.some(c => c.includes('SETOR') || c.includes('ONDE ESTA') || c.includes('LOCAL') || c.includes('LOTACAO') || c.includes('DEPARTAMENTO'))) score += 1;
          if (rowCells.some(c => c.includes('DATA') || c.includes('ATUALIZACAO') || c.includes('ENTRADA'))) score += 1;

          if (score > bestScore) {
            bestScore = score;
            headerRowIndex = r;
          }
        }

        const hasHeaderRow = headerRowIndex !== -1 && bestScore >= 2;
        if (!hasHeaderRow) {
          headerRowIndex = matrix.findIndex(row => (row || []).filter(c => String(c ?? '').trim().length > 0).length >= 2);
          if (headerRowIndex === -1) headerRowIndex = 0;
        }

        const headers = hasHeaderRow ? (matrix[headerRowIndex] || []).map(normalizeKey) : [];

        const findColIndex = (predicates: ((h: string, idx: number) => boolean)[]): number => {
          for (const pred of predicates) {
            const idx = headers.findIndex((h, i) => h.length > 0 && pred(h, i));
            if (idx !== -1) return idx;
          }
          return -1;
        };

        const procCol = findColIndex([
          h => (h.includes('PROCESSO') || h.includes('PROTOCOLO') || h.includes('SEI')) && !h.includes('DESCRI') && !h.includes('OBJETO'),
          h => h.includes('PROC') && !h.includes('DESCRI') && !h.includes('OBJETO'),
          h => (h.includes('NUMERO') || h === 'N') && !h.includes('DESCRI') && !h.includes('OBJETO'),
        ]);
        const descCol = findColIndex([
          (h, i) => i !== procCol && (h.includes('DESCRI') || h.includes('OBJETO')),
          (h, i) => i !== procCol && (h.includes('ASSUNTO') || h.includes('DEMANDA') || h.includes('HISTORICO') || h.includes('ESPECIFICACAO') || h.includes('SERVICO') || h.includes('CONTRATACAO') || h.includes('LICITACAO')),
        ]);
        const secCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && (h.includes('SECRETARIA SOLICITANTE') || h.includes('ORGAO SOLICITANTE') || h.includes('DEMANDANTE') || h === 'SECRETARIA' || h === 'ORGAO'),
        ]);
        const movCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && (h.includes('ANDAMENTO') || h.includes('SITUACAO') || h.includes('STATUS') || h.includes('MOVIMENTACAO') || h.includes('PROVIDENCIA')),
        ]);
        const sectorCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && (h.includes('SETOR') || h.includes('ONDE ESTA') || h.includes('LOCAL') || h.includes('DEPARTAMENTO')),
        ]);
        const dateCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && (h.includes('DATA') || h.includes('ATUALIZACAO') || h.includes('ULTIMA')),
        ]);
        const stageCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && (h.includes('FASE') || h.includes('ETAPA') || h.includes('14 133')),
        ]);
        const prioCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && h.includes('PRIORIDADE'),
        ]);
        const obsCol = findColIndex([
          (h, i) => i !== procCol && i !== descCol && i !== movCol && (h.includes('OBSERVAC') || h.includes('PROVIDENCIA') || h.includes('OBS')),
        ]);

        const startRow = hasHeaderRow ? headerRowIndex + 1 : headerRowIndex;

        // Determine the file/sheet-level Secretariat if the file or sheet tab is named after a Secretariat
        const fileLevelSec =
          matchOfficialSecretariat(fileNameClean) ||
          matchOfficialSecretariat(sheetName) ||
          bannerSecretariat;

        for (let r = startRow; r < matrix.length; r++) {
          const row = matrix[r];
          if (!row || row.length === 0) continue;

          const nonEmptyCells = row
            .map((cell, idx) => ({ val: String(cell ?? '').trim(), idx }))
            .filter(item => item.val.length > 0);
          if (nonEmptyCells.length === 0) continue;

          let procNum = procCol !== -1 ? String(row[procCol] ?? '').trim() : (nonEmptyCells[0]?.val || '');
          let desc =
            descCol !== -1
              ? String(row[descCol] ?? '').trim()
              : (nonEmptyCells.find(item => item.idx !== procCol)?.val || nonEmptyCells[1]?.val || '');

          if (!procNum && !desc) continue;

          const normProc = normalizeKey(procNum);
          const normDesc = normalizeKey(desc);

          // Skip repeated header rows
          if (
            (normProc.includes('PROCESSO') || normProc.includes('DESCRI') || normProc.includes('OBJETO')) &&
            (normDesc.includes('PROCESSO') || normDesc.includes('DESCRI') || normDesc.includes('OBJETO'))
          ) {
            continue;
          }

          // Skip footer/signature rows that have no process number
          if (!procNum) {
            const rawMovCheck = movCol !== -1 ? String(row[movCol] ?? '').trim() : '';
            if (
              (!rawMovCheck && nonEmptyCells.length <= 1) ||
              normDesc.startsWith('MAT ') ||
              normDesc.includes('MATRICULA') ||
              normDesc.startsWith('SECRETARIA ') ||
              normDesc.startsWith('SECRETARIO ')
            ) {
              continue;
            }
          }

          // Auto-detect if processNumber and object were swapped in the sheet
          const looksLikeProcNum = (val: string) => /\d+\/\d{2,4}/.test(val) || /^ARC[-.\s]?\d+/i.test(val);
          if (procNum && desc && desc.length < 35 && !looksLikeProcNum(procNum) && looksLikeProcNum(desc)) {
            const temp = procNum;
            procNum = desc;
            desc = temp;
          }

          const finalProcNum = procNum || `S/N-${r}`;
          const finalDesc = desc || 'PROCESSO IMPORTADO PELA SECRETARIA';

          const secFromCell = secCol !== -1 ? String(row[secCol] ?? '').trim() : '';
          const sec =
            (secCol !== -1 && matchOfficialSecretariat(secFromCell)) ||
            fileLevelSec ||
            matchOfficialSecretariat(secFromCell) ||
            matchOfficialSecretariat(defaultSecretariat) ||
            formatSecretariatName(secFromCell || defaultSecretariat || fileNameClean || sheetName);

          const mov = (movCol !== -1 ? String(row[movCol] ?? '').trim() : '') || 'EM TRAMITAÇÃO';
          const sector = (sectorCol !== -1 ? String(row[sectorCol] ?? '').trim() : '') || sec || 'Secretaria';
          const rawDate = dateCol !== -1 ? row[dateCol] : '';
          const rawStage = stageCol !== -1 ? String(row[stageCol] ?? '').trim() : '';
          const rawPriority = (prioCol !== -1 ? String(row[prioCol] ?? '').trim() : 'Alta').toLowerCase();
          const nextActionObs = obsCol !== -1 ? String(row[obsCol] ?? '').trim() : '';

          const isoDate = parseFlexibleDate(rawDate);
          const inferredOrder = inferStageOrderFromText(mov, sector, rawStage);
          const inExecution = inferredOrder >= 8 || isProcessInExecution(mov);
          const stageOrder = inExecution ? 8 : inferredOrder;

          const priority = rawPriority.includes('urg')
            ? 'urgente'
            : rawPriority.includes('norm') || rawPriority.includes('med') || rawPriority.includes('baix')
              ? 'media'
              : 'alta';

          const generatedStages = buildStagesForProcess({
            isoDate,
            movement: mov,
            sector,
            stageOrder,
            nextActionObs,
          });

          const daysStopped = calculateCalendarDays(isoDate, '2026-10-26');
          const movNorm = normalizeKey(mov);
          const overallStatus =
            inExecution || (stageOrder === 7 && (movNorm.includes('CONCLUID') || movNorm.includes('HOMOLOGAD')))
              ? 'concluido'
              : daysStopped > 15
                ? 'paralisado'
                : daysStopped >= 7 || movNorm.includes('RESSALVA')
                  ? 'aguardando_providencia'
                  : 'em_andamento';

          importedProcesses.push({
            processNumber: finalProcNum,
            object: finalDesc.toUpperCase(),
            secretariat: sec,
            currentMovement: mov.toUpperCase(),
            currentSector: sector,
            modality: 'pregao_eletronico',
            estimatedValue: 0,
            priority,
            openingDate: isoDate,
            targetCompletionDate: '2026-11-30',
            originalTargetCompletionDate: '2026-11-30',
            managerInCharge: sector,
            overallStatus,
            description: nextActionObs ? `${finalDesc} — Obs: ${nextActionObs}` : finalDesc,
            lastUpdated: isoDate,
            stages: generatedStages,
            documents: [],
          });

          fileCount++;
        }
      }

      if (fileCount === 0) {
        errors.push(`Nenhum processo encontrado no arquivo "${file.name}".`);
      }
    } catch (err: any) {
      errors.push(`Erro ao ler "${file.name}": ${err?.message || 'Formato inválido'}`);
    }
  }

  return { processes: importedProcesses, errors };
}
