import React from 'react';
import { AlertTriangle, ArrowUpRight, Award, Calculator, CheckCircle2, RotateCcw } from 'lucide-react';
import { CRITERIA } from '../data/highSchoolData';
import { AppPersistedState, DomainId, OverallScoreSummary } from '../types/certification';
import { getEstimatedGrade } from '../utils/scoring';

interface ScoreSimulatorViewProps {
  state: AppPersistedState;
  summary: OverallScoreSummary;
  onToggleDeduction: (criterionId: string, ruleId: string, active: boolean) => void;
  onToggleBonus: (criterionId: string, ruleId: string, active: boolean) => void;
  onClearAllDeductions: () => void;
  onSimulateFullCompliance: () => void;
  onJumpToCriterion: (criterionId: string) => void;
}

export const ScoreSimulatorView: React.FC<ScoreSimulatorViewProps> = ({
  state,
  summary,
  onToggleDeduction,
  onToggleBonus,
  onClearAllDeductions,
  onSimulateFullCompliance,
  onJumpToCriterion,
}) => {
  const grade = getEstimatedGrade(summary);
  const allBonusRules = CRITERIA.flatMap((c) =>
    c.bonusRules.map((rule) => ({ criterion: c, rule }))
  );

  return (
    <div className="space-y-5">
      {/* Top Scenario Controls & Formula Banner */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A5F]">
              <Calculator className="w-4 h-4" />
              교육시설안전인증 점수 시뮬레이션 및 가·감점 정산표
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              3개 분야 평균 예상 점수{' '}
              <span className="font-mono-num text-[#1E3A5F]">
                {summary.averageFinalScore.toFixed(1)}점
              </span>{' '}
              <span className="text-sm font-medium text-slate-600">({grade.label})</span>
            </h2>
            <p className="text-xs text-slate-600">
              산출식: 분야별 최종점수 = (원 획득점수 ÷ 조정 만점 × 100) + 가산점 − 감점 · &apos;해당없음&apos; 항목은 모수에서 자동 제외됩니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearAllDeductions}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              감점 전체 해소 시뮬레이션
            </button>
            <button
              type="button"
              onClick={onSimulateFullCompliance}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1E3A5F] rounded hover:bg-[#162C49] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              활성 항목 100% 이행 가정
            </button>
          </div>
        </div>

        {/* Domain Comparison Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">평가 분야</th>
                <th className="py-2.5 px-3 text-right">기본 만점</th>
                <th className="py-2.5 px-3 text-right">모수 제외(해당없음)</th>
                <th className="py-2.5 px-3 text-right">조정 만점</th>
                <th className="py-2.5 px-3 text-right">원 획득점수</th>
                <th className="py-2.5 px-3 text-right">100점 환산 기본</th>
                <th className="py-2.5 px-3 text-right text-emerald-700">가산점(+)</th>
                <th className="py-2.5 px-3 text-right text-red-700">감점(-)</th>
                <th className="py-2.5 px-3 text-right text-slate-900">최종 점수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono-num">
              {(['A', 'B', 'C'] as DomainId[]).map((id) => {
                const d = summary.domains[id];
                return (
                  <tr key={id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                      {d.domainName}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600">{d.baseMaxPoints.toFixed(1)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-500">
                      {d.excludedPoints > 0 ? `-${d.excludedPoints.toFixed(1)} (${d.naCount}항목)` : '0.0'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 font-medium">
                      {d.adjustedMaxPoints.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-800">
                      {d.rawEarnedPoints.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#1E3A5F]">
                      {d.convertedBasicScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-medium">
                      +{d.bonusPoints.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-red-700 font-semibold">
                      {d.deductionPoints > 0 ? `-${d.deductionPoints.toFixed(1)}` : '0.0'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {d.finalScore.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-300 font-mono-num font-bold text-slate-900">
                <td className="py-2.5 px-3 font-sans">종합 합계 / 평균</td>
                <td className="py-2.5 px-3 text-right">300.0</td>
                <td className="py-2.5 px-3 text-right text-slate-500">
                  -{(300 - summary.totalAdjustedMax).toFixed(1)}
                </td>
                <td className="py-2.5 px-3 text-right">{summary.totalAdjustedMax.toFixed(1)}</td>
                <td className="py-2.5 px-3 text-right">{summary.totalRawEarned.toFixed(1)}</td>
                <td className="py-2.5 px-3 text-right text-[#1E3A5F]">
                  평균 {summary.averageConvertedBasic.toFixed(1)}
                </td>
                <td className="py-2.5 px-3 text-right text-emerald-700">
                  +{summary.totalBonus.toFixed(1)}
                </td>
                <td className="py-2.5 px-3 text-right text-red-700">
                  {summary.totalDeduction > 0 ? `-${summary.totalDeduction.toFixed(1)}` : '0.0'}
                </td>
                <td className="py-2.5 px-3 text-right text-[#1E3A5F]">
                  평균 {summary.averageFinalScore.toFixed(1)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Two-Column Breakdown: Active Deductions Log + Available Bonuses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Active Deductions Summary */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-red-50/70 border-b border-red-200/80">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700" />
              <h3 className="text-sm font-bold text-red-950">
                감점 발생 상세 요약 ({summary.activeDeductions.length}건)
              </h3>
            </div>
            <span className="font-mono-num text-sm font-bold text-red-700">
              총 -{summary.totalDeduction.toFixed(1)}점
            </span>
          </div>

          {summary.activeDeductions.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                현재 시뮬레이션에 반영된 감점 항목이 없습니다.
              </p>
              <p className="text-xs text-slate-500">
                상단 &apos;감점 우선 확인&apos; 패널이나 항목별 체크리스트에서 감점 요인을 토글해 점수 영향을 바로 확인할 수 있습니다.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {summary.activeDeductions.map((item) => (
                <div
                  key={item.ruleId}
                  className="p-3.5 flex items-start justify-between gap-3 hover:bg-red-50/30"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-mono-num font-bold text-red-800">
                        {item.criterionId}
                      </span>
                      {item.isPriority && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                          감점 우선 확인
                        </span>
                      )}
                      <span className="text-slate-500 truncate">{item.criterionTitle}</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                    <p className="text-[11px] font-mono-num text-slate-500">
                      발생 {item.quantity}
                      {item.unitLabel} × -{item.unitPoints}점 → 적용 -{item.deductedPoints}점
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="font-mono-num text-sm font-bold text-red-700">
                      -{item.deductedPoints}점
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onJumpToCriterion(item.criterionId)}
                        className="inline-flex items-center gap-0.5 text-xs text-[#1E3A5F] hover:underline"
                      >
                        이동 <ArrowUpRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleDeduction(item.criterionId, item.ruleId, false)}
                        className="px-2 py-0.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                      >
                        해제
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bonus Points Controller */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-emerald-50/70 border-b border-emerald-200/80">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-emerald-950">
                가산점 항목 시뮬레이션 ({summary.activeBonuses.length}/{allBonusRules.length}건 적용)
              </h3>
            </div>
            <span className="font-mono-num text-sm font-bold text-emerald-700">
              총 +{summary.totalBonus.toFixed(1)}점
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            {allBonusRules.map(({ criterion, rule }) => {
              const active = Boolean(state.criteria[criterion.id]?.bonuses?.[rule.id]);
              return (
                <div
                  key={rule.id}
                  className={`p-3.5 flex items-start justify-between gap-3 ${
                    active ? 'bg-emerald-50/40' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-mono-num font-bold text-[#1E3A5F]">
                        {criterion.id}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-600 truncate">{criterion.categoryName}</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{rule.label}</p>
                    <p className="text-[11px] text-slate-600">{rule.detail}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBonus(criterion.id, rule.id, !active)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded border whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {active ? `적용됨 (+${rule.points}점)` : `+${rule.points}점 적용`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Category Subtotals Grid */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">중분류별 세부 배점 및 획득 현황</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {(['A', 'B', 'C'] as DomainId[]).map((id) => {
            const d = summary.domains[id];
            return (
              <div key={id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#1E3A5F] pb-1.5 border-b border-slate-100">
                  <span>{d.domainName}</span>
                  <span className="font-mono-num">{d.finalScore.toFixed(1)}점</span>
                </div>
                <div className="space-y-2">
                  {d.categoryBreakdown.map((cat) => (
                    <div
                      key={cat.categoryId}
                      className="flex items-center justify-between text-xs gap-2"
                    >
                      <span className="text-slate-700 truncate">{cat.categoryName}</span>
                      <div className="font-mono-num text-right whitespace-nowrap shrink-0">
                        <span className="font-semibold text-slate-900">
                          {cat.rawEarned.toFixed(1)}
                        </span>
                        <span className="text-slate-400">/{cat.adjustedMax}</span>
                        {cat.deduction > 0 && (
                          <span className="ml-1 text-red-700 font-semibold">
                            (-{cat.deduction})
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
