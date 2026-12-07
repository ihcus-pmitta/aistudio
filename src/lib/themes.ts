import { ThemeId } from '../types';

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  shortLabel: string;
  description: string;
  isDark: boolean;
  hasOrnaments: 'botanical' | 'sakura' | 'art-deco' | 'cyberpunk' | 'none';
  pageBackground: string;
  sheetClass: string;
  composerClass: string;
  panelClass: string;
  inputClass: string;
  primaryButtonClass: string;
  secondaryButtonClass: string;
  headingClass: string;
  composerLabelClass: string;
  bodyTextClass: string;
  mutedTextClass: string;
  dividerClass: string;
  accentTextClass: string;
  activeSegmentClass: string;
  inactiveSegmentClass: string;
  segmentTrackClass: string;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  botanical: {
    id: 'botanical',
    label: 'Botanical Notepad',
    shortLabel: 'Botanical',
    description: 'Spiral paper, sage composer, floral vines in monoline script',
    isDark: false,
    hasOrnaments: 'botanical',
    pageBackground: 'linear-gradient(160deg, #EAF0FA 0%, #E6EEF9 55%, #EFF3FC 100%)',
    sheetClass: 'bg-white border border-[#DCE5F2] shadow-[0_14px_40px_rgba(46,41,78,0.08)] rounded-[24px] font-botanical',
    composerClass: 'bg-[#DCF289] border border-[#C9E272] rounded-[20px]',
    panelClass: 'bg-white border border-[#DCE5F2] shadow-[0_10px_28px_rgba(46,41,78,0.06)] rounded-[22px] font-botanical',
    inputClass:
      'bg-white text-[#2E294E] placeholder:text-[#7D7A91] border border-[#E6ECE0] focus:border-[#435B11] focus:ring-2 focus:ring-[#435B11]/15 rounded-xl font-botanical',
    primaryButtonClass:
      'bg-[#435B11] hover:bg-[#35490C] text-white font-semibold rounded-full shadow-sm transition-colors cursor-pointer font-botanical',
    secondaryButtonClass:
      'bg-[#F4F7EE] hover:bg-[#E9EFE0] text-[#35490C] border border-[#D4DFBE] rounded-lg transition-colors cursor-pointer font-botanical',
    headingClass: 'font-botanical-display font-normal text-[#2E294E]',
    composerLabelClass: 'font-botanical text-[#31450B] font-semibold',
    bodyTextClass: 'font-botanical text-[#2E294E]',
    mutedTextClass: 'font-botanical text-[#6D6A80]',
    dividerClass: 'border-[#E6ECF5]',
    accentTextClass: 'text-[#5A4E9C]',
    segmentTrackClass: 'bg-[#EEF2F9] border border-[#DCE5F2] rounded-xl p-1 font-botanical',
    activeSegmentClass: 'bg-white text-[#2E294E] shadow-xs rounded-lg font-medium',
    inactiveSegmentClass: 'text-[#6D6A80] hover:text-[#2E294E] rounded-lg',
  },

  sakura: {
    id: 'sakura',
    label: 'Sakura & Fuji',
    shortLabel: 'Sakura',
    description: 'Japanese cherry blossoms with distant Mount Fuji on warm washi sky',
    isDark: false,
    hasOrnaments: 'sakura',
    pageBackground: 'linear-gradient(165deg, #EEF3FA 0%, #FDF6F8 55%, #FCE9EE 100%)',
    sheetClass:
      'bg-white/90 backdrop-blur-[2px] border border-[#EED3DC] shadow-[0_14px_38px_rgba(116,58,76,0.08)] rounded-[22px]',
    composerClass: 'bg-[#FFF3F6]/95 border border-[#ECC8D4] rounded-[18px]',
    panelClass:
      'bg-white/90 backdrop-blur-[2px] border border-[#EED3DC] shadow-[0_10px_28px_rgba(116,58,76,0.06)] rounded-[20px]',
    inputClass:
      'bg-white text-[#2F1E26] placeholder:text-[#967B86] border border-[#E9CED8] focus:border-[#9E3F5E] focus:ring-2 focus:ring-[#9E3F5E]/15 rounded-xl',
    primaryButtonClass:
      'bg-[#9E3F5E] hover:bg-[#86324E] text-white font-semibold rounded-full shadow-sm transition-colors cursor-pointer',
    secondaryButtonClass:
      'bg-[#FFF5F8] hover:bg-[#FDE9F0] text-[#7D314A] border border-[#ECCAD6] rounded-lg transition-colors cursor-pointer',
    headingClass: 'font-display font-bold text-[#2D1C24] tracking-tight',
    composerLabelClass: 'text-[#7D314A] font-semibold',
    bodyTextClass: 'text-[#2F1E26]',
    mutedTextClass: 'text-[#6E5661]',
    dividerClass: 'border-[#F0DCE3]',
    accentTextClass: 'text-[#9E3F5E]',
    segmentTrackClass: 'bg-[#FAF0F4] border border-[#EED3DC] rounded-xl p-1',
    activeSegmentClass: 'bg-white text-[#2F1E26] shadow-xs rounded-lg font-medium',
    inactiveSegmentClass: 'text-[#6E5661] hover:text-[#2F1E26] rounded-lg',
  },

  'art-deco': {
    id: 'art-deco',
    label: 'Art Deco',
    shortLabel: 'Art Deco',
    description: 'Obsidian stationery & champagne gold filigree',
    isDark: true,
    hasOrnaments: 'art-deco',
    pageBackground: 'linear-gradient(160deg, #090D12 0%, #0E151D 55%, #121B24 100%)',
    sheetClass:
      'bg-[#131A22] border border-[#D4AF37]/45 shadow-[0_18px_48px_rgba(0,0,0,0.55)] rounded-sm',
    composerClass:
      'bg-[#18212C] border border-[#D4AF37]/50 rounded-sm',
    panelClass:
      'bg-[#131A22] border border-[#D4AF37]/40 shadow-[0_14px_36px_rgba(0,0,0,0.45)] rounded-sm',
    inputClass:
      'bg-[#0E141B] text-[#F7F3E9] placeholder:text-[#8E99A8] border border-[#D4AF37]/35 focus:border-[#E7C873] focus:ring-2 focus:ring-[#D4AF37]/20 rounded-xs',
    primaryButtonClass:
      'bg-[#D4AF37] hover:bg-[#E3C154] text-[#0B0F14] font-semibold tracking-wide rounded-xs transition-colors cursor-pointer',
    secondaryButtonClass:
      'bg-[#1C2632] hover:bg-[#24303F] text-[#E7C873] border border-[#D4AF37]/40 rounded-xs transition-colors cursor-pointer',
    headingClass: 'font-display text-[#F7F3E9] tracking-[0.03em]',
    composerLabelClass: 'text-[#E7C873] font-semibold tracking-wide',
    bodyTextClass: 'text-[#F7F3E9]',
    mutedTextClass: 'text-[#A6B0BD]',
    dividerClass: 'border-[#D4AF37]/25',
    accentTextClass: 'text-[#E7C873]',
    segmentTrackClass: 'bg-[#0E141B] border border-[#D4AF37]/30 rounded-xs p-1',
    activeSegmentClass: 'bg-[#D4AF37] text-[#0B0F14] font-semibold rounded-xs',
    inactiveSegmentClass: 'text-[#A6B0BD] hover:text-[#F7F3E9] rounded-xs',
  },

  cyberpunk: {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    shortLabel: 'Cyberpunk',
    description: 'Night-city carbon HUD with electric cyan & cyber yellow accents',
    isDark: true,
    hasOrnaments: 'cyberpunk',
    pageBackground:
      'radial-gradient(circle at 12% 10%, rgba(0, 240, 255, 0.10), transparent 38%), radial-gradient(circle at 88% 85%, rgba(255, 42, 133, 0.11), transparent 40%), linear-gradient(160deg, #06070E 0%, #0A0E1B 55%, #0D1022 100%)',
    sheetClass:
      'bg-[#0B1020]/95 border border-[#00F0FF]/55 shadow-[0_18px_46px_rgba(0,0,0,0.65)] rounded-xs font-cyberpunk',
    composerClass:
      'bg-[#10172D] border border-[#FCEE09]/65 rounded-xs',
    panelClass:
      'bg-[#0B1020]/95 border border-[#00F0FF]/45 shadow-[0_14px_36px_rgba(0,0,0,0.55)] rounded-xs font-cyberpunk',
    inputClass:
      'bg-[#060913] text-[#ECF8FF] placeholder:text-[#7E92B5] border border-[#00F0FF]/40 focus:border-[#FCEE09] focus:ring-2 focus:ring-[#FCEE09]/25 rounded-xs font-cyberpunk',
    primaryButtonClass:
      'bg-[#FCEE09] hover:bg-[#FFF54D] text-[#070911] font-bold tracking-wide rounded-xs transition-colors cursor-pointer font-cyberpunk-display uppercase',
    secondaryButtonClass:
      'bg-[#131C36] hover:bg-[#1B2749] text-[#00F0FF] border border-[#00F0FF]/45 rounded-xs transition-colors cursor-pointer font-cyberpunk',
    headingClass: 'font-cyberpunk-display font-bold text-[#F3FBFF] uppercase',
    composerLabelClass: 'font-cyberpunk-display text-[#FCEE09] font-semibold uppercase tracking-wider',
    bodyTextClass: 'font-cyberpunk text-[#ECF8FF]',
    mutedTextClass: 'font-cyberpunk text-[#94A8CB]',
    dividerClass: 'border-[#00F0FF]/25',
    accentTextClass: 'text-[#00F0FF]',
    segmentTrackClass: 'bg-[#070A15] border border-[#00F0FF]/35 rounded-xs p-1 font-cyberpunk',
    activeSegmentClass: 'bg-[#00F0FF] text-[#060913] font-bold rounded-xs',
    inactiveSegmentClass: 'text-[#94A8CB] hover:text-[#F3FBFF] rounded-xs',
  },

  'plain-pink': {
    id: 'plain-pink',
    label: 'Plain · Whisper Pink',
    shortLabel: 'Plain Pink',
    description: 'Clean unadorned layout, ultra-light blush gradient',
    isDark: false,
    hasOrnaments: 'none',
    pageBackground: 'linear-gradient(155deg, #FFFDFE 0%, #FFF7FA 52%, #FFEEF4 100%)',
    sheetClass: 'bg-white/95 border border-[#F3DCE4] shadow-[0_6px_24px_rgba(143,74,98,0.05)] rounded-2xl',
    composerClass: 'bg-[#FFF9FB] border border-[#F2D6E0] rounded-xl',
    panelClass: 'bg-white/95 border border-[#F3DCE4] shadow-[0_6px_24px_rgba(143,74,98,0.04)] rounded-2xl',
    inputClass:
      'bg-white text-[#2D1E24] placeholder:text-[#9E848E] border border-[#EDD2DC] focus:border-[#8F4A62] focus:ring-2 focus:ring-[#8F4A62]/15 rounded-xl',
    primaryButtonClass:
      'bg-[#8F4A62] hover:bg-[#7A3C52] text-white font-semibold rounded-xl transition-colors cursor-pointer',
    secondaryButtonClass:
      'bg-[#FFF4F8] hover:bg-[#FDE9F0] text-[#7A3C52] border border-[#F0D0DC] rounded-lg transition-colors cursor-pointer',
    headingClass: 'font-sans font-semibold text-[#2D1E24] tracking-tight',
    composerLabelClass: 'text-[#6A3648] font-medium',
    bodyTextClass: 'text-[#2D1E24]',
    mutedTextClass: 'text-[#77616B]',
    dividerClass: 'border-[#F4E1E8]',
    accentTextClass: 'text-[#8F4A62]',
    segmentTrackClass: 'bg-[#FDF4F7] border border-[#F3DCE4] rounded-xl p-1',
    activeSegmentClass: 'bg-white text-[#2D1E24] shadow-xs rounded-lg font-medium',
    inactiveSegmentClass: 'text-[#77616B] hover:text-[#2D1E24] rounded-lg',
  },

  'plain-green': {
    id: 'plain-green',
    label: 'Plain · Whisper Green',
    shortLabel: 'Plain Green',
    description: 'Clean unadorned layout, ultra-light mint gradient',
    isDark: false,
    hasOrnaments: 'none',
    pageBackground: 'linear-gradient(155deg, #FCFEFC 0%, #F4FBF6 52%, #EAF7EE 100%)',
    sheetClass: 'bg-white/95 border border-[#D8EADD] shadow-[0_6px_24px_rgba(57,107,74,0.05)] rounded-2xl',
    composerClass: 'bg-[#F9FDFA] border border-[#CFE6D5] rounded-xl',
    panelClass: 'bg-white/95 border border-[#D8EADD] shadow-[0_6px_24px_rgba(57,107,74,0.04)] rounded-2xl',
    inputClass:
      'bg-white text-[#1B2B21] placeholder:text-[#7E9485] border border-[#CFE3D4] focus:border-[#396B4A] focus:ring-2 focus:ring-[#396B4A]/15 rounded-xl',
    primaryButtonClass:
      'bg-[#396B4A] hover:bg-[#2E573C] text-white font-semibold rounded-xl transition-colors cursor-pointer',
    secondaryButtonClass:
      'bg-[#F2FAF4] hover:bg-[#E5F4E9] text-[#2E573C] border border-[#CBE2D2] rounded-lg transition-colors cursor-pointer',
    headingClass: 'font-sans font-semibold text-[#1B2B21] tracking-tight',
    composerLabelClass: 'text-[#2C5239] font-medium',
    bodyTextClass: 'text-[#1B2B21]',
    mutedTextClass: 'text-[#5C7363]',
    dividerClass: 'border-[#E0EFE4]',
    accentTextClass: 'text-[#396B4A]',
    segmentTrackClass: 'bg-[#F1F9F3] border border-[#D8EADD] rounded-xl p-1',
    activeSegmentClass: 'bg-white text-[#1B2B21] shadow-xs rounded-lg font-medium',
    inactiveSegmentClass: 'text-[#5C7363] hover:text-[#1B2B21] rounded-lg',
  },

  'plain-blue': {
    id: 'plain-blue',
    label: 'Plain · Whisper Blue',
    shortLabel: 'Plain Blue',
    description: 'Clean unadorned layout, ultra-light sky gradient',
    isDark: false,
    hasOrnaments: 'none',
    pageBackground: 'linear-gradient(155deg, #FCFEFF 0%, #F3F8FF 52%, #E9F2FE 100%)',
    sheetClass: 'bg-white/95 border border-[#D8E5F5] shadow-[0_6px_24px_rgba(54,91,136,0.05)] rounded-2xl',
    composerClass: 'bg-[#F8FBFF] border border-[#CFE0F5] rounded-xl',
    panelClass: 'bg-white/95 border border-[#D8E5F5] shadow-[0_6px_24px_rgba(54,91,136,0.04)] rounded-2xl',
    inputClass:
      'bg-white text-[#192536] placeholder:text-[#7D8FA4] border border-[#CEDEEF] focus:border-[#365B88] focus:ring-2 focus:ring-[#365B88]/15 rounded-xl',
    primaryButtonClass:
      'bg-[#365B88] hover:bg-[#2B4A70] text-white font-semibold rounded-xl transition-colors cursor-pointer',
    secondaryButtonClass:
      'bg-[#F2F7FE] hover:bg-[#E4EEFC] text-[#2B4A70] border border-[#CADBF0] rounded-lg transition-colors cursor-pointer',
    headingClass: 'font-sans font-semibold text-[#192536] tracking-tight',
    composerLabelClass: 'text-[#284569] font-medium',
    bodyTextClass: 'text-[#192536]',
    mutedTextClass: 'text-[#5B6D82]',
    dividerClass: 'border-[#DFEAF7]',
    accentTextClass: 'text-[#365B88]',
    segmentTrackClass: 'bg-[#F0F6FE] border border-[#D8E5F5] rounded-xl p-1',
    activeSegmentClass: 'bg-white text-[#192536] shadow-xs rounded-lg font-medium',
    inactiveSegmentClass: 'text-[#5B6D82] hover:text-[#192536] rounded-lg',
  },

  monochrome: {
    id: 'monochrome',
    label: 'Black & White',
    shortLabel: 'B & W',
    description: 'Crisp editorial monochrome in Dainty serif, pure ink & white',
    isDark: false,
    hasOrnaments: 'none',
    pageBackground: 'linear-gradient(180deg, #F7F7F7 0%, #EFEFEF 100%)',
    sheetClass:
      'bg-white border border-[#141414] shadow-[0_10px_30px_rgba(0,0,0,0.06)] rounded-lg font-dainty',
    composerClass:
      'bg-[#FAFAFA] border border-[#141414]/85 rounded-md',
    panelClass:
      'bg-white border border-[#141414]/20 shadow-[0_6px_22px_rgba(0,0,0,0.04)] rounded-lg font-dainty',
    inputClass:
      'bg-white text-[#0A0A0A] placeholder:text-[#71717A] border border-[#D4D4D8] focus:border-[#0A0A0A] focus:ring-2 focus:ring-[#0A0A0A]/15 rounded-md font-dainty',
    primaryButtonClass:
      'bg-[#0A0A0A] hover:bg-[#27272A] text-white font-semibold rounded-md transition-colors cursor-pointer font-dainty',
    secondaryButtonClass:
      'bg-white hover:bg-[#F4F4F5] text-[#0A0A0A] border border-[#D4D4D8] hover:border-[#0A0A0A]/50 rounded-md transition-colors cursor-pointer font-dainty',
    headingClass: 'font-dainty font-semibold text-[#0A0A0A] tracking-tight',
    composerLabelClass: 'font-dainty text-[#0A0A0A] font-semibold',
    bodyTextClass: 'font-dainty text-[#0A0A0A]',
    mutedTextClass: 'font-dainty text-[#52525B]',
    dividerClass: 'border-[#E4E4E7]',
    accentTextClass: 'text-[#0A0A0A]',
    segmentTrackClass: 'bg-[#F4F4F5] border border-[#D4D4D8] rounded-md p-1 font-dainty',
    activeSegmentClass: 'bg-[#0A0A0A] text-white rounded-sm font-medium',
    inactiveSegmentClass: 'text-[#52525B] hover:text-[#0A0A0A] rounded-sm',
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEMES.botanical,
  THEMES.sakura,
  THEMES['art-deco'],
  THEMES.cyberpunk,
  THEMES.monochrome,
  THEMES['plain-pink'],
  THEMES['plain-green'],
  THEMES['plain-blue'],
];
