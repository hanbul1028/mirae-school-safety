import React from 'react';
import { CalendarClock, FileCheck2, Layers, TrendingDown, TrendingUp } from 'lucide-react';
import { AppPersistedState, DomainId, OverallScoreSummary, SchoolMeta } from '../types/certification';
import { getCertificationDeadlineInfo, getEstimatedGrade } from '../utils/scoring';

interface SummaryDashboardProps {
  state: AppPersistedState;
  summary: OverallScoreSummary;
  onUpdateSchoolMeta: (patch: Partial<SchoolMeta>) => void;
  onSelectDomainTab: (domain: DomainId) => void;
  onOpenSharedDocs: () => void;
  onOpenScoreView: () => void;
}

export const SummaryDashboard: React.FC<SummaryDashboardProps> = ({
  state,
  summary,
  onUpdateSchoolMeta,
  onSelectDomainTab,
  onOpenSharedDocs,
  onOpenScoreView,
}) => {
  const deadlineInfo = getCertificationDeadlineInfo(state.schoolMeta.approvalDate);
  const grade = getEstimatedGrade(summary);

  const gradeBadgeTone = {
    emerald: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    blue: 'text-[#1E3A5F] bg-[#EEF3F8] border-[#CBD8E6]',
    amber: 'text-amber-800 bg-amber-50 border-amber-200',
    red: 'text-red-800 bg-red-50 border-red-200',
  }[grade.tone];

  return (
    <section aria-label="서류 확보 현황 및 점수 요약" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Row 1: Core KPI Strip (Flat 4-column grid separated by 1px borders, no nested cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {/* KPI 1: Unique vs Item-Reference Document Rate */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">전체 서류 확보 현황</span>
            <button
              type="button"
              onClick={onOpenSharedDocs}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              공통서류 {summary.sharedDocsAcquired}/{summary.sharedDocsTotal}
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-slate-500">고유 서류 기준 (중복 제거)</span>
                <span className="text-2xl font-bold font-mono-num text-slate-900">
                  {summary.uniqueDocsRate}%
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 font-mono-num">
                <span>
                  {summary.uniqueDocsAcquired} / {summary.uniqueDocsTotal}종 확보
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1E3A5F] transition-all duration-200"
                  style={{ width: `${Math.min(100, summary.uniqueDocsRate)}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 text-slate-600">
                <FileCheck2 className="w-3.5 h-3.5 text-slate-400" />
                항목별 체크 기준 (자동연동)
              </span>
              <span className="font-mono-num font-semibold text-slate-800">
                {summary.refDocsAcquired}/{summary.refDocsTotal}건 ({summary.refDocsRate}%)
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Overall Simulated Score & Bonus/Deduction */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">예상 인증 시뮬레이션</span>
            <button
              type="button"
              onClick={onOpenScoreView}
              className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
            >
              상세 분석
            </button>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono-num text-slate-900">
                {summary.averageFinalScore.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500">/ 100점 (3개 분야 평균)</span>
            </div>
            <div className="mt-2">
              <span
                className={`inline-block px-2 py-0.5 text-xs font-semibold border rounded ${gradeBadgeTone}`}
              >
                {grade.label}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-mono-num">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              가산 +{summary.totalBonus.toFixed(1)}
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                summary.totalDeduction > 0 ? 'text-red-700' : 'text-slate-500'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              감점 -{summary.totalDeduction.toFixed(1)} ({summary.activeDeductions.length}건)
            </span>
          </div>
        </div>

        {/* KPI 3: Domain A / B / C Breakdown */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">분야별 시뮬레이션 (조정만점 환산)</span>
            <span className="text-[11px] text-slate-500">클릭 시 이동</span>
          </div>

          <div className="space-y-2">
            {(['A', 'B', 'C'] as DomainId[]).map((id) => {
              const d = summary.domains[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDomainTab(id)}
                  className="w-full text-left group py-1 rounded hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-slate-800 group-hover:text-[#1E3A5F] truncate">
                      {d.domainName}
                      {d.naCount > 0 && (
                        <span className="ml-1 text-[11px] text-slate-400 font-normal">
                          (모수 {d.adjustedMaxPoints})
                        </span>
                      )}
                    </span>
                    <span className="font-mono-num font-semibold text-slate-900 whitespace-nowrap shrink-0">
                      {d.finalScore.toFixed(1)}점
                      {d.deductionPoints > 0 && (
                        <span className="ml-1 text-red-600 font-medium">
                          (-{d.deductionPoints})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        d.finalScore >= 90
                          ? 'bg-emerald-600'
                          : d.finalScore >= 80
                          ? 'bg-[#1E3A5F]'
                          : d.finalScore >= 70
                          ? 'bg-amber-600'
                          : 'bg-red-600'
                      }`}
                      style={{ width: `${Math.min(100, d.finalScore)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* KPI 4: High School Preset & 2-Year Certification Deadline */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5 bg-slate-50/60">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <CalendarClock className="w-3.5 h-3.5 text-[#1E3A5F]" />
              본인증 기한 (사용승인 후 2년)
            </span>
            <span className="text-[11px] font-medium text-[#1E3A5F]">고등학교 프리셋</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="meta-school-name" className="block text-[11px] text-slate-500 mb-0.5">
                학교명
              </label>
              <input
                id="meta-school-name"
                type="text"
                value={state.schoolMeta.schoolName}
                onChange={(e) => onUpdateSchoolMeta({ schoolName: e.target.value })}
                placeholder="예: ○○고등학교"
                className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label htmlFor="meta-approval-date" className="block text-[11px] text-slate-500 mb-0.5">
                사용승인(예정)일
              </label>
              <input
                id="meta-approval-date"
                type="date"
                value={state.schoolMeta.approvalDate}
                onChange={(e) => onUpdateSchoolMeta({ approvalDate: e.target.value })}
                className="w-full px-2 py-1 text-xs font-mono-num bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div className="text-xs">
            <div className="flex items-center justify-between gap-1 font-medium">
              <span
                className={
                  deadlineInfo.daysRemaining !== null && deadlineInfo.daysRemaining < 180
                    ? 'text-red-700 font-semibold'
                    : 'text-[#1E3A5F]'
                }
              >
                {deadlineInfo.statusText}
              </span>
              {deadlineInfo.deadlineDate && (
                <span className="font-mono-num text-[11px] text-slate-500">
                  ~{deadlineInfo.deadlineDate}
                </span>
              )}
            </div>
            <input
              type="text"
              aria-label="본인증 기한 메모"
              value={state.schoolMeta.deadlineMemo}
              onChange={(e) => onUpdateSchoolMeta({ deadlineMemo: e.target.value })}
              placeholder="본인증 일정·교육청 협의 메모..."
              className="mt-1.5 w-full px-2 py-1 text-[11px] bg-white border border-slate-200 rounded text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
