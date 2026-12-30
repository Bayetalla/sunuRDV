/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Step1GuideView } from './components/dev-guide/Step1GuideView';
import { RoadmapView } from './components/dev-guide/RoadmapView';
import { LaravelFilesView } from './components/dev-guide/LaravelFilesView';
import { BookingPortal } from './components/demo/BookingPortal';
import { ClinicDashboard } from './components/demo/ClinicDashboard';
import { ClinicAdminSpace } from './components/spaces/ClinicAdminSpace';
import { DoctorSpace } from './components/spaces/DoctorSpace';
import { SuperAdminSpace } from './components/spaces/SuperAdminSpace';
import { ToastProvider } from './components/ui/Toast';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import {
  tenants as initialTenants,
  practitioners as initialPractitioners,
  services as initialServices,
  initialAppointments,
  senegalHolidays,
} from './data/mockData';
import {
  Tenant,
  Practitioner,
  MedicalService,
  Appointment,
  AppointmentStatus,
  SpaceType,
  ThemeMode,
  MotionMode,
} from './types';
import { readStoredJson, writeStoredJson } from './utils/bookingUtils';
import { User, PhoneCall, Stethoscope, ShieldCheck, Layers, Building2 } from 'lucide-react';

const STORAGE_KEYS = {
  tenants: 'sunurdv_tenants_v1',
  practitioners: 'sunurdv_practitioners_v1',
  services: 'sunurdv_services_v1',
  appointments: 'sunurdv_appointments_v1',
  theme: 'sunurdv_theme_mode',
  motion: 'sunu_motion_mode',
} as const;

function loadArray<T>(key: string, fallback: T[]): T[] {
  const stored = readStoredJson<unknown>(key, fallback);
  return Array.isArray(stored) && stored.length >= 0 ? (stored as T[]) : fallback;
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<'demo' | 'dev-guide' | 'roadmap' | 'laravel-files'>('demo');

  const [allTenants, setAllTenants] = useState<Tenant[]>(() => {
    const loaded = loadArray<Tenant>(STORAGE_KEYS.tenants, initialTenants);
    return loaded.length > 0 ? loaded : initialTenants;
  });

  const [activeTenantId, setActiveTenantId] = useState<string>(() => allTenants[0]?.id || initialTenants[0].id);

  const [currentSpace, setCurrentSpace] = useState<SpaceType>('patient');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const stored = readStoredJson<string | null>(STORAGE_KEYS.theme, null);
    return stored === 'light' || stored === 'dark' ? stored : 'dark';
  });
  const [motionMode, setMotionMode] = useState<MotionMode>(() => {
    try {
      const val = window.localStorage.getItem(STORAGE_KEYS.motion);
      return val === 'reduced' ? 'reduced' : 'fluid';
    } catch {
      return 'fluid';
    }
  });

  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    loadArray<Appointment>(STORAGE_KEYS.appointments, initialAppointments)
  );
  const [practitioners, setPractitioners] = useState<Practitioner[]>(() =>
    loadArray<Practitioner>(STORAGE_KEYS.practitioners, initialPractitioners)
  );
  const [services, setServices] = useState<MedicalService[]>(() =>
    loadArray<MedicalService>(STORAGE_KEYS.services, initialServices)
  );

  const activeTenant = allTenants.find((t) => t.id === activeTenantId) || allTenants[0] || initialTenants[0];
  const isDark = themeMode === 'dark';

  // Persist local state safely
  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.tenants, allTenants);
  }, [allTenants]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.appointments, appointments);
  }, [appointments]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.practitioners, practitioners);
  }, [practitioners]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.services, services);
  }, [services]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEYS.theme, themeMode);
  }, [themeMode]);

  // Apply motion mode data-attribute to documentElement
  useEffect(() => {
    document.documentElement.setAttribute('data-motion', motionMode);
    try {
      window.localStorage.setItem(STORAGE_KEYS.motion, motionMode);
    } catch {
      // Ignore storage failures
    }
  }, [motionMode]);

  // Apply dark mode class to document html & body
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.body.classList.remove('bg-slate-50', 'text-slate-900');
      document.body.classList.add('bg-slate-950', 'text-slate-100');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('bg-slate-950', 'text-slate-100');
      document.body.classList.add('bg-slate-50', 'text-slate-900');
    }
  }, [isDark]);

  // Strictly scoped multi-tenant data
  const tenantPractitioners = practitioners.filter((p) => p.tenantId === activeTenant.id);
  const tenantServices = services.filter((s) => s.tenantId === activeTenant.id);
  const tenantAppointments = appointments.filter((a) => a.tenantId === activeTenant.id);

  const handleSelectTenant = useCallback((tenant: Tenant) => {
    setActiveTenantId(tenant.id);
  }, []);

  const handleUpdateTenantSettings = useCallback((tenantId: string, updates: Partial<Tenant>) => {
    setAllTenants((prev) =>
      prev.map((t) => (t.id === tenantId ? { ...t, ...updates } : t))
    );
  }, []);

  const handleUpdateStatus = useCallback((aptId: string, newStatus: AppointmentStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: newStatus } : a))
    );
  }, []);

  const handleAddAppointment = useCallback((newApt: Appointment) => {
    setAppointments((prev) => {
      // Idempotence guard: ignore duplicate IDs or references
      if (prev.some((a) => a.id === newApt.id || a.reference === newApt.reference)) {
        return prev;
      }
      return [newApt, ...prev];
    });
  }, []);

  // Practitioners CRUD handlers
  const handleSavePractitioner = useCallback((docData: Omit<Practitioner, 'id'> & { id?: string }) => {
    if (docData.id) {
      setPractitioners((prev) =>
        prev.map((p) => (p.id === docData.id ? ({ ...p, ...docData } as Practitioner) : p))
      );
    } else {
      const newDoc: Practitioner = {
        ...docData,
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      } as Practitioner;
      setPractitioners((prev) => [...prev, newDoc]);
    }
  }, []);

  const handleDeletePractitioner = useCallback((docId: string) => {
    setPractitioners((prev) => prev.filter((p) => p.id !== docId));
    // Clean dangling practitioner references from services
    setServices((prev) =>
      prev.map((s) =>
        s.practitionerIds.includes(docId)
          ? { ...s, practitionerIds: s.practitionerIds.filter((id) => id !== docId) }
          : s
      )
    );
  }, []);

  // Services CRUD handlers
  const handleSaveService = useCallback((serviceData: Omit<MedicalService, 'id'> & { id?: string }) => {
    if (serviceData.id) {
      setServices((prev) =>
        prev.map((s) => (s.id === serviceData.id ? ({ ...s, ...serviceData } as MedicalService) : s))
      );
    } else {
      const newService: MedicalService = {
        ...serviceData,
        id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      } as MedicalService;
      setServices((prev) => [newService, ...prev]);
    }
  }, []);

  const handleDeleteService = useCallback((serviceId: string) => {
    setServices((prev) => prev.filter((s) => s.id !== serviceId));
  }, []);

  const handleTogglePractitionerService = useCallback((serviceId: string, practitionerId: string) => {
    setServices((prev) =>
      prev.map((s) => {
        if (s.id !== serviceId) return s;
        const exists = s.practitionerIds.includes(practitionerId);
        return {
          ...s,
          practitionerIds: exists
            ? s.practitionerIds.filter((id: string) => id !== practitionerId)
            : [...s.practitionerIds, practitionerId],
        };
      })
    );
  }, []);

  return (
    <ErrorBoundary>
      <ToastProvider>
        <div
          className={`min-h-dvh w-full max-w-full overflow-x-clip flex flex-col font-sans transition-colors duration-200 ${
            isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
          }`}
        >
          <Header
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            activeTenant={activeTenant}
            onSelectTenant={handleSelectTenant}
            allTenants={allTenants}
            currentSpace={currentSpace}
            setCurrentSpace={setCurrentSpace}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            motionMode={motionMode}
            setMotionMode={setMotionMode}
          />

          <main
            className={`flex-1 w-full max-w-full overflow-x-clip ${
              currentTab === 'demo' ? 'safe-main-pb' : 'pb-[clamp(1.5rem,1rem+1vw,2.5rem)]'
            }`}
          >
            {currentTab === 'laravel-files' && <LaravelFilesView isDark={isDark} />}

            {currentTab === 'dev-guide' && <Step1GuideView isDark={isDark} />}

            {currentTab === 'roadmap' && (
              <RoadmapView onGoToStep1={() => setCurrentTab('dev-guide')} isDark={isDark} />
            )}

            {currentTab === 'demo' && (
              <div className="w-full max-w-full overflow-x-clip">
                {/* Space banner reminder */}
                <div
                  className={`border-b py-2 text-xs transition-colors ${
                    isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="fluid-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          currentSpace === 'patient'
                            ? 'bg-emerald-400'
                            : currentSpace === 'reception'
                            ? 'bg-amber-400'
                            : currentSpace === 'doctor'
                            ? 'bg-sky-400'
                            : currentSpace === 'clinic_admin'
                            ? 'bg-indigo-400'
                            : 'bg-purple-400'
                        }`}
                      />
                      <span
                        className={`break-words min-w-0 text-[11px] sm:text-xs ${
                          isDark ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        Vue :{' '}
                        <strong
                          className={
                            currentSpace === 'patient'
                              ? 'text-emerald-500'
                              : currentSpace === 'reception'
                              ? 'text-amber-500'
                              : currentSpace === 'doctor'
                              ? 'text-sky-500'
                              : currentSpace === 'clinic_admin'
                              ? 'text-indigo-500'
                              : 'text-purple-500'
                          }
                        >
                          {currentSpace === 'patient' && `Espace Patient (/e/${activeTenant.slug})`}
                          {currentSpace === 'reception' && `Espace Réceptionniste (Guichet +221)`}
                          {currentSpace === 'doctor' && `Espace Praticien (Consultations)`}
                          {currentSpace === 'clinic_admin' && `Admin Cabinet (/e/${activeTenant.slug}/admin)`}
                          {currentSpace === 'saas_superadmin' && `SuperAdmin SaaS SunuRDV (/superadmin)`}
                        </strong>
                      </span>
                    </div>

                    <div className="hidden sm:flex items-center gap-1" role="tablist" aria-label="Changer d'espace">
                      {(
                        [
                          { id: 'patient', label: 'Patient', activeClass: 'bg-emerald-600 text-white' },
                          { id: 'reception', label: 'Guichet', activeClass: 'bg-amber-600 text-white' },
                          { id: 'doctor', label: 'Médecin', activeClass: 'bg-sky-600 text-white' },
                          { id: 'clinic_admin', label: 'Admin', activeClass: 'bg-indigo-600 text-white' },
                          { id: 'saas_superadmin', label: 'SuperAdmin', activeClass: 'bg-purple-600 text-white' },
                        ] as const
                      ).map((space) => (
                        <button
                          key={space.id}
                          type="button"
                          role="tab"
                          aria-selected={currentSpace === space.id}
                          onClick={() => setCurrentSpace(space.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition ${
                            currentSpace === space.id
                              ? space.activeClass
                              : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {space.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {currentSpace === 'patient' && (
                  <BookingPortal
                    tenant={activeTenant}
                    practitioners={tenantPractitioners}
                    services={tenantServices}
                    appointments={tenantAppointments}
                    holidays={senegalHolidays}
                    onAppointmentCreated={handleAddAppointment}
                    isDark={isDark}
                  />
                )}

                {currentSpace === 'reception' && (
                  <ClinicDashboard
                    tenant={activeTenant}
                    practitioners={tenantPractitioners}
                    services={tenantServices}
                    appointments={tenantAppointments}
                    holidays={senegalHolidays}
                    onUpdateStatus={handleUpdateStatus}
                    onAddQuickAppointment={handleAddAppointment}
                    isDark={isDark}
                  />
                )}

                {currentSpace === 'doctor' &&
                  (tenantPractitioners.length > 0 ? (
                    <DoctorSpace
                      doctor={tenantPractitioners[0]}
                      allPractitioners={tenantPractitioners}
                      appointments={tenantAppointments}
                      services={tenantServices}
                      isDark={isDark}
                      onUpdateStatus={handleUpdateStatus}
                      onSaveService={handleSaveService}
                      onDeleteService={handleDeleteService}
                      onTogglePractitionerService={handleTogglePractitionerService}
                    />
                  ) : (
                    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
                      <div
                        className={`rounded-2xl border p-8 space-y-4 ${
                          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20 flex items-center justify-center mx-auto">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <h2 className="text-lg font-bold">Aucun praticien rattaché à {activeTenant.name}</h2>
                        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          Par mesure d'isolation multi-tenant, aucun médecin d'un autre établissement n'est affiché. Ajoutez un praticien depuis l'Espace Admin pour activer l'agenda médical.
                        </p>
                        <button
                          type="button"
                          onClick={() => setCurrentSpace('clinic_admin')}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Ouvrir l'Admin Cabinet</span>
                        </button>
                      </div>
                    </div>
                  ))}

                {currentSpace === 'clinic_admin' && (
                  <ClinicAdminSpace
                    tenant={activeTenant}
                    practitioners={tenantPractitioners}
                    services={tenantServices}
                    appointments={tenantAppointments}
                    isDark={isDark}
                    onUpdateTenantSettings={(updated) => handleUpdateTenantSettings(activeTenant.id, updated)}
                    onSavePractitioner={handleSavePractitioner}
                    onDeletePractitioner={handleDeletePractitioner}
                    onSaveService={handleSaveService}
                    onDeleteService={handleDeleteService}
                    onTogglePractitionerService={handleTogglePractitionerService}
                  />
                )}

                {currentSpace === 'saas_superadmin' && (
                  <SuperAdminSpace
                    tenants={allTenants}
                    isDark={isDark}
                    onOnboardTenant={(newTenant) => {
                      setAllTenants((prev) => [newTenant, ...prev]);
                      setActiveTenantId(newTenant.id);
                    }}
                    onSelectTenant={handleSelectTenant}
                    onSwitchToSpace={setCurrentSpace}
                  />
                )}
              </div>
            )}
          </main>

          {/* Mobile Fluid Bottom Navigation Bar */}
          {currentTab === 'demo' && (
            <nav
              aria-label="Navigation mobile des espaces"
              className={`sm:hidden fixed safe-bottom-nav z-40 rounded-2xl p-1 shadow-2xl backdrop-blur-lg border transition-all ${
                isDark
                  ? 'bg-slate-900/95 border-slate-700/80 shadow-black/50'
                  : 'bg-white/95 border-slate-200/90 shadow-slate-300/50'
              }`}
            >
              <div className="grid grid-cols-5 gap-0.5 text-[clamp(0.58rem,2.4vw,0.68rem)] font-semibold">
                <button
                  type="button"
                  onClick={() => setCurrentSpace('patient')}
                  aria-current={currentSpace === 'patient' ? 'page' : undefined}
                  className={`py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition min-w-0 ${
                    currentSpace === 'patient'
                      ? 'bg-emerald-600 text-white font-bold shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
                  <span className="truncate max-w-full">Patient</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentSpace('reception')}
                  aria-current={currentSpace === 'reception' ? 'page' : undefined}
                  className={`py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition min-w-0 ${
                    currentSpace === 'reception'
                      ? 'bg-amber-600 text-white font-bold shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
                  <span className="truncate max-w-full">Guichet</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentSpace('doctor')}
                  aria-current={currentSpace === 'doctor' ? 'page' : undefined}
                  className={`py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition min-w-0 ${
                    currentSpace === 'doctor'
                      ? 'bg-sky-600 text-white font-bold shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Stethoscope className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
                  <span className="truncate max-w-full">Médecin</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentSpace('clinic_admin')}
                  aria-current={currentSpace === 'clinic_admin' ? 'page' : undefined}
                  className={`py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition min-w-0 ${
                    currentSpace === 'clinic_admin'
                      ? 'bg-indigo-600 text-white font-bold shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
                  <span className="truncate max-w-full">Admin</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentSpace('saas_superadmin')}
                  aria-current={currentSpace === 'saas_superadmin' ? 'page' : undefined}
                  className={`py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition min-w-0 ${
                    currentSpace === 'saas_superadmin'
                      ? 'bg-purple-600 text-white font-bold shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 xs:w-4 xs:h-4 shrink-0" />
                  <span className="truncate max-w-full">Super</span>
                </button>
              </div>
            </nav>
          )}

          {/* Footer */}
          <footer
            className={`border-t py-6 text-xs transition-colors ${
              isDark ? 'bg-slate-950 border-slate-800/80 text-slate-500' : 'bg-white border-slate-200 text-slate-500'
            }`}
          >
            <div className="fluid-container flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
              <div className="flex items-center gap-2">
                <span className={`font-bold ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>SunuRDV</span>
                <span>— SaaS de prise de RDV au Sénégal (Mobile-First, Mode Clair/Sombre & Espaces Multi-rôles).</span>
              </div>
              <div className="flex items-center gap-4">
                <span>Dakar • FCFA • Wave • Orange Money</span>
                <span>•</span>
                <span className="text-emerald-500 font-mono">Laravel 12 Multi-tenant</span>
              </div>
            </div>
          </footer>
        </div>
      </ToastProvider>
    </ErrorBoundary>
  );
}
