export type DomainId = 'A' | 'B' | 'C';

export type DocSource =
  | '시공사 준공도서'
  | '법정검사·용역'
  | '개교 후 자체작성'
  | '현장촬영'
  | '지자체·외부기관';

export type DocKind =
  | '도면'
  | '확인서·필증'
  | '점검표·관리대장'
  | '성적서·보고서'
  | '공통 현장사진'
  | '개별 현장사진'
  | '행정·협의문서';

export type ScoringType = 'ratio' | 'yesno';

export type FulfillmentChoice =
  | '100'
  | '75'
  | '50'
  | '25'
  | '0'
  | 'yes'
  | 'no'
  | 'na';

export interface MasterDocDefinition {
  docKey: string;
  title: string;
  source: DocSource;
  kind: DocKind;
  description: string;
  isCommonPhoto?: boolean;
  procurementTip: string;
}

export interface DeductionRule {
  id: string;
  criterionId: string;
  label: string;
  detail: string;
  unitPoints: number;
  maxPoints: number;
  unitLabel: string;
  allowQuantity: boolean;
  isPriority: boolean;
  priorityCheckTiming: '개교 전 필수' | '개교 전·후 상시' | '개교 후 수시';
}

export interface BonusRule {
  id: string;
  criterionId: string;
  label: string;
  detail: string;
  points: number;
}

export interface CriterionDefinition {
  id: string;
  domainId: DomainId;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  maxPoints: number;
  scoringType: ScoringType;
  docKeys: string[];
  defaultFulfillment: FulfillmentChoice;
  presetMemo?: string;
  isHighSchoolNaDefault?: boolean;
  isPriorityDeduction?: boolean;
  deductionRules: DeductionRule[];
  bonusRules: BonusRule[];
}

export interface DomainDefinition {
  id: DomainId;
  name: string;
  shortName: string;
  baseMaxPoints: number;
  categories: {
    id: string;
    name: string;
    maxPoints: number;
  }[];
}

export interface DocUserState {
  acquired: boolean;
  fileName: string;
  sourceNote: string;
  memo: string;
  attachmentUrl: string;
  attachmentName: string;
  attachmentType: string;
  updatedAt?: string;
}

export interface DeductionUserState {
  active: boolean;
  quantity: number;
}

export interface CriterionUserState {
  fulfillment: FulfillmentChoice;
  memo: string;
  deductions: Record<string, DeductionUserState>;
  bonuses: Record<string, boolean>;
}

export interface SchoolMeta {
  schoolName: string;
  approvalDate: string;
  openingDate: string;
  deadlineMemo: string;
}

export interface AppPersistedState {
  version: number;
  preset: 'high_school';
  schoolMeta: SchoolMeta;
  docs: Record<string, DocUserState>;
  criteria: Record<string, CriterionUserState>;
  lastSavedAt?: string;
}

export interface ActiveDeductionSummary {
  ruleId: string;
  criterionId: string;
  criterionTitle: string;
  domainId: DomainId;
  label: string;
  quantity: number;
  unitLabel: string;
  unitPoints: number;
  deductedPoints: number;
  isPriority: boolean;
}

export interface ActiveBonusSummary {
  ruleId: string;
  criterionId: string;
  criterionTitle: string;
  domainId: DomainId;
  label: string;
  points: number;
}

export interface DomainScoreSummary {
  domainId: DomainId;
  domainName: string;
  baseMaxPoints: number;
  adjustedMaxPoints: number;
  excludedPoints: number;
  rawEarnedPoints: number;
  convertedBasicScore: number;
  bonusPoints: number;
  deductionPoints: number;
  finalScore: number;
  naCount: number;
  categoryBreakdown: {
    categoryId: string;
    categoryName: string;
    baseMax: number;
    adjustedMax: number;
    rawEarned: number;
    bonus: number;
    deduction: number;
  }[];
}

export interface OverallScoreSummary {
  domains: Record<DomainId, DomainScoreSummary>;
  totalRawEarned: number;
  totalAdjustedMax: number;
  averageConvertedBasic: number;
  totalBonus: number;
  totalDeduction: number;
  averageFinalScore: number;
  activeDeductions: ActiveDeductionSummary[];
  activeBonuses: ActiveBonusSummary[];
  uniqueDocsTotal: number;
  uniqueDocsAcquired: number;
  uniqueDocsRate: number;
  refDocsTotal: number;
  refDocsAcquired: number;
  refDocsRate: number;
  sharedDocsTotal: number;
  sharedDocsAcquired: number;
}
