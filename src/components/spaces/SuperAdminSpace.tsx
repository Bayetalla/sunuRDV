import React, { useState, useEffect } from 'react';
import { Tenant, SpaceType, TenantType } from '../../types';
import {
  Server,
  RefreshCw,
  Plus,
  X,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { useToast } from '../ui/Toast';
import { getThemeTokens } from '../../utils/themeTokens';
import { SafeAvatar } from '../ui/SafeAvatar';
import { formatSenegalPhone, isValidSenegalPhone, slugify } from '../../utils/bookingUtils';

const DEFAULT_CLINIC_PHOTOS = [
  'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=200&q=80',
];

const PLAN_PRICES_XOF: Record<'starter' | 'pro' | 'hospital', number> = {
  starter: 25000,
  pro: 50000,
  hospital: 120000,
};

const PLAN_LABELS: Record<'starter' | 'pro' | 'hospital', string> = {
  starter: 'Starter',
  pro: 'Clinique Pro',
  hospital: 'Hôpital',
};

interface SuperAdminSpaceProps {
  tenants: Tenant[];
  isDark: boolean;
  onOnboardTenant?: (newTenant: Tenant) => void;
  onSelectTenant?: (tenant: Tenant) => void;
  onSwitchToSpace?: (space: SpaceType) => void;
}

export const SuperAdminSpace: React.FC<SuperAdminSpaceProps> = ({
  tenants,
  isDark,
  onOnboardTenant,
  onSelectTenant,
  onSwitchToSpace,
}) => {
  const { showToast } = useToast();
  const theme = getThemeTokens(isDark);
  const [activeTab, setActiveTab] = useState<'tenants' | 'subscriptions' | 'infrastructure'>('tenants');

  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [newClinicName, setNewClinicName] = useState('');
  const [newClinicCity, setNewClinicCity] = useState('Dakar');
  const [newClinicPhone, setNewClinicPhone] = useState('33 824 00 12');
  const [newClinicAddress, setNewClinicAddress] = useState('Almadies, Dakar');
  const [newClinicType, setNewClinicType] = useState<TenantType>('medical');
  const [newClinicLogo, setNewClinicLogo] = useState(DEFAULT_CLINIC_PHOTOS[0]);
  const [newClinicPlan, setNewClinicPlan] = useState<'starter' | 'pro' | 'hospital'>('pro');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOnboardModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOnboardModalOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOnboardModalOpen]);

  const totalMRR = tenants.reduce(
    (sum, t) => sum + PLAN_PRICES_XOF[t.plan || 'pro'],
    0
  );

  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = newClinicName.trim();
    if (!trimmedName) {
      setFormError("Le nom de l'établissement est requis.");
      return;
    }
    if (!isValidSenegalPhone(newClinicPhone, true)) {
      setFormError('Numéro sénégalais invalide (ex: 33 824 00 12 ou 77 500 88 99).');
      return;
    }

    const baseSlug = slugify(trimmedName, `clinique-${Date.now()}`);
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (tenants.some((t) => t.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const newTenant: Tenant = {
      id: `t-${Date.now()}`,
      slug: uniqueSlug,
      name: trimmedName,
      type: newClinicType,
      tagline: 'Centre Médical & Spécialités • SunuRDV',
      address: newClinicAddress.trim() || newClinicCity,
      city: newClinicCity,
      phone: formatSenegalPhone(newClinicPhone),
      email: `contact@${uniqueSlug}.sn`,
      logo: newClinicLogo,
      accentColor: '#10b981',
      currency: 'FCFA',
      timezone: 'Africa/Dakar',
      requireDeposit: true,
      defaultDepositAmount: 5000,
      paymentMethods: ['on_site', 'wave', 'orange_money'],
      plan: newClinicPlan,
      openingHours: {
        days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
        start: '08:00',
        end: '18:00',
        fridayPrayerStart: '13:00',
        fridayPrayerEnd: '15:00',
      },
    };
    if (onOnboardTenant) {
      onOnboardTenant(newTenant);
      showToast({
        type: 'success',
        title: 'Établissement onboardé',
        message: `${newTenant.name} (${PLAN_LABELS[newClinicPlan]}) a été créé et activé.`,
      });
    }
    setIsOnboardModalOpen(false);
    setNewClinicName('');
    setFormError(null);
  };

  const cardBg = theme.cardBg;
  const subBg = theme.subBg;
  const textPrimary = theme.textPrimary;
  const textSecondary = theme.textSecondary;
  const inactiveTabHover = isDark ? 'hover:text-white' : 'hover:text-slate-900';

  return (
    <div className="fluid-page animate-fadeIn">
      {/* Top Banner Context */}
      <div className={`fluid-card border ${cardBg} flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 w-full md:w-auto">
          <div className="h-[clamp(3rem,2.6rem+1.5vw,4rem)] w-[clamp(3rem,2.6rem+1.5vw,4rem)] rounded-xl sm:rounded-2xl bg-purple-500/10 text-purple-500 border border-purple-500/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-[clamp(1.5rem,1.25rem+0.8vw,2rem)] h-[clamp(1.5rem,1.25rem+0.8vw,2rem)] text-purple-500" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 sm:px-3 py-1 rounded-md border whitespace-nowrap shrink-0 ${theme.badgePurple}`}>
                SuperAdmin SaaS
              </span>
              <span className={`text-xs lg:text-sm font-mono whitespace-nowrap ${theme.accentGreen}`}>Master Level (Multi-tenant)</span>
            </div>
            <h1 className={`fluid-title font-black tracking-tight ${textPrimary} mt-1 truncate`}>
              Supervision des Établissements
            </h1>
            <p className={`text-xs sm:text-sm lg:text-base ${textSecondary} line-clamp-2 mt-0.5`}>
              Monitoring des cliniques, abonnements SaaS mensuels en FCFA, queues WhatsApp/SMS et quotas de serveurs.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className={`flex items-center p-1.5 rounded-xl border ${subBg} text-xs lg:text-sm overflow-x-auto no-scrollbar w-full md:w-auto gap-1`}>
          <button
            type="button"
            onClick={() => setActiveTab('tenants')}
            className={`px-3.5 lg:px-4 py-2 rounded-lg font-semibold transition shrink-0 ${
              activeTab === 'tenants' ? 'bg-purple-600 text-white font-bold shadow-xs' : `${textSecondary} ${inactiveTabHover}`
            }`}
          >
            Cliniques ({tenants.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subscriptions')}
            className={`px-3.5 lg:px-4 py-2 rounded-lg font-semibold transition shrink-0 ${
              activeTab === 'subscriptions' ? 'bg-purple-600 text-white font-bold shadow-xs' : `${textSecondary} ${inactiveTabHover}`
            }`}
          >
            Abonnements SaaS FCFA
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('infrastructure')}
            className={`px-3.5 lg:px-4 py-2 rounded-lg font-semibold transition shrink-0 ${
              activeTab === 'infrastructure' ? 'bg-purple-600 text-white font-bold shadow-xs' : `${textSecondary} ${inactiveTabHover}`
            }`}
          >
            Infra & Queues
          </button>
        </div>
      </div>

      {/* KPI Global SaaS */}
      <div className="fluid-grid-kpi">
        <div className={`p-4 sm:p-5 rounded-xl border ${cardBg}`}>
          <span className={`text-xs lg:text-sm font-semibold ${textSecondary}`}>Cliniques Actives au Sénégal</span>
          <div className={`text-2xl lg:text-3xl font-black font-mono tracking-tight mt-1.5 ${textPrimary}`}>{tenants.length}</div>
          <span className={`text-[11px] lg:text-xs font-medium mt-1 inline-block ${theme.accentGreen}`}>100% opérationnelles</span>
        </div>

        <div className={`p-4 sm:p-5 rounded-xl border ${cardBg}`}>
          <span className={`text-xs lg:text-sm font-semibold ${textSecondary}`}>MRR SaaS (Revenu Mensuel)</span>
          <div className="text-xl lg:text-2xl font-black font-mono tracking-tight mt-1.5 text-purple-600 dark:text-purple-400">
            {totalMRR.toLocaleString('fr-FR')} FCFA
          </div>
          <span className={`text-[11px] lg:text-xs mt-1 inline-block ${textSecondary}`}>
            {tenants.length} abonnement{tenants.length > 1 ? 's' : ''} actif{tenants.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className={`p-4 sm:p-5 rounded-xl border ${cardBg}`}>
          <span className={`text-xs lg:text-sm font-semibold ${textSecondary}`}>Messages WhatsApp (démo)</span>
          <div className={`text-2xl lg:text-3xl font-black font-mono tracking-tight mt-1.5 ${theme.accentGreen}`}>1 428</div>
          <span className={`text-[11px] lg:text-xs mt-1 inline-block ${textSecondary}`}>Simulation mensuelle</span>
        </div>

        <div className={`p-4 sm:p-5 rounded-xl border ${cardBg}`}>
          <span className={`text-xs lg:text-sm font-semibold ${textSecondary}`}>Volume Wave / OM (démo)</span>
          <div className={`text-xl lg:text-2xl font-black font-mono tracking-tight mt-1.5 ${theme.accentSky}`}>2 850 000 FCFA</div>
          <span className={`text-[11px] lg:text-xs mt-1 inline-block ${theme.accentSky}`}>Acomptes simulés</span>
        </div>
      </div>

      {/* Content depending on Tab */}
      {activeTab === 'tenants' && (
        <div className={`p-6 rounded-2xl border ${cardBg} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className={`text-base font-bold ${textPrimary}`}>Tous les locataires multi-tenants actifs</h2>
            <button
              type="button"
              onClick={() => setIsOnboardModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-xs self-start sm:self-auto flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Onboarder nouvelle clinique</span>
            </button>
          </div>

          <div className={`divide-y ${theme.tableDivider}`}>
            {tenants.map((t) => {
              const planKey = t.plan || 'pro';
              const planPrice = PLAN_PRICES_XOF[planKey];
              return (
                <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeAvatar
                      src={t.logo}
                      alt={t.name}
                      className={`w-12 h-12 rounded-xl object-cover border shrink-0 ${theme.borderSubtle}`}
                      fallbackClassName="bg-purple-600/20 text-purple-500 text-xs font-bold"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h4 className={`text-sm font-bold truncate ${textPrimary}`}>{t.name}</h4>
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded border shrink-0 ${theme.badgeSuccess}`}>
                          /e/{t.slug}
                        </span>
                      </div>
                      <p className={`text-xs truncate ${textSecondary}`}>{t.address}, {t.city} • {t.phone}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 justify-between sm:justify-end w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-700/30">
                    <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400">
                      {planPrice.toLocaleString('fr-FR')} FCFA/m
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${theme.badgeSuccess}`}>
                      {PLAN_LABELS[planKey]}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectTenant) onSelectTenant(t);
                        if (onSwitchToSpace) onSwitchToSpace('clinic_admin');
                        showToast({
                          type: 'info',
                          title: 'Établissement sélectionné',
                          message: `Administration ouverte pour ${t.name}.`,
                        });
                      }}
                      className={`text-xs px-2.5 py-1 rounded border transition ${subBg} ${textPrimary} hover:border-purple-500 hover:bg-purple-600/10 font-semibold`}
                    >
                      Gérer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'subscriptions' && (
        <div className={`p-6 rounded-2xl border ${cardBg} space-y-4`}>
          <h2 className={`text-base font-bold ${textPrimary}`}>Grille Tarifaire des Abonnements SaaS (Adaptée Sénégal)</h2>
          <div className="fluid-grid-cards pt-2">
            <div className={`p-4 rounded-xl border ${subBg} space-y-2`}>
              <span className={`text-xs font-bold uppercase ${textSecondary}`}>Starter (Indépendant)</span>
              <div className={`text-xl font-black font-mono ${textPrimary}`}>25 000 FCFA <span className={`text-xs ${textSecondary}`}>/mois</span></div>
              <ul className={`text-xs ${textSecondary} space-y-1 pt-2 border-t ${theme.borderSubtle}`}>
                <li>• 1 praticien</li>
                <li>• Prise de RDV en ligne</li>
                <li>• SMS de confirmation</li>
              </ul>
            </div>

            <div className={`p-4 rounded-xl border border-purple-500/50 space-y-2 relative ${
              isDark ? 'bg-purple-950/20' : 'bg-purple-50/60'
            }`}>
              <span className="absolute top-2 right-2 text-[10px] bg-purple-600 text-white font-bold px-2 py-0.5 rounded">Recommandé</span>
              <span className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase">Clinique Pro</span>
              <div className={`text-xl font-black font-mono ${textPrimary}`}>50 000 FCFA <span className={`text-xs ${textSecondary}`}>/mois</span></div>
              <ul className={`text-xs ${textSecondary} space-y-1 pt-2 border-t ${theme.borderSubtle}`}>
                <li>• Jusqu'à 5 praticiens</li>
                <li>• Rappels WhatsApp illimités</li>
                <li>• Module Réceptionniste & Téléphone</li>
              </ul>
            </div>

            <div className={`p-4 rounded-xl border ${subBg} space-y-2`}>
              <span className={`text-xs font-bold uppercase ${textSecondary}`}>Hôpital / Polyclinique</span>
              <div className={`text-xl font-black font-mono ${textPrimary}`}>120 000 FCFA <span className={`text-xs ${textSecondary}`}>/mois</span></div>
              <ul className={`text-xs ${textSecondary} space-y-1 pt-2 border-t ${theme.borderSubtle}`}>
                <li>• Praticiens illimités</li>
                <li>• Multi-guichets & Caisses</li>
                <li>• Support dédié 24/7 Dakar</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'infrastructure' && (
        <div className={`p-6 rounded-2xl border ${cardBg} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className={`text-base font-bold ${textPrimary} flex items-center gap-2`}>
                <Server className="w-4 h-4 text-purple-500" />
                <span>Supervision Infrastructure & Queues Laravel 12</span>
              </h2>
              <p className={`text-xs ${textSecondary}`}>
                Workers asynchrones traitant les webhooks Wave et les messages WhatsApp/SMS (aperçu simulé).
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                showToast({
                  type: 'info',
                  title: 'Simulation Queue Worker',
                  message: 'Aperçu de 2 jobs WhatsApp traités (aucun worker backend connecté dans la démo).',
                });
              }}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tester exécution Queue Worker</span>
            </button>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl font-mono text-xs text-emerald-300 border border-slate-800 space-y-2 overflow-x-auto">
            <div># Traitement asynchrone des messages WhatsApp et SMS</div>
            <div>php artisan queue:work --queue=whatsapp,sms,default --tries=3</div>
            <div className="text-slate-400">[2026-09-30 09:30:12] Processing: App\Jobs\SendAppointmentReminderJob</div>
            <div className="text-emerald-400">[2026-09-30 09:30:13] Processed:  App\Jobs\SendAppointmentReminderJob (124ms)</div>
          </div>
        </div>
      )}

      {/* Onboarding Modal for New Clinic */}
      {isOnboardModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboard-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOnboardModalOpen(false);
          }}
        >
          <div className={`max-w-lg w-full rounded-2xl p-6 border shadow-2xl space-y-5 animate-scaleIn ${cardBg}`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-700/20">
              <div className="flex items-center gap-3 min-w-0">
                <SafeAvatar
                  src={newClinicLogo}
                  alt={newClinicName || 'Nouvel établissement'}
                  className="w-11 h-11 rounded-xl object-cover border border-purple-500/30 shrink-0"
                  fallbackClassName="bg-purple-500/15 text-purple-500 text-xs font-bold"
                />
                <div className="min-w-0">
                  <h3 id="onboard-modal-title" className={`text-base font-bold ${textPrimary}`}>
                    Onboarder un Établissement de Santé
                  </h3>
                  <p className={`text-xs ${textSecondary}`}>Déploiement multi-tenant Laravel 12</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOnboardModalOpen(false)}
                className={`p-1.5 rounded-lg transition ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOnboardSubmit} className="space-y-4 text-xs">
              {formError && (
                <div role="alert" className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-500 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="onboard-name" className={`font-semibold block mb-1 ${textPrimary}`}>
                  Nom de la Clinique / Cabinet <span className="text-rose-500">*</span> :
                </label>
                <input
                  id="onboard-name"
                  type="text"
                  required
                  placeholder="Ex: Polyclinique Cheikh Anta Diop"
                  value={newClinicName}
                  onChange={(e) => setNewClinicName(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2.5 border focus:outline-none focus:ring-2 focus:ring-purple-500 transition ${theme.inputBg}`}
                />
              </div>

              <div className="fluid-grid-form">
                <div>
                  <label htmlFor="onboard-city" className={`font-semibold block mb-1 ${textPrimary}`}>Ville (Sénégal) :</label>
                  <select
                    id="onboard-city"
                    value={newClinicCity}
                    onChange={(e) => setNewClinicCity(e.target.value)}
                    className={`w-full rounded-xl px-3.5 py-2.5 border focus:outline-none transition ${theme.inputBg}`}
                  >
                    <option value="Dakar">Dakar</option>
                    <option value="Thiès">Thiès</option>
                    <option value="Saint-Louis">Saint-Louis</option>
                    <option value="Mbour">Mbour</option>
                    <option value="Touba">Touba</option>
                    <option value="Ziguinchor">Ziguinchor</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="onboard-phone" className={`font-semibold block mb-1 ${textPrimary}`}>Téléphone direct (+221) :</label>
                  <input
                    id="onboard-phone"
                    type="tel"
                    required
                    placeholder="33 824 00 12"
                    value={newClinicPhone}
                    onChange={(e) => setNewClinicPhone(e.target.value)}
                    className={`w-full rounded-xl px-3.5 py-2.5 font-mono border focus:outline-none transition ${theme.inputBg}`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="onboard-type" className={`font-semibold block mb-1 ${textPrimary}`}>Type d'établissement :</label>
                <select
                  id="onboard-type"
                  value={newClinicType}
                  onChange={(e) => setNewClinicType(e.target.value as TenantType)}
                  className={`w-full rounded-xl px-3.5 py-2.5 border focus:outline-none transition ${theme.inputBg}`}
                >
                  <option value="medical">Clinique / Cabinet Médical</option>
                  <option value="dental">Cabinet Dentaire</option>
                  <option value="salon">Institut / Salon Beauté</option>
                  <option value="fitness">Studio / Bien-être</option>
                  <option value="auto">Centre Technique / Auto</option>
                </select>
              </div>

              <div>
                <label htmlFor="onboard-address" className={`font-semibold block mb-1 ${textPrimary}`}>Adresse géographique :</label>
                <input
                  id="onboard-address"
                  type="text"
                  placeholder="Ex: Route des Almadies, en face Pharmacie..."
                  value={newClinicAddress}
                  onChange={(e) => setNewClinicAddress(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2.5 border focus:outline-none transition ${theme.inputBg}`}
                />
              </div>

              <div className="fluid-grid-form">
                <div>
                  <span className={`font-semibold block mb-1 ${textPrimary}`}>Photo établissement :</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {DEFAULT_CLINIC_PHOTOS.map((photoUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Choisir la photo ${idx + 1}`}
                        aria-pressed={newClinicLogo === photoUrl}
                        onClick={() => setNewClinicLogo(photoUrl)}
                        className={`w-9 h-9 rounded-lg overflow-hidden border-2 transition ${
                          newClinicLogo === photoUrl ? 'border-purple-500 ring-2 ring-purple-500/40 scale-105' : 'border-slate-700/50 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <SafeAvatar src={photoUrl} alt={`Établissement ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="onboard-plan" className={`font-semibold block mb-1 ${textPrimary}`}>Abonnement SaaS :</label>
                  <select
                    id="onboard-plan"
                    value={newClinicPlan}
                    onChange={(e) => setNewClinicPlan(e.target.value as 'starter' | 'pro' | 'hospital')}
                    className={`w-full rounded-xl px-3 py-2 border focus:outline-none transition ${theme.inputBg}`}
                  >
                    <option value="starter">Starter (25 000 FCFA)</option>
                    <option value="pro">Clinique Pro (50 000 FCFA)</option>
                    <option value="hospital">Hôpital (120 000 FCFA)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-700/20">
                <button
                  type="button"
                  onClick={() => setIsOnboardModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-950/40 transition flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Créer et Activer la Clinique</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
