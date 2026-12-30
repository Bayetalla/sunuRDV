import React, { useState, useRef, useEffect } from 'react';
import { Tenant, SpaceType, ThemeMode, MotionMode } from '../types';
import { 
  Building2, 
  Code2, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  BookOpen, 
  Sparkles, 
  MapPin, 
  ChevronDown, 
  Search, 
  X, 
  Sun, 
  Moon, 
  Menu, 
  ShieldCheck, 
  Stethoscope, 
  PhoneCall, 
  User, 
  Layers,
  FolderTree,
  Minimize2,
  Zap
} from 'lucide-react';
import { SafeAvatar } from './ui/SafeAvatar';

interface HeaderProps {
  currentTab: 'demo' | 'dev-guide' | 'roadmap' | 'laravel-files';
  setCurrentTab: (tab: 'demo' | 'dev-guide' | 'roadmap' | 'laravel-files') => void;
  activeTenant: Tenant;
  onSelectTenant: (tenant: Tenant) => void;
  allTenants: Tenant[];
  currentSpace: SpaceType;
  setCurrentSpace: (space: SpaceType) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  motionMode?: MotionMode;
  setMotionMode?: (mode: MotionMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  activeTenant,
  onSelectTenant,
  allTenants,
  currentSpace,
  setCurrentSpace,
  themeMode,
  setThemeMode,
  motionMode = 'fluid',
  setMotionMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const isDark = themeMode === 'dark';

  // Filter tenants based on search query
  const filteredTenants = allTenants.filter((tenant) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      tenant.name.toLowerCase().includes(query) ||
      tenant.city.toLowerCase().includes(query) ||
      tenant.tagline.toLowerCase().includes(query) ||
      tenant.slug.toLowerCase().includes(query)
    );
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectTenant = (tenant: Tenant) => {
    onSelectTenant(tenant);
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const spacesList: { id: SpaceType; label: string; icon: React.ReactNode; badge: string }[] = [
    { id: 'patient', label: 'Espace Patient (Public)', icon: <User className="w-3.5 h-3.5" />, badge: 'Public' },
    { id: 'reception', label: 'Espace Réception & Guichet', icon: <PhoneCall className="w-3.5 h-3.5" />, badge: 'Accueil' },
    { id: 'doctor', label: 'Espace Médecin', icon: <Stethoscope className="w-3.5 h-3.5" />, badge: 'Consultation' },
    { id: 'clinic_admin', label: 'Espace Admin Cabinet', icon: <ShieldCheck className="w-3.5 h-3.5" />, badge: 'Direction' },
    { id: 'saas_superadmin', label: 'Espace SuperAdmin SaaS', icon: <Layers className="w-3.5 h-3.5" />, badge: 'Plateforme' },
  ];

  return (
    <header className={`sticky top-0 z-50 backdrop-blur-md border-b transition-colors duration-200 ${
      isDark 
        ? 'bg-[#121820]/95 border-[#222b35] text-slate-100' 
        : 'bg-white/95 border-slate-200 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
    }`}>
      {/* Top Micro-Bar: Senegal Context, GMT, DarkMode Toggle */}
      <div className={`py-1.5 text-[clamp(0.6875rem,0.65rem+0.12vw,0.78rem)] border-b ${
        isDark 
          ? 'bg-[#0c1116] border-[#222b35] text-slate-400' 
          : 'bg-slate-50 border-slate-200 text-slate-600'
      }`}>
        <div className="fluid-container flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex rounded-full h-2 w-2 bg-teal-600" />
          <span className={`font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>SunuRDV • Sénégal SaaS</span>
          <span className="opacity-40 hidden sm:inline">|</span>
          <span className="hidden sm:flex items-center gap-1 font-mono text-[11px]">
            <Clock className="w-3 h-3" /> Africa/Dakar (GMT+0)
          </span>
          <span className="opacity-40 hidden sm:inline">|</span>
          <span className="font-medium text-[11px] hidden sm:inline">FCFA (XOF)</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick theme mode toggle */}
          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition ${
              isDark 
                ? 'bg-[#1a222c] text-slate-200 border-[#2b3744] hover:bg-[#222c38]' 
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
            title="Basculer entre Mode Sombre et Mode Clair"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-slate-300" />
                <span className="hidden xs:inline">Mode Clair</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                <span className="hidden xs:inline">Mode Sombre</span>
              </>
            )}
          </button>

          {/* Quick Modern Animation Mode toggle */}
          {setMotionMode && (
            <button
              type="button"
              onClick={() => {
                const nextMode = motionMode === 'fluid' ? 'reduced' : 'fluid';
                setMotionMode(nextMode);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition ${
                motionMode === 'fluid'
                  ? isDark 
                    ? 'bg-teal-500/12 text-teal-300 border-teal-500/30 hover:bg-teal-500/20' 
                    : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                  : isDark
                    ? 'bg-[#1a222c] text-slate-400 border-[#2b3744] hover:bg-[#222c38]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title={
                motionMode === 'fluid'
                  ? 'Mode Animations Fluides actif (cliquer pour activer le Mode Éco / Réduit)'
                  : 'Mode Éco / Réduit actif (cliquer pour activer les Animations Fluides)'
              }
            >
              {motionMode === 'fluid' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">Animations Fluides</span>
                  <span className="xs:hidden">Fluide</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">Mode Éco (Réduit)</span>
                  <span className="xs:hidden">Éco</span>
                </>
              )}
            </button>
          )}

          <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] ${
            isDark ? 'bg-[#1a222c] border-[#2b3744] text-slate-300' : 'bg-white border-slate-200 text-slate-600'
          }`}>
            <span className="font-semibold uppercase tracking-wider text-[10px]">Étape</span>
            <span className="font-medium">1 / 17</span>
          </div>
        </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="fluid-container py-[clamp(0.5rem,0.4rem+0.35vw,0.75rem)] flex items-center justify-between gap-[clamp(0.5rem,0.4rem+0.4vw,0.9rem)]">
        {/* Brand & Mobile Hamburger */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`p-2 rounded-lg lg:hidden transition shrink-0 ${
              isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
            }`}
            aria-label="Menu Mobile"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-teal-700 flex items-center justify-center text-white font-bold text-base sm:text-lg tracking-tight shrink-0 shadow-xs">
            SR
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`text-[clamp(1rem,0.9rem+0.45vw,1.35rem)] font-bold tracking-tight ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                SunuRDV
              </span>
              <span className={`text-[clamp(0.58rem,0.55rem+0.1vw,0.65rem)] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${isDark ? 'bg-teal-500/12 text-teal-300 border-teal-500/25' : 'bg-teal-50 text-teal-800 border-teal-200'}`}>
                Sénégal
              </span>
            </div>
            <p className={`text-[clamp(0.65rem,0.62rem+0.12vw,0.8rem)] truncate max-w-[clamp(7.5rem,28vw,18rem)] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Cliniques, cabinets & SaaS multi-tenant
            </p>
          </div>
        </div>

        {/* Desktop View Navigation */}
        <nav className={`hidden lg:flex items-center p-1 rounded-lg border ${
          isDark ? 'bg-[#0f1419] border-[#26303b]' : 'bg-slate-100/90 border-slate-200'
        }`}>
          <button
            type="button"
            onClick={() => setCurrentTab('demo')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-all ${
              currentTab === 'demo'
                ? isDark ? 'bg-teal-600 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 font-semibold'
                : isDark ? 'text-slate-400 hover:text-slate-100 hover:bg-white/5' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Démo Live</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('laravel-files')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-all ${
              currentTab === 'laravel-files'
                ? isDark ? 'bg-teal-600 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 font-semibold'
                : isDark ? 'text-slate-400 hover:text-slate-100 hover:bg-white/5' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>Fichiers Laravel 12</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('dev-guide')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-all ${
              currentTab === 'dev-guide'
                ? isDark ? 'bg-teal-600 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 font-semibold'
                : isDark ? 'text-slate-400 hover:text-slate-100 hover:bg-white/5' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Guide Étape 1</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('roadmap')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-all ${
              currentTab === 'roadmap'
                ? isDark ? 'bg-teal-600 text-white shadow-xs' : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 font-semibold'
                : isDark ? 'text-slate-400 hover:text-slate-100 hover:bg-white/5' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Roadmap (17)</span>
          </button>
        </nav>

        {/* Global Search & Clinic Switcher */}
        <div className="flex items-center gap-2">
          <div ref={searchContainerRef} className="relative">
            <div className="flex items-center gap-1.5">
              <div className="relative flex items-center">
                <Search className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                <input
                  type="text"
                  placeholder="Rechercher clinique..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  onFocus={() => setIsSearchOpen(true)}
                  className={`rounded-lg pl-8 pr-7 py-1.5 text-xs focus:outline-none w-[clamp(6.75rem,24vw,14rem)] transition border shadow-inner ${
                    isDark 
                      ? 'bg-slate-800/90 border-slate-700 text-white placeholder-slate-400 focus:border-teal-600/40' 
                      : 'bg-slate-100 border-slate-300 text-slate-900 placeholder-slate-500 focus:border-teal-600/40'
                  }`}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label="Effacer la recherche"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchOpen(false);
                    }}
                    className={`absolute right-2 ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={isSearchOpen ? 'Fermer la liste des établissements' : 'Ouvrir la liste des établissements'}
                    aria-expanded={isSearchOpen}
                    onClick={() => setIsSearchOpen(!isSearchOpen)}
                    className={`absolute right-2 ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    <ChevronDown className={`w-3 h-3 transition-transform ${isSearchOpen ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>

              {/* Active Clinic quick switcher button */}
              <button
                type="button"
                aria-expanded={isSearchOpen}
                aria-label={`Établissement actif : ${activeTenant.name}. Cliquer pour changer.`}
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className={`hidden md:flex items-center gap-2 border rounded-lg px-2.5 py-1 text-xs cursor-pointer select-none transition ${
                  isDark ? 'bg-slate-800 border-slate-700 hover:border-slate-600 text-white' : 'bg-slate-100 border-slate-300 hover:border-slate-400 text-slate-900'
                }`}
                title={`${activeTenant.name} (${activeTenant.city})`}
              >
                <SafeAvatar
                  src={activeTenant.logo}
                  alt={activeTenant.name}
                  className="w-5 h-5 rounded object-cover shrink-0"
                  fallbackClassName="bg-teal-500/10 text-teal-600 text-[9px] font-bold"
                />
                <span className="max-w-[120px] truncate font-medium">
                  {activeTenant.name}
                </span>
              </button>
            </div>

            {/* Filtered Dropdown Popover */}
            {isSearchOpen && (
              <div className={`absolute right-0 mt-1.5 w-[min(21rem,calc(100vw-1.5rem))] rounded-xl shadow-2xl z-50 overflow-hidden divide-y border animate-in fade-in duration-150 ${
                isDark ? 'bg-slate-900 border-slate-700 divide-slate-800 text-white' : 'bg-white border-slate-300 divide-slate-200 text-slate-900'
              }`}>
                <div className={`p-2 flex items-center justify-between text-[11px] ${isDark ? 'bg-slate-950/80 text-slate-400' : 'bg-slate-50 text-slate-600'}`}>
                  <span>
                    {filteredTenants.length} établissement{filteredTenants.length > 1 ? 's' : ''} trouvé{filteredTenants.length > 1 ? 's' : ''}
                  </span>
                  {searchQuery && (
                    <span className="text-teal-600 font-medium">Filtre: "{searchQuery}"</span>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
                  {filteredTenants.length > 0 ? (
                    filteredTenants.map((t) => {
                      const isSelected = t.id === activeTenant.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => handleSelectTenant(t)}
                          className={`w-full text-left p-2.5 rounded-lg text-xs transition flex items-start gap-2.5 ${
                            isSelected
                              ? 'bg-teal-500/10 border border-teal-600/40'
                              : isDark ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'
                          }`}
                        >
                          <SafeAvatar
                            src={t.logo}
                            alt={t.name}
                            className={`w-8 h-8 rounded-lg object-cover border shrink-0 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
                            fallbackClassName="bg-teal-500/10 text-teal-600 text-[10px] font-bold"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold truncate">{t.name}</span>
                              {isSelected && (
                                <span className="text-[10px] bg-teal-500/10 text-teal-600 px-1.5 py-0.2 rounded font-semibold shrink-0">
                                  Actif
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] truncate mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t.tagline}</p>
                            <div className="flex items-center gap-2 mt-1 text-[10px]">
                              <span className="flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5 text-teal-600" /> {t.city}
                              </span>
                              <span>•</span>
                              <span className="font-mono text-teal-600">/e/{t.slug}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="py-6 px-4 text-center text-xs text-slate-400 space-y-1">
                      <p>Aucun établissement trouvé.</p>
                      <button
                        onClick={() => setSearchQuery('')}
                        className="text-teal-600 hover:underline text-[11px] font-semibold"
                      >
                        Effacer la recherche
                      </button>
                    </div>
                  )}
                </div>

                <div className={`p-2 text-[10px] flex items-center justify-between ${isDark ? 'bg-slate-950/90 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                  <span>Routing: <code className="text-teal-600">/e/{activeTenant.slug}</code></span>
                  <span>Sénégal (Dakar GMT+0)</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sub-Bar: Distinct Role/Space Switcher (Patient, Reception, Doctor, Clinic Admin, Superadmin) */}
      <div className={`border-t py-2 overflow-x-auto no-scrollbar ${isDark ? 'bg-[#0f1419] border-[#222b35]' : 'bg-slate-50/80 border-slate-200'}`}>
        <div className="fluid-container flex flex-wrap md:flex-nowrap items-center justify-between gap-3 text-[clamp(0.75rem,0.7rem+0.15vw,0.875rem)] w-full">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <span className={`text-[11px] font-semibold uppercase tracking-wider shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
              Espace actif :
            </span>
            <div className={`flex items-center p-1 rounded-lg border flex-wrap sm:flex-nowrap gap-1 ${isDark ? 'bg-[#161c23] border-[#26303b]' : 'bg-white border-slate-200'}`}>
              {spacesList.map((space) => {
                const isActive = currentSpace === space.id;
                return (
                  <button
                    key={space.id}
                    type="button"
                    onClick={() => {
                      setCurrentSpace(space.id);
                      if (currentTab !== 'demo') setCurrentTab('demo');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition shrink-0 ${
                      isActive 
                        ? isDark ? 'bg-teal-600 text-white font-semibold' : 'bg-teal-700 text-white font-semibold'
                        : isDark ? 'text-slate-400 hover:text-slate-100 hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {space.icon}
                    <span>{space.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] lg:text-xs shrink-0">
            <span className={isDark ? 'text-slate-500' : 'text-slate-500'}>Route :</span>
            <code className={`px-2 py-0.5 rounded font-mono font-medium border text-xs ${isDark ? 'bg-[#161c23] text-teal-300 border-[#26303b]' : 'bg-white text-teal-800 border-slate-200'}`}>
              {currentSpace === 'patient' && `/e/${activeTenant.slug}`}
              {currentSpace === 'reception' && `/e/${activeTenant.slug}/reception`}
              {currentSpace === 'doctor' && `/e/${activeTenant.slug}/praticien`}
              {currentSpace === 'clinic_admin' && `/e/${activeTenant.slug}/admin`}
              {currentSpace === 'saas_superadmin' && `/superadmin`}
            </code>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu (Mobile-first) */}
      {isMobileMenuOpen && (
        <div className={`lg:hidden border-t p-4 space-y-4 animate-in slide-in-from-top-2 duration-200 ${
          isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
              Changer d'espace :
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {spacesList.map((space) => (
                <button
                  key={space.id}
                  type="button"
                  onClick={() => {
                    setCurrentSpace(space.id);
                    setCurrentTab('demo');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition ${
                    currentSpace === space.id
                      ? 'bg-teal-700 text-white border-teal-700 font-semibold'
                      : isDark ? 'bg-[#161c23] border-[#26303b] text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {space.icon}
                    {space.label}
                  </span>
                  <span className="text-[10px] opacity-80 uppercase">{space.badge}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-[#26303b] flex flex-col gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Navigation Générale :
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setCurrentTab('demo'); setIsMobileMenuOpen(false); }}
                className={`py-2 rounded-lg text-xs font-semibold ${currentTab === 'demo' ? 'bg-teal-700 text-white' : isDark ? 'bg-[#161c23] text-slate-300 border border-[#26303b]' : 'bg-slate-100 text-slate-700'}`}
              >
                Démo Espaces
              </button>
              <button
                type="button"
                onClick={() => { setCurrentTab('laravel-files'); setIsMobileMenuOpen(false); }}
                className={`py-2 rounded-lg text-xs font-semibold ${currentTab === 'laravel-files' ? 'bg-teal-700 text-white' : isDark ? 'bg-[#161c23] text-slate-300 border border-[#26303b]' : 'bg-slate-100 text-slate-700'}`}
              >
                Laravel 12
              </button>
              <button
                type="button"
                onClick={() => { setCurrentTab('dev-guide'); setIsMobileMenuOpen(false); }}
                className={`py-2 rounded-lg text-xs font-semibold ${currentTab === 'dev-guide' ? 'bg-teal-700 text-white' : isDark ? 'bg-[#161c23] text-slate-300 border border-[#26303b]' : 'bg-slate-100 text-slate-700'}`}
              >
                Guide Étape 1
              </button>
              <button
                type="button"
                onClick={() => { setCurrentTab('roadmap'); setIsMobileMenuOpen(false); }}
                className={`py-2 rounded-lg text-xs font-semibold ${currentTab === 'roadmap' ? 'bg-teal-700 text-white' : isDark ? 'bg-[#161c23] text-slate-300 border border-[#26303b]' : 'bg-slate-100 text-slate-700'}`}
              >
                Roadmap
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
