import React, { useState } from 'react';
import { ArrowRight, Building2, Info, KeyRound, ShieldCheck } from 'lucide-react';
import { validateSchoolCode } from '../utils/schoolStorage';

interface SchoolGateScreenProps {
  onEnterSchool: (code: string, optionalSchoolName?: string) => void;
}

export const SchoolGateScreen: React.FC<SchoolGateScreenProps> = ({
  onEnterSchool,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateSchoolCode(codeInput);
    if (!check.valid) {
      setError(check.error ?? '유효한 학교 접속 코드를 입력하세요.');
      return;
    }
    setError(null);
    onEnterSchool(check.code, nameInput.trim() || undefined);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      {/* Slim Administrative Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#1E3A5F] shrink-0" aria-hidden="true" />
            <span className="text-base font-bold tracking-tight text-[#1E3A5F] truncate">
              교육시설안전인증 연계 신설학교 시설관리 가이드
            </span>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            고등학교 본인증 대비
          </span>
        </div>
      </header>

      {/* Main Centered Gate */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-[520px]">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70">
              <p className="text-xs font-semibold text-[#1E3A5F]">학교별 독립 작업 공간 입장</p>
              <h1 className="text-xl font-bold text-slate-900 mt-1">
                학교 접속 코드를 입력하세요
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                영문·숫자·하이픈(-) 3자 이상으로 접속 코드를 입력하면 해당 학교 전용 서류 체크리스트와 점수 시뮬레이터 공간으로 입장합니다.
              </p>
            </div>

            <div className="p-6 space-y-5">
              {/* Manual School Code Entry Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="gate-school-code"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    학교 접속 코드 <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="gate-school-code"
                      type="text"
                      autoComplete="off"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value.toUpperCase());
                        if (error) setError(null);
                      }}
                      placeholder="예: SCHOOL-2027"
                      className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-num bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    영문·숫자·하이픈(-) 3자 이상 입력 시 별도 회원가입 없이 전용 공간으로 연결됩니다.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="gate-school-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    학교명{' '}
                    <span className="font-normal text-slate-400">
                      (선택 입력 · 새 코드일 때 표시용)
                    </span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="gate-school-name"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="예: ○○고등학교"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                    />
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A5F] rounded hover:bg-[#162C49] transition-colors"
                >
                  입장
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Browser Storage Notice */}
              <div className="flex items-start gap-2.5 p-3.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md leading-relaxed">
                <Info className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                <p>
                  접속 코드는 이 브라우저 내에서 학교별 데이터를 구분하는 용도입니다. 다른 PC나 담당자와 현황을 공유하려면 상단의{' '}
                  <strong className="text-slate-900">[백업 파일 내보내기/불러오기]</strong>를 사용하세요.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-3.5 text-center text-xs text-slate-500">
          2021년 9월 가이드라인 기준 (최신 고시·운영규정 및 관할 교육청·인증기관 지침 대조 필요)
        </div>
      </footer>
    </div>
  );
};
