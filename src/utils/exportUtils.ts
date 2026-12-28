import { CRITERIA, DOC_LINKED_CRITERIA, MASTER_DOC_MAP } from '../data/highSchoolData';
import { AppPersistedState, OverallScoreSummary } from '../types/certification';
import { FULFILLMENT_MULTIPLIERS, getCriterionScore } from './scoring';

function escapeCsvCell(value: string | number | boolean | undefined | null): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const FULFILLMENT_LABELS: Record<string, string> = {
  '100': '100% (×1.00)',
  '75': '75~100% 미만 (×0.75)',
  '50': '50~75% 미만 (×0.50)',
  '25': '25~50% 미만 (×0.25)',
  '0': '25% 미만 (0점)',
  yes: '예 (×1.00)',
  no: '아니오 (0점)',
  na: '해당없음 (모수 제외)',
};

export function generateCsvContent(
  state: AppPersistedState,
  summary: OverallScoreSummary
): string {
  const lines: string[] = [];

  // Summary Header Block
  lines.push(['[교육시설안전인증 연계 신설학교 시설관리 가이드 - 서류 현황 및 점수 시뮬레이션 요약]'].map(escapeCsvCell).join(','));
  lines.push(['학교명', state.schoolMeta.schoolName, '사용승인일', state.schoolMeta.approvalDate || '미입력', '개교일', state.schoolMeta.openingDate || '미입력'].map(escapeCsvCell).join(','));
  lines.push([
    '고유 서류 확보률',
    `${summary.uniqueDocsAcquired}/${summary.uniqueDocsTotal}종 (${summary.uniqueDocsRate}%)`,
    '항목별 서류 확보률',
    `${summary.refDocsAcquired}/${summary.refDocsTotal}건 (${summary.refDocsRate}%)`,
    '3개 분야 평균 최종점수',
    `${summary.averageFinalScore}점`,
  ].map(escapeCsvCell).join(','));
  lines.push('');

  // Domain Scores Table
  lines.push(['분야', '기본만점', '조정만점(모수제외반영)', '원획득점수', '100점환산기본', '가산점(+)', '감점(-)', '최종시뮬레이션점수'].map(escapeCsvCell).join(','));
  (['A', 'B', 'C'] as const).forEach((id) => {
    const d = summary.domains[id];
    lines.push([
      d.domainName,
      d.baseMaxPoints,
      d.adjustedMaxPoints,
      d.rawEarnedPoints,
      d.convertedBasicScore,
      d.bonusPoints,
      d.deductionPoints,
      d.finalScore,
    ].map(escapeCsvCell).join(','));
  });
  lines.push('');

  // Detailed Criteria + Document Table
  lines.push([
    '분야',
    '중분류',
    '항목코드',
    '항목명',
    '배점',
    '이행률선택',
    '획득점수',
    '가산점(+)',
    '감점(-)',
    '감점상세내역',
    '항목메모',
    '서류코드(docKey)',
    '필수제출서류명',
    '서류출처',
    '서류유형',
    '공통연동수',
    '확보여부',
    '파일명',
    '확보처',
    '서류메모',
  ].map(escapeCsvCell).join(','));

  for (const c of CRITERIA) {
    const cState = state.criteria[c.id];
    const score = getCriterionScore(c, state);
    const fulfillmentChoice = cState?.fulfillment ?? c.defaultFulfillment;
    const activeDedText = c.deductionRules
      .filter((r) => cState?.deductions?.[r.id]?.active)
      .map((r) => {
        const qty = r.allowQuantity ? cState?.deductions?.[r.id]?.quantity || 1 : 1;
        const pts = Math.min(r.maxPoints, r.unitPoints * qty);
        return `${r.label}(${qty}${r.unitLabel}, -${pts}점)`;
      })
      .join(' / ');

    for (const docKey of c.docKeys) {
      const docDef = MASTER_DOC_MAP[docKey];
      const docState = state.docs[docKey];
      const linkedCount = DOC_LINKED_CRITERIA[docKey]?.length ?? 1;

      lines.push([
        c.domainId,
        c.categoryName,
        c.id,
        c.title,
        c.maxPoints,
        FULFILLMENT_LABELS[fulfillmentChoice] ?? fulfillmentChoice,
        FULFILLMENT_MULTIPLIERS[fulfillmentChoice] === null ? '해당없음' : score.earned,
        score.bonus,
        score.deduction > 0 ? -score.deduction : 0,
        activeDedText,
        cState?.memo || '',
        docKey,
        docDef?.title ?? docKey,
        docDef?.source ?? '',
        docDef?.kind ?? '',
        linkedCount >= 2 ? `공통(${linkedCount}곳)` : '개별(1곳)',
        docState?.acquired ? '확보완료' : '미확보',
        docState?.fileName || '',
        docState?.sourceNote || '',
        docState?.memo || '',
      ].map(escapeCsvCell).join(','));
    }
  }

  // UTF-8 BOM for Korean Excel compatibility
  return '\uFEFF' + lines.join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseBackupJson(rawText: string): AppPersistedState | null {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.docs !== 'object' || typeof parsed.criteria !== 'object') return null;
    return parsed as AppPersistedState;
  } catch {
    return null;
  }
}
