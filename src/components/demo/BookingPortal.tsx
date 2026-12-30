import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Tenant, Practitioner, MedicalService, Appointment, PaymentMethod, Holiday } from '../../types';
import {
  Clock,
  MapPin,
  Phone,
  Check,
  ArrowRight,
  MessageSquare,
  CheckCircle2,
  QrCode,
  Smartphone,
  Share2,
  CalendarPlus,
  Search,
  Printer,
  Copy,
  X,
  AlertTriangle,
  Building2,
  Banknote,
  Moon,
} from 'lucide-react';
import { useToast } from '../ui/Toast';
import { getThemeTokens } from '../../utils/themeTokens';
import { SafeAvatar } from '../ui/SafeAvatar';
import {
  findClosedHolidayForDate,
  formatSenegalPhone,
  generateAppointmentReference,
  getIsoWeekdayFromISO,
  getNextAvailableDateISO,
  getNowDakarTimestamp,
  getTodayDakarISO,
  isPractitionerAvailableOnDate,
  isTenantOpenOnDate,
  isValidSenegalPhone,
  normalizeSenegalPhoneDigits,
  validateBookingSlot,
} from '../../utils/bookingUtils';

interface BookingPortalProps {
  tenant: Tenant;
  practitioners: Practitioner[];
  services: MedicalService[];
  appointments?: Appointment[];
  holidays?: Holiday[];
  onAppointmentCreated: (appointment: Appointment) => void;
  isDark?: boolean;
}

const MORNING_SLOTS = ['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00'];
const AFTERNOON_SLOTS = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];

export const BookingPortal: React.FC<BookingPortalProps> = ({
  tenant,
  practitioners,
  services,
  appointments = [],
  holidays = [],
  onAppointmentCreated,
  isDark = true,
}) => {
  const { showToast } = useToast();
  const theme = getThemeTokens(isDark);
  const submittingRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const todayISO = useMemo(() => getTodayDakarISO(), []);

  // Booking Wizard Step (1 to 5)
  const [step, setStep] = useState<number>(1);

  // Theme tokens
  const cardBg = theme.cardBg;
  const subBg = theme.subBg;
  const textPrimary = theme.textPrimary;
  const textSecondary = theme.textSecondary;
  const inputBg = theme.inputBg;
  const inactiveHover = isDark ? 'hover:text-white' : 'hover:text-slate-900';

  // Step 1: Services search & category filter
  const [serviceSearch, setServiceSearch] = useState<string>('');
  const [serviceCategory, setServiceCategory] = useState<string>('all');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id || '');
  const [selectedPractitionerId, setSelectedPractitionerId] = useState<string>('');

  // Step 2: Date & Time
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getNextAvailableDateISO(tenant, practitioners[0], holidays)
  );
  const [selectedTime, setSelectedTime] = useState<string>('');

  // Step 3: Patient details (+221 phone) & OTP
  const [patientName, setPatientName] = useState<string>('');
  const [patientPhone, setPatientPhone] = useState<string>('77 450 12 34');
  const [patientNotes, setPatientNotes] = useState<string>('');
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [enteredOtp, setEnteredOtp] = useState<string>('');
  const [otpVerified, setOtpVerified] = useState<boolean>(false);
  const [simulatedOtpCode] = useState<string>('4829');

  // Step 4: Payment & Wave/OM/Free Money simulation modal
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('on_site');
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [simulatedPaymentPending, setSimulatedPaymentPending] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Step 5: Finished appointment
  const [createdAppointment, setCreatedAppointment] = useState<Appointment | null>(null);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  // Cleanup pending timeouts on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Close payment modal with Escape
  useEffect(() => {
    if (!showPaymentModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !simulatedPaymentPending) {
        setShowPaymentModal(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [showPaymentModal, simulatedPaymentPending]);

  // Reset wizard cleanly when switching tenant
  useEffect(() => {
    setStep(1);
    setServiceSearch('');
    setServiceCategory('all');
    setSelectedServiceId(services[0]?.id || '');
    setSelectedPractitionerId('');
    setSelectedDate(getNextAvailableDateISO(tenant, practitioners[0], holidays));
    setSelectedTime('');
    setPaymentMethod('on_site');
    setShowPaymentModal(false);
    setSimulatedPaymentPending(false);
    setCreatedAppointment(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    // Reset only on tenant change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant.id]);

  // Ensure payment method stays valid when tenant payment settings change
  useEffect(() => {
    if (!tenant.paymentMethods.includes(paymentMethod)) {
      setPaymentMethod('on_site');
    }
  }, [tenant.paymentMethods, paymentMethod]);

  // Filtered services
  const categories = useMemo(() => {
    return Array.from(new Set(services.map((s) => s.category)));
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter((svc) => {
      const q = serviceSearch.toLowerCase();
      const matchesSearch =
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q);
      const matchesCat = serviceCategory === 'all' || svc.category === serviceCategory;
      return matchesSearch && matchesCat;
    });
  }, [services, serviceSearch, serviceCategory]);

  // Current active service & practitioner (safe against empty lists)
  const currentService = services.find((s) => s.id === selectedServiceId) || services[0];
  const eligiblePractitioners = currentService
    ? practitioners.filter((p) => currentService.practitionerIds.includes(p.id))
    : [];
  const activePractitioner =
    practitioners.find((p) => p.id === selectedPractitionerId) ||
    eligiblePractitioners[0] ||
    practitioners[0];

  // Effective deposit amount based on tenant policy AND service setting
  const effectiveDepositAmount = useMemo(() => {
    if (!currentService) return 0;
    if (!tenant.requireDeposit && !currentService.depositRequired) return 0;
    if (currentService.depositRequired && currentService.depositAmountXOF > 0) {
      return Math.min(currentService.depositAmountXOF, currentService.priceXOF);
    }
    if (tenant.requireDeposit && tenant.defaultDepositAmount > 0) {
      return Math.min(tenant.defaultDepositAmount, currentService.priceXOF);
    }
    return 0;
  }, [currentService, tenant.requireDeposit, tenant.defaultDepositAmount]);

  // Date context flags (using UTC-safe ISO weekday calculation)
  const isFriday = useMemo(() => {
    if (!selectedDate) return false;
    return getIsoWeekdayFromISO(selectedDate) === 5;
  }, [selectedDate]);

  const closedHoliday = useMemo(() => findClosedHolidayForDate(selectedDate, holidays), [selectedDate, holidays]);
  const isTenantOpen = useMemo(() => isTenantOpenOnDate(tenant, selectedDate), [tenant, selectedDate]);
  const isPractitionerWorking = useMemo(
    () => isPractitionerAvailableOnDate(activePractitioner, selectedDate),
    [activePractitioner, selectedDate]
  );

  // Slot evaluation map (real conflict, duration overlap, Friday pause, holiday, past time checks)
  const slotStatuses = useMemo(() => {
    const duration = currentService?.durationMinutes || 30;
    const map: Record<string, { valid: boolean; reason?: string }> = {};
    [...MORNING_SLOTS, ...AFTERNOON_SLOTS].forEach((slot) => {
      map[slot] = validateBookingSlot({
        date: selectedDate,
        timeSlot: slot,
        durationMinutes: duration,
        tenant,
        practitioner: activePractitioner,
        appointments,
        services,
        holidays,
      });
    });
    return map;
  }, [selectedDate, currentService, tenant, activePractitioner, appointments, services, holidays]);

  // Auto-select first available slot if current selectedTime is empty or invalid
  useEffect(() => {
    if (selectedTime && slotStatuses[selectedTime]?.valid) return;
    const firstValid = [...MORNING_SLOTS, ...AFTERNOON_SLOTS].find((slot) => slotStatuses[slot]?.valid);
    setSelectedTime(firstValid || '');
  }, [slotStatuses, selectedTime]);

  const availableSlotsCount = useMemo(() => {
    return Object.values(slotStatuses).filter((s) => s.valid).length;
  }, [slotStatuses]);

  // Clean & validate Senegal mobile numbers
  const cleanPhoneDigits = normalizeSenegalPhoneDigits(patientPhone);
  const phoneIsValid = isValidSenegalPhone(patientPhone, false);

  const detectedOperator = useMemo(() => {
    if (/^7[78]/.test(cleanPhoneDigits)) {
      return { name: 'Orange Sénégal', badge: 'bg-orange-500/15 text-orange-500 border-orange-500/30' };
    }
    if (/^76/.test(cleanPhoneDigits)) {
      return { name: 'Free Sénégal', badge: 'bg-rose-500/15 text-rose-500 border-rose-500/30' };
    }
    if (/^70/.test(cleanPhoneDigits)) {
      return { name: 'Expresso Sénégal', badge: 'bg-blue-500/15 text-blue-500 border-blue-500/30' };
    }
    if (/^75/.test(cleanPhoneDigits)) {
      return { name: 'Wave Mobile', badge: 'bg-sky-500/15 text-sky-500 border-sky-500/30' };
    }
    return null;
  }, [cleanPhoneDigits]);

  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/[^\d\s+]/g, '');
    setPatientPhone(cleaned);
    // Reset OTP verification if the phone number changes
    if (otpVerified) {
      setOtpVerified(false);
      setOtpSent(false);
      setEnteredOtp('');
    }
  };

  const handleSendOtp = () => {
    if (!phoneIsValid) {
      showToast({
        type: 'warning',
        title: 'Numéro incomplet',
        message: 'Veuillez saisir un numéro mobile sénégalais valide à 9 chiffres (ex: 77 450 12 34).',
      });
      return;
    }
    setOtpSent(true);
    showToast({
      type: 'info',
      title: 'Code OTP de démonstration généré',
      message: `Aucun SMS réel n'est envoyé en mode démo. Utilisez le code ${simulatedOtpCode}.`,
    });
  };

  const handleVerifyOtp = () => {
    if (enteredOtp.trim() === simulatedOtpCode) {
      setOtpVerified(true);
      showToast({
        type: 'success',
        title: 'Vérification simulée réussie',
        message: `Numéro ${formatSenegalPhone(patientPhone)} validé (mode démo).`,
      });
    } else {
      showToast({
        type: 'warning',
        title: 'Code incorrect',
        message: `Veuillez saisir le code de test ${simulatedOtpCode}.`,
      });
    }
  };

  const handleTriggerBookingConfirmation = () => {
    if (!currentService || !activePractitioner) {
      showToast({
        type: 'warning',
        title: 'Réservation impossible',
        message: 'Veuillez sélectionner une prestation et un praticien valides.',
      });
      return;
    }

    const slotCheck = validateBookingSlot({
      date: selectedDate,
      timeSlot: selectedTime,
      durationMinutes: currentService.durationMinutes,
      tenant,
      practitioner: activePractitioner,
      appointments,
      services,
      holidays,
    });

    if (!slotCheck.valid) {
      showToast({
        type: 'warning',
        title: 'Créneau indisponible',
        message: slotCheck.reason || 'Veuillez choisir un autre créneau.',
      });
      setStep(2);
      return;
    }

    const isMobileMoney =
      paymentMethod === 'wave' || paymentMethod === 'orange_money' || paymentMethod === 'free_money';
    if (isMobileMoney && effectiveDepositAmount > 0) {
      setShowPaymentModal(true);
    } else {
      finalizeBooking('pending', 0);
    }
  };

  const finalizeBooking = (payStatus: 'pending' | 'deposit_paid', depositAmount: number) => {
    if (submittingRef.current || !currentService || !activePractitioner) return;

    // Re-validate right before persisting to prevent race/double booking
    const finalCheck = validateBookingSlot({
      date: selectedDate,
      timeSlot: selectedTime,
      durationMinutes: currentService.durationMinutes,
      tenant,
      practitioner: activePractitioner,
      appointments,
      services,
      holidays,
    });

    if (!finalCheck.valid) {
      showToast({
        type: 'warning',
        title: 'Créneau déjà pris',
        message: finalCheck.reason || 'Ce créneau n’est plus disponible.',
      });
      setShowPaymentModal(false);
      setStep(2);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    const newApt: Appointment = {
      id: `apt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reference: generateAppointmentReference(),
      tenantId: tenant.id,
      practitionerId: activePractitioner.id,
      serviceId: currentService.id,
      patientName: patientName.trim() || 'Patient Visiteur',
      patientPhone: formatSenegalPhone(patientPhone),
      date: selectedDate,
      timeSlot: selectedTime,
      status: 'confirmed',
      paymentMethod,
      paymentStatus: payStatus,
      amountXOF: currentService.priceXOF,
      depositPaidXOF: depositAmount,
      source: 'online',
      notes: patientNotes.trim() || undefined,
      reminderSent: true,
      createdAt: getNowDakarTimestamp(),
    };

    setCreatedAppointment(newApt);
    onAppointmentCreated(newApt);
    setShowPaymentModal(false);

    showToast({
      type: 'whatsapp',
      title: 'Rendez-vous enregistré (démo)',
      message: `Ticket ${newApt.reference} confirmé pour le ${newApt.date} à ${newApt.timeSlot}.`,
    });
    setStep(5);
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  const handleSimulatePaymentSuccess = () => {
    if (simulatedPaymentPending || isSubmitting) return;
    setSimulatedPaymentPending(true);
    const t = window.setTimeout(() => {
      setSimulatedPaymentPending(false);
      finalizeBooking('deposit_paid', effectiveDepositAmount);
    }, 900);
    timersRef.current.push(t);
  };

  const handleCopyReference = () => {
    if (!createdAppointment) return;
    navigator.clipboard?.writeText(createdAppointment.reference).catch(() => {});
    setCopiedRef(true);
    showToast({
      type: 'info',
      title: 'Référence copiée',
      message: `${createdAppointment.reference} est dans votre presse-papier.`,
    });
    const t = window.setTimeout(() => setCopiedRef(false), 3000);
    timersRef.current.push(t);
  };

  const maxDateISO = useMemo(() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 90);
    return getTodayDakarISO(d);
  }, []);

  const canProceedToStep2 = Boolean(currentService && activePractitioner);
  const canProceedToStep3 = Boolean(selectedDate && selectedTime && slotStatuses[selectedTime]?.valid);
  const isEmptyCatalog = services.length === 0 || practitioners.length === 0;

  return (
    <div className="w-full max-w-[min(100%,64rem)] mx-auto px-[max(var(--space-page-x),var(--safe-left))] py-[var(--space-page-y)] space-y-[var(--space-section)] animate-fadeIn">
      {/* Route URL Simulator Badge */}
      <div className={`rounded-xl px-4 py-2.5 flex items-center justify-between text-xs transition border ${subBg}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className={`font-mono hidden sm:inline ${textSecondary}`}>URL publique :</span>
          <span className="bg-emerald-500/10 text-emerald-500 font-mono px-2 py-0.5 rounded border border-emerald-500/20 font-semibold truncate">
            https://sunurdv.sn/e/{tenant.slug}
          </span>
        </div>
        <span className={`text-[11px] hidden sm:inline shrink-0 ${textSecondary}`}>Mode démo local</span>
      </div>

      {/* Clinic Header Profile */}
      <div className={`fluid-card shadow-xl border transition flex flex-col md:flex-row items-start md:items-center justify-between gap-[var(--space-section)] ${cardBg}`}>
        <div className="flex items-center gap-4 min-w-0">
          <SafeAvatar
            src={tenant.logo}
            alt={tenant.name}
            className="h-[clamp(3.5rem,3rem+2vw,5rem)] w-[clamp(3.5rem,3rem+2vw,5rem)] rounded-2xl object-cover border border-emerald-500/30 shadow-md shrink-0"
            fallbackClassName="bg-emerald-500/15 text-emerald-500 text-lg font-bold"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className={`fluid-title font-black tracking-tight ${textPrimary}`}>{tenant.name}</h1>
              <span className="text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                Établissement Agréé Sénégal
              </span>
            </div>
            <p className={`text-xs sm:text-sm lg:text-base mt-1 max-w-xl ${textSecondary}`}>{tenant.tagline}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs lg:text-sm">
              <span className={`flex items-center gap-1.5 ${textSecondary}`}>
                <MapPin className="w-3.5 h-3.5 text-emerald-500" /> {tenant.address}, {tenant.city}
              </span>
              <span className={`flex items-center gap-1.5 font-mono ${textSecondary}`}>
                <Phone className="w-3.5 h-3.5 text-emerald-500" /> {tenant.phone}
              </span>
            </div>
          </div>
        </div>

        {/* Dakar Opening Hours reminder */}
        <div className={`p-3.5 lg:p-4 rounded-xl border text-xs lg:text-sm space-y-1 shrink-0 ${subBg}`}>
          <div className={`font-bold flex items-center gap-1.5 ${textPrimary}`}>
            <Clock className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-amber-500" /> Horaires Dakar :
          </div>
          <div className={`${textSecondary} font-mono`}>
            {tenant.openingHours.days[0]} - {tenant.openingHours.days[tenant.openingHours.days.length - 1]} : {tenant.openingHours.start} - {tenant.openingHours.end}
          </div>
          <div className="text-[11px] lg:text-xs text-amber-600 dark:text-amber-400 font-medium italic">
            Pause Vendredi (Prière) : {tenant.openingHours.fridayPrayerStart || '13:00'} - {tenant.openingHours.fridayPrayerEnd || '15:00'}
          </div>
        </div>
      </div>

      {/* Empty Catalog Safe State (prevents runtime crashes e.g. for tenant t-3) */}
      {isEmptyCatalog ? (
        <div className={`rounded-2xl p-8 sm:p-10 border shadow-xl text-center space-y-4 ${cardBg}`}>
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/30 flex items-center justify-center mx-auto">
            <Building2 className="w-7 h-7" />
          </div>
          <h2 className={`text-lg font-bold ${textPrimary}`}>Réservation en ligne bientôt disponible</h2>
          <p className={`text-xs sm:text-sm max-w-md mx-auto ${textSecondary}`}>
            {tenant.name} n'a pas encore configuré ses prestations ou ses praticiens dans le catalogue. Ajoutez-les depuis l'Espace Admin Cabinet pour ouvrir les réservations.
          </p>
        </div>
      ) : (
        <>
          {/* Stepper Progress Bar */}
          {step < 5 && (
            <div className={`rounded-xl p-3 sm:p-4 border shadow-sm transition ${subBg}`}>
              <div className="flex sm:hidden items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                    {step}
                  </span>
                  <span className={`text-xs font-bold ${textPrimary}`}>
                    {step === 1 && '1. Motif & Médecin'}
                    {step === 2 && '2. Date & Heure'}
                    {step === 3 && '3. Patient (+221)'}
                    {step === 4 && '4. Mode de Paiement'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        s === step
                          ? 'w-6 bg-emerald-500'
                          : s < step
                          ? 'w-2 bg-emerald-600/60'
                          : isDark
                          ? 'w-2 bg-slate-800'
                          : 'w-2 bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="hidden sm:flex items-center justify-between text-xs">
                {[
                  { num: 1, label: 'Service & Médecin' },
                  { num: 2, label: 'Date & Heure' },
                  { num: 3, label: 'Coordonnées (+221)' },
                  { num: 4, label: 'Paiement' },
                ].map((s, idx) => (
                  <React.Fragment key={s.num}>
                    {idx > 0 && (
                      <div className={`h-0.5 w-6 md:w-12 shrink-0 ${isDark ? 'bg-slate-800' : 'bg-slate-300'}`} />
                    )}
                    <button
                      type="button"
                      disabled={s.num >= step}
                      onClick={() => s.num < step && setStep(s.num)}
                      className={`flex items-center gap-2 shrink-0 text-left transition ${
                        s.num < step ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                      }`}
                    >
                      <span
                        className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs transition ${
                          step >= s.num
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : isDark
                            ? 'bg-slate-800 text-slate-500'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {s.num}
                      </span>
                      <span className={step === s.num ? `font-bold ${textPrimary}` : textSecondary}>{s.label}</span>
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {/* STEP 1: SELECT SERVICE & DOCTOR */}
          {step === 1 && currentService && (
            <div className={`rounded-2xl p-5 sm:p-7 border shadow-xl transition space-y-6 ${cardBg}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg font-bold ${textPrimary}`}>1. Choisissez un motif de consultation ou acte</h2>
                  <p className={`text-xs ${textSecondary}`}>Tarifs officiels en Francs CFA (XOF) et praticiens disponibles</p>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-500">
                  {filteredServices.length} prestation(s) trouvée(s)
                </span>
              </div>

              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    aria-label="Rechercher un acte médical"
                    placeholder="Rechercher un acte (ex: Médecine Générale, Échographie, Cardiologie...)"
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    className={`w-full pl-9 pr-4 py-2.5 rounded-xl text-xs sm:text-sm border transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${inputBg}`}
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                  <button
                    type="button"
                    onClick={() => setServiceCategory('all')}
                    className={`px-3 py-1.5 rounded-xl font-semibold transition shrink-0 border ${
                      serviceCategory === 'all'
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                        : `${subBg} ${textSecondary} ${inactiveHover}`
                    }`}
                  >
                    Toutes les spécialités
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setServiceCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl font-semibold transition shrink-0 border ${
                        serviceCategory === cat
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                          : `${subBg} ${textSecondary} ${inactiveHover}`
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="fluid-grid-cards max-h-[min(52dvh,26rem)] overflow-y-auto overscroll-contain pr-1">
                {filteredServices.length > 0 ? (
                  filteredServices.map((svc) => {
                    const isSelected = currentService.id === svc.id;
                    const assignedDocsCount = svc.practitionerIds.length;

                    return (
                      <button
                        type="button"
                        key={svc.id}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedServiceId(svc.id);
                          if (!svc.practitionerIds.includes(selectedPractitionerId)) {
                            setSelectedPractitionerId(svc.practitionerIds[0] || '');
                          }
                        }}
                        className={`p-4 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between ${
                          isSelected
                            ? 'bg-emerald-500/15 border-emerald-500 shadow-md ring-1 ring-emerald-500/50'
                            : `${subBg} hover:border-slate-500/50`
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-emerald-500">{svc.category}</span>
                            <span className={`text-xs flex items-center gap-1 font-mono ${textSecondary}`}>
                              <Clock className="w-3 h-3 text-sky-400" /> {svc.durationMinutes} min
                            </span>
                          </div>
                          <h3 className={`font-bold text-sm mt-1 ${textPrimary}`}>{svc.name}</h3>
                          <p className={`text-xs mt-1 line-clamp-2 ${textSecondary}`}>{svc.description}</p>
                        </div>

                        <div className={`mt-4 pt-3 border-t w-full flex items-center justify-between gap-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                          <div>
                            <span className={`text-sm font-black font-mono ${textPrimary}`}>
                              {svc.priceXOF.toLocaleString('fr-FR')} FCFA
                            </span>
                            <span className={`text-[10px] block ${textSecondary}`}>
                              {assignedDocsCount} praticien(s) habilité(s)
                            </span>
                          </div>
                          {svc.depositRequired && svc.depositAmountXOF > 0 && (
                            <span className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-400 font-medium px-2 py-0.5 rounded border border-amber-500/30">
                              Acompte : {svc.depositAmountXOF.toLocaleString('fr-FR')} FCFA
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className={`col-span-full p-8 rounded-xl border text-center ${subBg}`}>
                    <p className={`text-xs ${textSecondary}`}>Aucune prestation ne correspond à votre recherche.</p>
                  </div>
                )}
              </div>

              {/* Practitioner selection */}
              <div className={`space-y-3 pt-5 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <h3 className={`text-sm font-bold ${textPrimary}`}>
                  Praticien disponible pour « {currentService.name} » :
                </h3>
                <div className="fluid-grid-cards">
                  {(eligiblePractitioners.length > 0 ? eligiblePractitioners : practitioners).map((doc) => {
                    const isDocActive = activePractitioner?.id === doc.id;
                    return (
                      <button
                        type="button"
                        key={doc.id}
                        aria-pressed={isDocActive}
                        onClick={() => setSelectedPractitionerId(doc.id)}
                        className={`p-3.5 rounded-xl border text-left cursor-pointer flex items-center gap-3 transition ${
                          isDocActive
                            ? 'bg-emerald-500/15 border-emerald-500 shadow-sm ring-1 ring-emerald-500/50'
                            : `${subBg} hover:border-slate-500/50`
                        }`}
                      >
                        <SafeAvatar
                          src={doc.avatar}
                          alt={doc.name}
                          className="h-12 w-12 rounded-xl object-cover border border-slate-700/50 shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className={`text-xs font-bold ${textPrimary} truncate`}>
                            {doc.title} {doc.name}
                          </h4>
                          <p className={`text-[11px] ${textSecondary} truncate`}>{doc.specialty}</p>
                          <span className="text-[10px] text-emerald-500 font-medium flex items-center gap-1 mt-0.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {doc.room}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  disabled={!canProceedToStep2}
                  onClick={() => setStep(2)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition"
                >
                  <span>Continuer : Date & Heure</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: DATE & TIME */}
          {step === 2 && currentService && (
            <div className={`rounded-2xl p-5 sm:p-7 border shadow-xl transition space-y-6 ${cardBg}`}>
              <div className="space-y-1">
                <h2 className={`text-lg font-bold ${textPrimary}`}>2. Choisissez votre créneau de rendez-vous</h2>
                <p className={`text-xs ${textSecondary}`}>
                  Fuseau horaire officiel : Africa/Dakar • Durée réservée : {currentService.durationMinutes} min • {availableSlotsCount} créneau(x) libre(s)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-5 space-y-3">
                  <label htmlFor="booking-date" className={`text-xs font-semibold block ${textPrimary}`}>
                    Date du rendez-vous :
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    value={selectedDate}
                    min={todayISO}
                    max={maxDateISO}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className={`w-full rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition border ${inputBg}`}
                  />

                  {closedHoliday && (
                    <div role="alert" className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-500 space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Établissement fermé : {closedHoliday.name}</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        Ce jour férié sénégalais est bloqué automatiquement. Veuillez sélectionner une autre date.
                      </p>
                    </div>
                  )}

                  {!closedHoliday && (!isTenantOpen || !isPractitionerWorking) && (
                    <div role="alert" className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-600 dark:text-amber-400 space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{!isTenantOpen ? 'Cabinet fermé ce jour' : 'Praticien absent ce jour'}</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        {!isTenantOpen
                          ? `${tenant.name} est fermé ce jour-là selon ses horaires d'ouverture.`
                          : `${activePractitioner?.name} ne consulte pas à cette date.`}
                      </p>
                    </div>
                  )}

                  {isFriday && isTenantOpen && !closedHoliday && (
                    <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-600 dark:text-amber-400 space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <Moon className="w-4 h-4 shrink-0" />
                        <span>Pause Prière du Vendredi (Dakar)</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        Les créneaux chevauchant la pause ({tenant.openingHours.fridayPrayerStart || '13:00'} – {tenant.openingHours.fridayPrayerEnd || '15:00'}) sont bloqués automatiquement.
                      </p>
                    </div>
                  )}

                  <div className={`p-3.5 rounded-xl border text-xs space-y-1 ${subBg}`}>
                    <span className="font-semibold text-emerald-500">Contrôle anti-doublon actif :</span>
                    <p className={textSecondary}>
                      Les dates passées, jours fériés du Sénégal, horaires fermés et créneaux déjà réservés (avec calcul de chevauchement de durée) sont désactivés en temps réel.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div>
                    <span className="text-xs font-bold mb-2 text-sky-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Matinée (08h30 - 12h00) :
                    </span>
                    <div className="fluid-grid-slots">
                      {MORNING_SLOTS.map((time) => {
                        const status = slotStatuses[time];
                        const isTimeSelected = selectedTime === time && status?.valid;
                        return (
                          <button
                            type="button"
                            key={time}
                            disabled={!status?.valid}
                            title={status?.valid ? `Créneau libre (${currentService.durationMinutes} min)` : status?.reason}
                            onClick={() => setSelectedTime(time)}
                            className={`py-2 px-2 rounded-xl text-xs font-mono font-medium border transition ${
                              !status?.valid
                                ? isDark
                                  ? 'bg-slate-900/40 border-slate-800/60 text-slate-600 line-through cursor-not-allowed'
                                  : 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                                : isTimeSelected
                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-md font-bold ring-2 ring-emerald-500/30'
                                : `${subBg} hover:border-emerald-500/60 ${textSecondary} ${inactiveHover}`
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-bold mb-2 text-amber-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Après-midi (14h00 - 17h00) :
                    </span>
                    <div className="fluid-grid-slots">
                      {AFTERNOON_SLOTS.map((time) => {
                        const status = slotStatuses[time];
                        const isTimeSelected = selectedTime === time && status?.valid;
                        return (
                          <button
                            type="button"
                            key={time}
                            disabled={!status?.valid}
                            title={status?.valid ? `Créneau libre (${currentService.durationMinutes} min)` : status?.reason}
                            onClick={() => setSelectedTime(time)}
                            className={`py-2 px-2 rounded-xl text-xs font-mono font-medium border transition ${
                              !status?.valid
                                ? isDark
                                  ? 'bg-slate-900/40 border-slate-800/60 text-slate-600 line-through cursor-not-allowed'
                                  : 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                                : isTimeSelected
                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-md font-bold ring-2 ring-emerald-500/30'
                                : `${subBg} hover:border-emerald-500/60 ${textSecondary} ${inactiveHover}`
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {availableSlotsCount === 0 && (
                    <div className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${subBg} ${textSecondary}`}>
                      <span>Aucun créneau disponible ce jour-là.</span>
                      <button
                        type="button"
                        onClick={() => {
                          const baseDate = new Date(`${selectedDate}T12:00:00Z`);
                          baseDate.setUTCDate(baseDate.getUTCDate() + 1);
                          setSelectedDate(getNextAvailableDateISO(tenant, activePractitioner, holidays, baseDate));
                        }}
                        className="text-emerald-500 font-bold hover:underline shrink-0"
                      >
                        Prochaine date disponible
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className={`flex items-center justify-between pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`text-xs px-4 py-2 hover:underline transition ${textSecondary}`}
                >
                  Retour
                </button>
                <button
                  type="button"
                  disabled={!canProceedToStep3}
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition"
                >
                  <span>Continuer : Coordonnées</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CONTACT & OTP */}
          {step === 3 && (
            <div className={`rounded-2xl p-5 sm:p-7 border shadow-xl transition space-y-6 ${cardBg}`}>
              <div className="space-y-1">
                <h2 className={`text-lg font-bold ${textPrimary}`}>3. Coordonnées du patient & Vérification (+221)</h2>
                <p className={`text-xs ${textSecondary}`}>
                  Saisie rapide par numéro mobile sénégalais (+221) — la vérification OTP est simulée en mode démo.
                </p>
              </div>

              <div className="space-y-4 max-w-lg">
                <div>
                  <label htmlFor="patient-name" className={`text-xs font-semibold block mb-1 ${textPrimary}`}>
                    Nom complet du patient <span className="text-rose-500">*</span> :
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    required
                    placeholder="Ex: Moussa Diop, Mariama Sow"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className={`w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition border ${inputBg}`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="patient-phone" className={`text-xs font-semibold ${textPrimary}`}>
                      Numéro de téléphone mobile au Sénégal <span className="text-rose-500">*</span> :
                    </label>
                    {detectedOperator && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${detectedOperator.badge}`}>
                        {detectedOperator.name}
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className={`border rounded-xl px-3 py-2.5 flex items-center text-xs font-mono font-bold text-emerald-500 shrink-0 ${subBg}`}>
                        +221
                      </div>
                      <input
                        id="patient-phone"
                        type="tel"
                        placeholder="77 450 12 34"
                        value={patientPhone}
                        aria-invalid={!phoneIsValid && patientPhone.length > 0}
                        onChange={(e) => handlePhoneChange(e.target.value)}
                        className={`flex-1 min-w-0 rounded-xl px-3 sm:px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 transition border ${inputBg}`}
                      />
                      {!otpVerified && (
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={!phoneIsValid}
                          className="hidden sm:inline-flex px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs transition whitespace-nowrap shadow-sm"
                        >
                          Envoyer OTP (démo)
                        </button>
                      )}
                    </div>
                    {!otpVerified && (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={!phoneIsValid}
                        className="sm:hidden w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs transition shadow-sm"
                      >
                        Envoyer code OTP (démo)
                      </button>
                    )}
                  </div>
                  <p className={`text-[11px] mt-1 ${textSecondary}`}>
                    Numéros mobiles supportés : Orange (77/78), Free (76), Expresso (70), Wave Mobile (75).
                  </p>
                </div>

                {otpSent && !otpVerified && (
                  <div className={`p-4 rounded-xl border space-y-3 animate-fadeIn ${subBg} border-blue-500/50`}>
                    <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1 text-xs">
                      <span className="text-blue-500 dark:text-blue-400 font-semibold flex items-center gap-1.5 truncate">
                        <Smartphone className="w-4 h-4 text-emerald-500 shrink-0" />
                        Simulation OTP pour +221 {cleanPhoneDigits} :
                      </span>
                      <span className="bg-blue-500/15 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded font-mono text-[11px] font-bold self-start xs:self-auto">
                        Code démo : {simulatedOtpCode}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label="Code OTP à 4 chiffres"
                        maxLength={4}
                        placeholder="4829"
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                        className={`w-28 xs:w-32 rounded-xl px-3 py-2 text-center text-lg font-mono tracking-widest focus:outline-none border ${inputBg}`}
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm"
                      >
                        Valider le code
                      </button>
                    </div>
                  </div>
                )}

                {otpVerified && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Numéro {formatSenegalPhone(patientPhone)} vérifié (simulation locale).</span>
                  </div>
                )}

                <div>
                  <label htmlFor="patient-notes" className={`text-xs font-semibold block mb-1 ${textPrimary}`}>
                    Précisions médicales ou motif (Optionnel) :
                  </label>
                  <textarea
                    id="patient-notes"
                    rows={2}
                    maxLength={500}
                    placeholder="Ex: Bilan diabète, douleurs chroniques, premier rendez-vous..."
                    value={patientNotes}
                    onChange={(e) => setPatientNotes(e.target.value)}
                    className={`w-full rounded-xl px-4 py-2 text-xs focus:outline-none transition border ${inputBg}`}
                  />
                </div>
              </div>

              <div className={`flex items-center justify-between pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`text-xs px-4 py-2 hover:underline transition ${textSecondary}`}
                >
                  Retour
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!patientName.trim()) {
                      showToast({
                        type: 'warning',
                        title: 'Nom requis',
                        message: 'Veuillez renseigner le nom complet du patient.',
                      });
                      return;
                    }
                    if (!phoneIsValid) {
                      showToast({
                        type: 'warning',
                        title: 'Numéro mobile invalide',
                        message: 'Saisissez un numéro mobile sénégalais à 9 chiffres.',
                      });
                      return;
                    }
                    setStep(4);
                  }}
                  disabled={!patientName.trim() || !phoneIsValid}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition"
                >
                  <span>Continuer : Mode de Paiement</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: PAYMENT CHOICE */}
          {step === 4 && currentService && (
            <div className={`rounded-2xl p-5 sm:p-7 border shadow-xl transition space-y-6 ${cardBg}`}>
              <div className="space-y-1">
                <h2 className={`text-lg font-bold ${textPrimary}`}>4. Mode de règlement & Acompte</h2>
                <p className={`text-xs ${textSecondary}`}>
                  Paiement flexible adapté au Sénégal : au comptoir ou simulation Mobile Money
                </p>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 text-xs ${subBg}`}>
                <div className={`flex justify-between gap-2 ${textSecondary}`}>
                  <span>Acte sélectionné :</span>
                  <span className={`font-bold text-right ${textPrimary}`}>{currentService.name}</span>
                </div>
                <div className={`flex justify-between gap-2 ${textSecondary}`}>
                  <span>Praticien :</span>
                  <span className={`font-bold text-right ${textPrimary}`}>{activePractitioner?.name}</span>
                </div>
                <div className={`flex justify-between gap-2 ${textSecondary}`}>
                  <span>Créneau :</span>
                  <span className="font-bold text-emerald-500 font-mono text-right">
                    {selectedDate} à {selectedTime} (Dakar)
                  </span>
                </div>
                <div className={`border-t pt-2 flex justify-between text-sm ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <span className={`font-bold ${textPrimary}`}>Tarif total :</span>
                  <span className={`font-black font-mono ${textPrimary}`}>
                    {currentService.priceXOF.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <span className={`text-xs font-semibold block ${textPrimary}`}>Choisissez votre modalité :</span>

                {/* 1. Sur place */}
                <button
                  type="button"
                  aria-pressed={paymentMethod === 'on_site'}
                  onClick={() => setPaymentMethod('on_site')}
                  className={`w-full p-4 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-3 transition ${
                    paymentMethod === 'on_site'
                      ? 'bg-emerald-500/15 border-emerald-500 shadow-sm ring-1 ring-emerald-500/40'
                      : `${subBg} hover:border-slate-500/50`
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <Banknote className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div className="min-w-0">
                      <h4 className={`text-xs font-bold ${textPrimary}`}>Règlement au comptoir (Sur place)</h4>
                      <p className={`text-[11px] ${textSecondary}`}>
                        Payez l'intégralité le jour de votre rendez-vous à l'accueil.
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-mono font-bold shrink-0 ${textSecondary}`}>0 FCFA maintenant</span>
                </button>

                {/* 2. Wave Sénégal */}
                {tenant.paymentMethods.includes('wave') && effectiveDepositAmount > 0 && (
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'wave'}
                    onClick={() => setPaymentMethod('wave')}
                    className={`w-full p-4 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-3 transition ${
                      paymentMethod === 'wave'
                        ? 'bg-sky-500/15 border-sky-500 shadow-sm ring-1 ring-sky-500/40'
                        : `${subBg} hover:border-slate-500/50`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-sky-500/20 text-sky-500 flex items-center justify-center shrink-0">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`text-xs font-bold ${textPrimary}`}>Wave Sénégal (Acompte simulé)</h4>
                          <span className="text-[10px] bg-sky-500/20 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded font-semibold">
                            QR Code & Push
                          </span>
                        </div>
                        <p className={`text-[11px] ${textSecondary}`}>
                          Acompte de confirmation déduit de la facture finale.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-sky-500 shrink-0">
                      {effectiveDepositAmount.toLocaleString('fr-FR')} FCFA
                    </span>
                  </button>
                )}

                {/* 3. Orange Money */}
                {tenant.paymentMethods.includes('orange_money') && effectiveDepositAmount > 0 && (
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'orange_money'}
                    onClick={() => setPaymentMethod('orange_money')}
                    className={`w-full p-4 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-3 transition ${
                      paymentMethod === 'orange_money'
                        ? 'bg-orange-500/15 border-orange-500 shadow-sm ring-1 ring-orange-500/40'
                        : `${subBg} hover:border-slate-500/50`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-orange-500/20 text-orange-500 flex items-center justify-center font-bold text-xs shrink-0">
                        OM
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`text-xs font-bold ${textPrimary}`}>Orange Money Sénégal</h4>
                          <span className="text-[10px] bg-orange-500/20 text-orange-600 dark:text-orange-400 px-1.5 py-0.5 rounded font-semibold">
                            #144#
                          </span>
                        </div>
                        <p className={`text-[11px] ${textSecondary}`}>
                          Validation simulée par push mobile Orange Money.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-orange-500 shrink-0">
                      {effectiveDepositAmount.toLocaleString('fr-FR')} FCFA
                    </span>
                  </button>
                )}

                {/* 4. Free Money */}
                {tenant.paymentMethods.includes('free_money') && effectiveDepositAmount > 0 && (
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'free_money'}
                    onClick={() => setPaymentMethod('free_money')}
                    className={`w-full p-4 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-3 transition ${
                      paymentMethod === 'free_money'
                        ? 'bg-rose-500/15 border-rose-500 shadow-sm ring-1 ring-rose-500/40'
                        : `${subBg} hover:border-slate-500/50`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center font-bold text-xs shrink-0">
                        FM
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`text-xs font-bold ${textPrimary}`}>Free Money Sénégal</h4>
                          <span className="text-[10px] bg-rose-500/20 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded font-semibold">
                            #555#
                          </span>
                        </div>
                        <p className={`text-[11px] ${textSecondary}`}>
                          Paiement mobile sécurisé (simulation démo).
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-rose-500 shrink-0">
                      {effectiveDepositAmount.toLocaleString('fr-FR')} FCFA
                    </span>
                  </button>
                )}

                {effectiveDepositAmount === 0 && (
                  <p className={`text-xs italic ${textSecondary}`}>
                    Aucun acompte en ligne n'est exigé pour cet acte : le règlement se fait directement au comptoir.
                  </p>
                )}
              </div>

              <div className={`flex items-center justify-between pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className={`text-xs px-4 py-2 hover:underline transition ${textSecondary}`}
                >
                  Retour
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleTriggerBookingConfirmation}
                  className="px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-xl shadow-emerald-900/40 transition"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {paymentMethod === 'on_site' || effectiveDepositAmount === 0
                      ? 'Confirmer le rendez-vous'
                      : `Régler l'acompte (${effectiveDepositAmount.toLocaleString('fr-FR')} FCFA)`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: CONFIRMATION TICKET */}
          {step === 5 && createdAppointment && currentService && (
            <div className={`rounded-2xl p-6 sm:p-8 space-y-6 text-center animate-fadeIn border shadow-xl ${cardBg}`}>
              <div className="h-16 w-16 bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 rounded-2xl mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                  Rendez-vous Confirmé avec Succès
                </span>
                <h2 className={`text-2xl font-black ${textPrimary}`}>Dalal ak Jàmm, votre rendez-vous est réservé !</h2>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className={`text-xs ${textSecondary}`}>Référence du dossier :</span>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="inline-flex items-center gap-1 font-mono font-bold text-sm bg-emerald-500/10 text-emerald-500 px-2.5 py-0.5 rounded border border-emerald-500/30 hover:bg-emerald-500/20 transition"
                    title="Copier la référence"
                  >
                    <span>{createdAppointment.reference}</span>
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {copiedRef && <span className="text-[10px] text-emerald-500 font-bold">Copié !</span>}
                </div>
              </div>

              <div className={`max-w-md mx-auto border-2 border-dashed rounded-2xl p-5 text-left space-y-4 relative ${subBg} ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>
                <div className={`flex justify-between items-start border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <div>
                    <span className={`text-[10px] uppercase font-bold tracking-wider ${textSecondary}`}>Établissement</span>
                    <h4 className={`font-black text-sm ${textPrimary}`}>{tenant.name}</h4>
                    <p className={`text-[11px] ${textSecondary}`}>{tenant.address}, {tenant.city}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <SafeAvatar
                      src={tenant.logo}
                      alt={tenant.name}
                      className="w-10 h-10 rounded-xl object-cover border border-emerald-500/30"
                      fallbackClassName="bg-emerald-500/15 text-emerald-500 text-xs font-bold"
                    />
                    <span className="text-[9px] font-mono text-emerald-500 font-bold">BILLET DÉMO</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className={`block text-[10px] font-semibold ${textSecondary}`}>Patient</span>
                    <span className={`font-bold ${textPrimary}`}>{createdAppointment.patientName}</span>
                    <div className="text-[11px] font-mono text-emerald-500 font-bold">{createdAppointment.patientPhone}</div>
                  </div>

                  <div>
                    <span className={`block text-[10px] font-semibold ${textSecondary}`}>Praticien</span>
                    <span className={`font-bold ${textPrimary}`}>{activePractitioner?.name}</span>
                    <div className={`text-[11px] ${textSecondary}`}>{activePractitioner?.room}</div>
                  </div>

                  <div>
                    <span className={`block text-[10px] font-semibold ${textSecondary}`}>Acte / Prestation</span>
                    <span className={`font-bold ${textPrimary}`}>{currentService.name}</span>
                    <div className={`text-[11px] ${textSecondary}`}>{currentService.durationMinutes} minutes</div>
                  </div>

                  <div>
                    <span className={`block text-[10px] font-semibold ${textSecondary}`}>Date & Heure</span>
                    <span className="font-bold text-emerald-500 font-mono text-xs">
                      {createdAppointment.date} à {createdAppointment.timeSlot}
                    </span>
                  </div>
                </div>

                <div className={`pt-3 border-t flex justify-between items-center text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <div>
                    <span className={`text-[10px] block ${textSecondary}`}>Statut Paiement :</span>
                    <span className="font-bold text-emerald-500 font-mono">
                      {createdAppointment.paymentStatus === 'deposit_paid'
                        ? `Acompte simulé (${createdAppointment.depositPaidXOF.toLocaleString('fr-FR')} FCFA)`
                        : 'À régler sur place'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] block ${textSecondary}`}>Solde restant :</span>
                    <span className="font-black font-mono">
                      {(createdAppointment.amountXOF - createdAppointment.depositPaidXOF).toLocaleString('fr-FR')} FCFA
                    </span>
                  </div>
                </div>
              </div>

              <div className={`max-w-md mx-auto border rounded-xl p-4 text-left space-y-2 ${
                isDark ? 'bg-emerald-950/40 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'
              }`}>
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <MessageSquare className="w-4 h-4" />
                  <span>Aperçu de la notification WhatsApp (Bilingue FR / Wolof) :</span>
                </div>
                <p className={`text-xs italic p-3 rounded-xl border leading-relaxed ${
                  isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                }`}>
                  « Bonjour {createdAppointment.patientName}, votre rendez-vous pour {currentService.name} avec {activePractitioner?.name} à {tenant.name} est confirmé pour le {createdAppointment.date} à {createdAppointment.timeSlot}. Réf: {createdAppointment.reference}. Fàttali : bu amee lu la xawa téye, wooteel ci {tenant.phone}. »
                </p>
              </div>

              <div className="pt-2 flex flex-wrap justify-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                    showToast({
                      type: 'success',
                      title: 'Billet prêt pour impression',
                      message: "Dialogue d'impression du récépissé déclenché.",
                    });
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Imprimer le Billet</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    showToast({
                      type: 'whatsapp',
                      title: 'Simulation partage WhatsApp',
                      message: `Récépissé prêt pour ${createdAppointment.patientPhone} (aucun envoi réel en démo).`,
                    });
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Partager sur WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    showToast({
                      type: 'info',
                      title: 'Rappel calendrier',
                      message: `Pensez au ${createdAppointment.date} à ${createdAppointment.timeSlot} (heure de Dakar).`,
                    });
                  }}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${subBg} ${textPrimary}`}
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Ajouter à mon agenda</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setPatientName('');
                    setPatientNotes('');
                    setOtpSent(false);
                    setOtpVerified(false);
                    setEnteredOtp('');
                    setCreatedAppointment(null);
                  }}
                  className={`px-5 py-2.5 rounded-xl border text-xs font-semibold transition ${subBg} ${textSecondary} ${inactiveHover}`}
                >
                  Prendre un autre rendez-vous
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* SIMULATED MOBILE MONEY CHECKOUT MODAL */}
      {showPaymentModal && currentService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !simulatedPaymentPending) {
              setShowPaymentModal(false);
            }
          }}
        >
          <div className={`max-w-md w-full fluid-modal-shell rounded-2xl p-[var(--space-card)] border shadow-2xl space-y-5 ${
            isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-700/40">
              <div className="flex items-center gap-2">
                <Smartphone
                  className={`w-5 h-5 ${
                    paymentMethod === 'wave'
                      ? 'text-sky-500'
                      : paymentMethod === 'free_money'
                      ? 'text-rose-500'
                      : 'text-orange-500'
                  }`}
                />
                <h3 id="payment-modal-title" className="font-bold text-sm">
                  {paymentMethod === 'wave' && 'Wave Sénégal (Simulation démo)'}
                  {paymentMethod === 'orange_money' && 'Orange Money #144# (Simulation démo)'}
                  {paymentMethod === 'free_money' && 'Free Money #555# (Simulation démo)'}
                </h3>
              </div>
              <button
                type="button"
                disabled={simulatedPaymentPending}
                onClick={() => setShowPaymentModal(false)}
                aria-label="Fermer la fenêtre de paiement"
                className={`p-1 rounded-lg ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center space-y-2">
              <span className={`text-xs ${textSecondary}`}>Montant de l'acompte de réservation :</span>
              <p className="text-2xl font-black font-mono text-emerald-500">
                {effectiveDepositAmount.toLocaleString('fr-FR')} FCFA
              </p>
              <p className={`text-[11px] ${textSecondary}`}>
                Bénéficiaire : <strong>{tenant.name}</strong> • Aucun débit réel en mode démonstration
              </p>
            </div>

            <div className={`p-4 rounded-xl border flex flex-col items-center justify-center space-y-3 ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="w-32 h-32 bg-white p-2 rounded-xl border shadow flex flex-col items-center justify-center">
                <QrCode className="w-24 h-24 text-slate-900" />
                <span className="text-[9px] font-mono text-slate-700 font-bold uppercase mt-0.5">
                  QR de Démo
                </span>
              </div>
              <p className={`text-[11px] text-center max-w-xs ${textSecondary}`}>
                Simulation locale pour le numéro {formatSenegalPhone(patientPhone)}. En production, le paiement est validé par webhook serveur signé.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={simulatedPaymentPending}
                onClick={() => setShowPaymentModal(false)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={simulatedPaymentPending}
                onClick={handleSimulatePaymentSuccess}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg transition flex items-center gap-2"
              >
                {simulatedPaymentPending ? (
                  <>
                    <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Validation simulée...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Simuler validation réussie</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
