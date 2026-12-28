import { DocSource } from '../types/certification';

export const SOURCE_BADGE_STYLES: Record<
  DocSource,
  { text: string; bg: string; border: string; activeBg: string; activeText: string }
> = {
  '시공사 준공도서': {
    text: 'text-[#1E3A5F]',
    bg: 'bg-[#EEF3F8]',
    border: 'border-[#CBD8E6]',
    activeBg: 'bg-[#1E3A5F]',
    activeText: 'text-white',
  },
  '법정검사·용역': {
    text: 'text-teal-800',
    bg: 'bg-teal-50',
    border: 'border-teal-200',
    activeBg: 'bg-teal-700',
    activeText: 'text-white',
  },
  '개교 후 자체작성': {
    text: 'text-indigo-800',
    bg: 'bg-indigo-50',
    border: 'border-indigo-200',
    activeBg: 'bg-indigo-700',
    activeText: 'text-white',
  },
  '현장촬영': {
    text: 'text-amber-900',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    activeBg: 'bg-amber-700',
    activeText: 'text-white',
  },
  '지자체·외부기관': {
    text: 'text-slate-700',
    bg: 'bg-slate-100',
    border: 'border-slate-300',
    activeBg: 'bg-slate-800',
    activeText: 'text-white',
  },
};
