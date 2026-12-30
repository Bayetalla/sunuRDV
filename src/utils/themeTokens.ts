/**
 * Unified Design System & Color Tokens for SunuRDV
 * Ensures 100% fluid compatibility between Dark Mode & Light Mode
 */

export interface ThemePalette {
  isDark: boolean;
  // Backgrounds
  pageBg: string;
  cardBg: string;
  cardElevated: string;
  subBg: string;
  codeBg: string;
  
  // Borders
  borderCol: string;
  borderSubtle: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  // Form Controls
  inputBg: string;

  // Badges & Accents (Accessible in both Light & Dark modes)
  badgeNeutral: string;
  badgeSuccess: string;
  badgeWarning: string;
  badgeInfo: string;
  badgePurple: string;
  badgeRose: string;

  // Tables & Lists
  tableRowHover: string;
  tableDivider: string;

  // Accents
  accentGreen: string;
  accentAmber: string;
  accentSky: string;
}

export const getThemeTokens = (isDark: boolean): ThemePalette => {
  if (isDark) {
    return {
      isDark: true,
      pageBg: 'bg-[#0f1419] text-slate-100',
      cardBg: 'bg-[#161c23] border-[#26303b] text-slate-100 shadow-sm',
      cardElevated: 'bg-[#1b232c] border-[#2e3a47] text-slate-100 shadow-lg shadow-black/25',
      subBg: 'bg-[#11161c] border-[#232d37] text-slate-300',
      codeBg: 'bg-[#0d1117] border-[#26303b] text-slate-200',
      borderCol: 'border-[#26303b]',
      borderSubtle: 'border-[#1f2832]',
      textPrimary: 'text-slate-50',
      textSecondary: 'text-slate-400',
      textMuted: 'text-slate-500',
      inputBg: 'bg-[#0f1419] border-[#2c3744] text-slate-100 placeholder-slate-500 focus:border-teal-500',

      badgeNeutral: 'bg-slate-800/80 text-slate-300 border-slate-700/80',
      badgeSuccess: 'bg-teal-500/12 text-teal-300 border-teal-500/25',
      badgeWarning: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
      badgeInfo: 'bg-slate-700/50 text-slate-200 border-slate-600/60',
      badgePurple: 'bg-slate-700/50 text-slate-200 border-slate-600/60',
      badgeRose: 'bg-rose-500/12 text-rose-300 border-rose-500/25',

      tableRowHover: 'hover:bg-white/[0.03]',
      tableDivider: 'border-[#1f2832]',

      accentGreen: 'text-teal-400',
      accentAmber: 'text-amber-300',
      accentSky: 'text-teal-300',
    };
  }

  return {
    isDark: false,
    pageBg: 'bg-[#f8fafc] text-slate-900',
    cardBg: 'bg-white border-slate-200 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
    cardElevated: 'bg-white border-slate-200 text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.08)]',
    subBg: 'bg-slate-50 border-slate-200/90 text-slate-700',
    codeBg: 'bg-[#0f172a] border-slate-800 text-slate-100',
    borderCol: 'border-slate-200',
    borderSubtle: 'border-slate-200/75',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
    textMuted: 'text-slate-500',
    inputBg: 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-teal-600',

    badgeNeutral: 'bg-slate-100 text-slate-700 border-slate-200',
    badgeSuccess: 'bg-teal-50 text-teal-800 border-teal-200',
    badgeWarning: 'bg-amber-50 text-amber-800 border-amber-200',
    badgeInfo: 'bg-slate-100 text-slate-700 border-slate-200',
    badgePurple: 'bg-slate-100 text-slate-700 border-slate-200',
    badgeRose: 'bg-rose-50 text-rose-700 border-rose-200',

    tableRowHover: 'hover:bg-slate-50',
    tableDivider: 'border-slate-200/80',

    accentGreen: 'text-teal-700',
    accentAmber: 'text-amber-700',
    accentSky: 'text-teal-700',
  };
};
