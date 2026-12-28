import React from 'react';
import { CRITERIA, DOC_LINKED_CRITERIA, MASTER_DOC_MAP } from '../data/highSchoolData';
import { AppPersistedState, DomainId, OverallScoreSummary } from '../types/certification';
import { getCertificationDeadlineInfo, getCriterionScore, getEstimatedGrade } from '../utils/scoring';

interface PrintReportViewProps {
  schoolCode: string;
  state: AppPersistedState;
  summary: OverallScoreSummary;
}

export const PrintReportView: React.FC<PrintReportViewProps> = ({
  schoolCode,
  state,
  summary,
}) => {
  const deadlineInfo = getCertificationDeadlineInfo(state.schoolMeta.approvalDate);
  const grade = getEstimatedGrade(summary);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="hidden print-only text-slate-900 bg-white">
      {/* Report Header */}
      <div className="border-b-2 border-slate-900 pb-3 mb-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-slate-600">교육시설안전인증 연계 신설학교 시설관리 가이드 · 자체점검 보고서</p>
            <h1 className="text-xl font-bold mt-0.5">
              교육시설안전인증 필수 서류 준비 현황 및 점수 시뮬레이션
            </h1>
          </div>
          <div className="text-right text-xs font-mono-num text-slate-600">
            <div>출력일: {today}</div>
            <div>접속 코드: {schoolCode} · 고등학교 기준</div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs border border-slate-300 p-2.5 bg-slate-50">
          <div>
            <span className="text-slate-500">학교명 / 코드: </span>
            <strong>
              {state.schoolMeta.schoolName || '미입력'} ({schoolCode})
            </strong>
          </div>
          <div>
            <span className="text-slate-500">사용승인일: </span>
            <strong className="font-mono-num">{state.schoolMeta.approvalDate || '미입력'}</strong>
          </div>
          <div>
            <span className="text-slate-500">본인증 기한(2년): </span>
            <strong className="font-mono-num">
              {deadlineInfo.deadlineDate ? `${deadlineInfo.deadlineDate} (${deadlineInfo.statusText})` : '미입력'}
            </strong>
          </div>
        </div>
      </div>

      {/* Section 1: Score & Document Summary */}
      <div className="mb-5 print-break-inside-avoid">
        <h2 className="text-sm font-bold mb-2">1. 서류 확보률 및 분야별 예상 점수 요약</h2>
        <div className="grid grid-cols-3 gap-2 text-xs mb-3">
          <div className="border border-slate-300 p-2">
            <div className="text-slate-500">고유 서류 기준 확보률</div>
            <div className="text-base font-bold font-mono-num">
              {summary.uniqueDocsAcquired}/{summary.uniqueDocsTotal}종 ({summary.uniqueDocsRate}%)
            </div>
          </div>
          <div className="border border-slate-300 p-2">
            <div className="text-slate-500">항목별 체크 기준 (자동연동)</div>
            <div className="text-base font-bold font-mono-num">
              {summary.refDocsAcquired}/{summary.refDocsTotal}건 ({summary.refDocsRate}%)
            </div>
          </div>
          <div className="border border-slate-300 p-2">
            <div className="text-slate-500">3개 분야 평균 예상 점수</div>
            <div className="text-base font-bold font-mono-num">
              {summary.averageFinalScore.toFixed(1)}점 ({grade.label})
            </div>
          </div>
        </div>

        <table className="w-full text-xs border-collapse border border-slate-300 font-mono-num">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 py-1.5 px-2 text-left font-sans">분야</th>
              <th className="border border-slate-300 py-1.5 px-2 text-right font-sans">조정만점</th>
              <th className="border border-slate-300 py-1.5 px-2 text-right font-sans">원획득</th>
              <th className="border border-slate-300 py-1.5 px-2 text-right font-sans">100점환산</th>
              <th className="border border-slate-300 py-1.5 px-2 text-right font-sans">가산(+)</th>
              <th className="border border-slate-300 py-1.5 px-2 text-right font-sans">감점(-)</th>
              <th className="border border-slate-300 py-1.5 px-2 text-right font-sans">최종점수</th>
            </tr>
          </thead>
          <tbody>
            {(['A', 'B', 'C'] as DomainId[]).map((id) => {
              const d = summary.domains[id];
              return (
                <tr key={id}>
                  <td className="border border-slate-300 py-1.5 px-2 font-sans font-semibold">
                    {d.domainName}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right">{d.adjustedMaxPoints.toFixed(1)}</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right">{d.rawEarnedPoints.toFixed(1)}</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right">{d.convertedBasicScore.toFixed(1)}</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right">+{d.bonusPoints.toFixed(1)}</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right">
                    {d.deductionPoints > 0 ? `-${d.deductionPoints.toFixed(1)}` : '0.0'}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-bold">
                    {d.finalScore.toFixed(1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Section 2: Active Deductions */}
      {summary.activeDeductions.length > 0 && (
        <div className="mb-5 print-break-inside-avoid">
          <h2 className="text-sm font-bold mb-1.5 text-red-800">
            2. 감점 발생 항목 요약 (총 -{summary.totalDeduction.toFixed(1)}점)
          </h2>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-red-50">
                <th className="border border-slate-300 py-1 px-2 text-left">항목</th>
                <th className="border border-slate-300 py-1 px-2 text-left">감점 사유</th>
                <th className="border border-slate-300 py-1 px-2 text-right">수량</th>
                <th className="border border-slate-300 py-1 px-2 text-right">감점</th>
              </tr>
            </thead>
            <tbody>
              {summary.activeDeductions.map((item) => (
                <tr key={item.ruleId}>
                  <td className="border border-slate-300 py-1 px-2 font-mono-num font-semibold">
                    {item.criterionId}
                  </td>
                  <td className="border border-slate-300 py-1 px-2">{item.label}</td>
                  <td className="border border-slate-300 py-1 px-2 text-right font-mono-num">
                    {item.quantity}{item.unitLabel}
                  </td>
                  <td className="border border-slate-300 py-1 px-2 text-right font-mono-num font-bold text-red-700">
                    -{item.deductedPoints}점
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Section 3: Full Criteria & Document Checklist */}
      <div>
        <h2 className="text-sm font-bold mb-2">
          {summary.activeDeductions.length > 0 ? '3.' : '2.'} 항목별 자체평가 및 필수 제출서류 준비 현황
        </h2>
        <table className="w-full text-[10px] border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 py-1 px-1.5 text-left w-12">코드</th>
              <th className="border border-slate-300 py-1 px-1.5 text-left w-40">평가 항목</th>
              <th className="border border-slate-300 py-1 px-1.5 text-right w-14">점수</th>
              <th className="border border-slate-300 py-1 px-1.5 text-left">필수 제출서류 및 확보 현황</th>
            </tr>
          </thead>
          <tbody>
            {CRITERIA.map((c) => {
              const score = getCriterionScore(c, state);
              const cState = state.criteria[c.id];
              return (
                <tr key={c.id} className="print-break-inside-avoid">
                  <td className="border border-slate-300 py-1 px-1.5 font-mono-num font-semibold align-top">
                    {c.id}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 align-top">
                    <div className="font-semibold">{c.title}</div>
                    {cState?.memo && (
                      <div className="text-slate-600 mt-0.5">비고: {cState.memo}</div>
                    )}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 text-right font-mono-num align-top">
                    {score.isNa ? (
                      '해당없음'
                    ) : (
                      <>
                        <div>
                          {score.earned}/{c.maxPoints}
                        </div>
                        {score.deduction > 0 && (
                          <div className="text-red-700">감점 -{score.deduction}</div>
                        )}
                      </>
                    )}
                  </td>
                  <td className="border border-slate-300 py-1 px-1.5 align-top">
                    <ul className="space-y-0.5">
                      {c.docKeys.map((k) => {
                        const def = MASTER_DOC_MAP[k];
                        const dState = state.docs[k];
                        const linkedLen = DOC_LINKED_CRITERIA[k]?.length ?? 1;
                        return (
                          <li key={k} className="flex justify-between gap-2">
                            <span>
                              [{dState?.acquired ? '완료' : '미확보'}] {def?.title}{' '}
                              <span className="text-slate-500">
                                ({def?.source}
                                {linkedLen >= 2 ? ` · 공통 ${linkedLen}곳` : ''})
                              </span>
                              {dState?.fileName ? ` — ${dState.fileName}` : ''}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Note */}
      <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-500 text-center">
        2021년 9월 교육시설안전인증 자체평가서 가이드라인 기준 (최신 교육부 고시·인증 운영규정 대조 필요)
      </div>
    </div>
  );
};
