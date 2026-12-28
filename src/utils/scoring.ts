import { CRITERIA, DOC_LINKED_CRITERIA, DOMAINS, MASTER_DOCS } from '../data/highSchoolData';
import {
  ActiveBonusSummary,
  ActiveDeductionSummary,
  AppPersistedState,
  CriterionDefinition,
  DomainId,
  DomainScoreSummary,
  FulfillmentChoice,
  OverallScoreSummary,
} from '../types/certification';

export const FULFILLMENT_MULTIPLIERS: Record<FulfillmentChoice, number | null> = {
  '100': 1.0,
  '75': 0.75,
  '50': 0.5,
  '25': 0.25,
  '0': 0,
  yes: 1.0,
  no: 0,
  na: null,
};

export const RATIO_OPTIONS: { value: FulfillmentChoice; label: string; shortLabel: string; factorText: string }[] = [
  { value: '100', label: '100% 이행', shortLabel: '100%', factorText: '×1.00' },
  { value: '75', label: '75~100% 미만', shortLabel: '75%↑', factorText: '×0.75' },
  { value: '50', label: '50~75% 미만', shortLabel: '50%↑', factorText: '×0.50' },
  { value: '25', label: '25~50% 미만', shortLabel: '25%↑', factorText: '×0.25' },
  { value: '0', label: '25% 미만 (미부여)', shortLabel: '25%↓', factorText: '0점' },
  { value: 'na', label: '해당없음 (모수 제외)', shortLabel: '해당없음', factorText: '제외' },
];

export const YESNO_OPTIONS: { value: FulfillmentChoice; label: string; shortLabel: string; factorText: string }[] = [
  { value: 'yes', label: '예 (충족)', shortLabel: '예', factorText: '×1.00' },
  { value: 'no', label: '아니오 (미충족)', shortLabel: '아니오', factorText: '0점' },
  { value: 'na', label: '해당없음 (모수 제외)', shortLabel: '해당없음', factorText: '제외' },
];

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function getCriterionScore(
  criterion: CriterionDefinition,
  state: AppPersistedState
): {
  isNa: boolean;
  earned: number;
  maxPoints: number;
  bonus: number;
  deduction: number;
} {
  const cState = state.criteria[criterion.id];
  const choice = cState?.fulfillment ?? criterion.defaultFulfillment;
  const multiplier = FULFILLMENT_MULTIPLIERS[choice];

  let bonus = 0;
  for (const b of criterion.bonusRules) {
    if (cState?.bonuses?.[b.id]) {
      bonus += b.points;
    }
  }

  let deduction = 0;
  for (const d of criterion.deductionRules) {
    const dState = cState?.deductions?.[d.id];
    if (dState?.active) {
      const qty = d.allowQuantity ? Math.max(1, dState.quantity || 1) : 1;
      deduction += Math.min(d.maxPoints, round2(d.unitPoints * qty));
    }
  }

  if (multiplier === null) {
    return {
      isNa: true,
      earned: 0,
      maxPoints: 0,
      bonus: round2(bonus),
      deduction: round2(deduction),
    };
  }

  return {
    isNa: false,
    earned: round2(criterion.maxPoints * multiplier),
    maxPoints: criterion.maxPoints,
    bonus: round2(bonus),
    deduction: round2(deduction),
  };
}

export function computeOverallSummary(state: AppPersistedState): OverallScoreSummary {
  const activeDeductions: ActiveDeductionSummary[] = [];
  const activeBonuses: ActiveBonusSummary[] = [];

  const domains = {} as Record<DomainId, DomainScoreSummary>;

  for (const domain of DOMAINS) {
    const domainCriteria = CRITERIA.filter((c) => c.domainId === domain.id);
    let adjustedMaxPoints = 0;
    let excludedPoints = 0;
    let rawEarnedPoints = 0;
    let bonusPoints = 0;
    let deductionPoints = 0;
    let naCount = 0;

    const catMap = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        baseMax: number;
        adjustedMax: number;
        rawEarned: number;
        bonus: number;
        deduction: number;
      }
    >();

    for (const cat of domain.categories) {
      catMap.set(cat.id, {
        categoryId: cat.id,
        categoryName: cat.name,
        baseMax: cat.maxPoints,
        adjustedMax: 0,
        rawEarned: 0,
        bonus: 0,
        deduction: 0,
      });
    }

    for (const c of domainCriteria) {
      const score = getCriterionScore(c, state);
      const catEntry = catMap.get(c.categoryId);

      if (score.isNa) {
        excludedPoints += c.maxPoints;
        naCount += 1;
      } else {
        adjustedMaxPoints += c.maxPoints;
        rawEarnedPoints += score.earned;
        if (catEntry) {
          catEntry.adjustedMax += c.maxPoints;
          catEntry.rawEarned = round2(catEntry.rawEarned + score.earned);
        }
      }

      bonusPoints = round2(bonusPoints + score.bonus);
      deductionPoints = round2(deductionPoints + score.deduction);

      if (catEntry) {
        catEntry.bonus = round2(catEntry.bonus + score.bonus);
        catEntry.deduction = round2(catEntry.deduction + score.deduction);
      }

      const cState = state.criteria[c.id];
      for (const d of c.deductionRules) {
        const dState = cState?.deductions?.[d.id];
        if (dState?.active) {
          const qty = d.allowQuantity ? Math.max(1, dState.quantity || 1) : 1;
          const deducted = Math.min(d.maxPoints, round2(d.unitPoints * qty));
          activeDeductions.push({
            ruleId: d.id,
            criterionId: c.id,
            criterionTitle: c.title,
            domainId: c.domainId,
            label: d.label,
            quantity: qty,
            unitLabel: d.unitLabel,
            unitPoints: d.unitPoints,
            deductedPoints: deducted,
            isPriority: d.isPriority,
          });
        }
      }

      for (const b of c.bonusRules) {
        if (cState?.bonuses?.[b.id]) {
          activeBonuses.push({
            ruleId: b.id,
            criterionId: c.id,
            criterionTitle: c.title,
            domainId: c.domainId,
            label: b.label,
            points: b.points,
          });
        }
      }
    }

    const convertedBasicScore =
      adjustedMaxPoints > 0 ? round1((rawEarnedPoints / adjustedMaxPoints) * 100) : 0;
    const finalScore = round1(Math.max(0, convertedBasicScore + bonusPoints - deductionPoints));

    domains[domain.id] = {
      domainId: domain.id,
      domainName: domain.name,
      baseMaxPoints: domain.baseMaxPoints,
      adjustedMaxPoints: round1(adjustedMaxPoints),
      excludedPoints: round1(excludedPoints),
      rawEarnedPoints: round1(rawEarnedPoints),
      convertedBasicScore,
      bonusPoints: round1(bonusPoints),
      deductionPoints: round1(deductionPoints),
      finalScore,
      naCount,
      categoryBreakdown: Array.from(catMap.values()),
    };
  }

  // Unique documents count vs item-referenced documents count
  // Exclude docs that only appear on N/A criteria from active denominator?
  // No, keep full clear denominator of all unique docs & all item refs so progress never jumps confusingly,
  // while showing both Unique Master Docs and Item Reference slots.
  const uniqueDocsTotal = MASTER_DOCS.length;
  let uniqueDocsAcquired = 0;
  let sharedDocsTotal = 0;
  let sharedDocsAcquired = 0;

  for (const doc of MASTER_DOCS) {
    const acquired = Boolean(state.docs[doc.docKey]?.acquired);
    if (acquired) uniqueDocsAcquired += 1;
    if ((DOC_LINKED_CRITERIA[doc.docKey]?.length ?? 0) >= 2) {
      sharedDocsTotal += 1;
      if (acquired) sharedDocsAcquired += 1;
    }
  }

  let refDocsTotal = 0;
  let refDocsAcquired = 0;
  for (const c of CRITERIA) {
    for (const key of c.docKeys) {
      refDocsTotal += 1;
      if (state.docs[key]?.acquired) {
        refDocsAcquired += 1;
      }
    }
  }

  const totalRawEarned = round1(domains.A.rawEarnedPoints + domains.B.rawEarnedPoints + domains.C.rawEarnedPoints);
  const totalAdjustedMax = round1(domains.A.adjustedMaxPoints + domains.B.adjustedMaxPoints + domains.C.adjustedMaxPoints);
  const averageConvertedBasic = round1(
    (domains.A.convertedBasicScore + domains.B.convertedBasicScore + domains.C.convertedBasicScore) / 3
  );
  const totalBonus = round1(domains.A.bonusPoints + domains.B.bonusPoints + domains.C.bonusPoints);
  const totalDeduction = round1(domains.A.deductionPoints + domains.B.deductionPoints + domains.C.deductionPoints);
  const averageFinalScore = round1(
    (domains.A.finalScore + domains.B.finalScore + domains.C.finalScore) / 3
  );

  return {
    domains,
    totalRawEarned,
    totalAdjustedMax,
    averageConvertedBasic,
    totalBonus,
    totalDeduction,
    averageFinalScore,
    activeDeductions,
    activeBonuses,
    uniqueDocsTotal,
    uniqueDocsAcquired,
    uniqueDocsRate: uniqueDocsTotal > 0 ? round1((uniqueDocsAcquired / uniqueDocsTotal) * 100) : 0,
    refDocsTotal,
    refDocsAcquired,
    refDocsRate: refDocsTotal > 0 ? round1((refDocsAcquired / refDocsTotal) * 100) : 0,
    sharedDocsTotal,
    sharedDocsAcquired,
  };
}

export function getCertificationDeadlineInfo(approvalDate: string): {
  deadlineDate: string | null;
  daysRemaining: number | null;
  statusText: string;
} {
  if (!approvalDate) {
    return {
      deadlineDate: null,
      daysRemaining: null,
      statusText: '사용승인일 미입력 (입력 시 2년 기한 자동 산정)',
    };
  }
  const parsed = new Date(`${approvalDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { deadlineDate: null, daysRemaining: null, statusText: '날짜 형식 확인 필요' };
  }
  const deadline = new Date(parsed);
  deadline.setFullYear(deadline.getFullYear() + 2);
  const y = deadline.getFullYear();
  const m = String(deadline.getMonth() + 1).padStart(2, '0');
  const d = String(deadline.getDate()).padStart(2, '0');
  const deadlineDate = `${y}-${m}-${d}`;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = deadline.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysRemaining < 0) {
    return {
      deadlineDate,
      daysRemaining,
      statusText: `기한 경과 (D+${Math.abs(daysRemaining)}일)`,
    };
  }
  if (daysRemaining === 0) {
    return {
      deadlineDate,
      daysRemaining: 0,
      statusText: '본인증 법정 기한 당일 (D-Day)',
    };
  }
  return {
    deadlineDate,
    daysRemaining,
    statusText: `본인증 기한까지 D-${daysRemaining}일`,
  };
}

export function getEstimatedGrade(summary: OverallScoreSummary): {
  label: string;
  tone: 'emerald' | 'blue' | 'amber' | 'red';
  detail: string;
} {
  const minDomain = Math.min(
    summary.domains.A.finalScore,
    summary.domains.B.finalScore,
    summary.domains.C.finalScore
  );
  const avg = summary.averageFinalScore;

  if (avg >= 90 && minDomain >= 80) {
    return {
      label: '최우수 등급권 (예상)',
      tone: 'emerald',
      detail: '3개 분야 평균 90점 이상 및 각 분야 80점 이상 충족권',
    };
  }
  if (avg >= 80 && minDomain >= 70) {
    return {
      label: '우수 등급권 (예상)',
      tone: 'blue',
      detail: '3개 분야 평균 80점 이상 및 각 분야 70점 이상 충족권',
    };
  }
  if (avg >= 70) {
    return {
      label: '인증 기준 보완 필요',
      tone: 'amber',
      detail: '감점 항목 해소 또는 이행률 상향 검토 필요',
    };
  }
  return {
    label: '인증 미달 위험 (집중 보완)',
    tone: 'red',
    detail: '감점 요인 및 미이행 항목 우선 정비 필요',
  };
}
