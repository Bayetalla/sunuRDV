import { Appointment, Holiday, MedicalService, Practitioner, Tenant } from '../types';

export const SENEGAL_TIMEZONE = 'Africa/Dakar';

const FRENCH_DAY_TO_ISO: Record<string, number> = {
  lundi: 1,
  mardi: 2,
  mercredi: 3,
  jeudi: 4,
  vendredi: 5,
  samedi: 6,
  dimanche: 7,
};

/**
 * Retourne la date courante au Sénégal (YYYY-MM-DD) sans décalage UTC.
 */
export function getTodayDakarISO(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: SENEGAL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

/**
 * Retourne la date et l'heure courantes au Sénégal (YYYY-MM-DD HH:mm).
 */
export function getNowDakarTimestamp(now: Date = new Date()): string {
  const datePart = getTodayDakarISO(now);
  const timePart = new Intl.DateTimeFormat('fr-FR', {
    timeZone: SENEGAL_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  return `${datePart} ${timePart}`;
}

/**
 * Retourne la prochaine date ISO (>= today) où un établissement/praticien est ouvert.
 */
export function getNextAvailableDateISO(
  tenant: Tenant | undefined,
  practitioner: Practitioner | undefined,
  holidays: Holiday[],
  fromDate: Date = new Date()
): string {
  const start = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate(), 12, 0, 0));
  for (let offset = 0; offset < 30; offset++) {
    const candidate = new Date(start.getTime() + offset * 86400000);
    const iso = getTodayDakarISO(candidate);
    const holiday = findClosedHolidayForDate(iso, holidays);
    if (holiday) continue;
    if (tenant && !isTenantOpenOnDate(tenant, iso)) continue;
    if (practitioner && !isPractitionerAvailableOnDate(practitioner, iso)) continue;
    return iso;
  }
  return getTodayDakarISO(fromDate);
}

/**
 * Retourne le jour ISO de la semaine (1=Lundi..7=Dimanche) d'une date YYYY-MM-DD
 * sans risque de décalage lié au fuseau horaire du navigateur.
 */
export function getIsoWeekdayFromISO(dateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return -1;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const jsDay = dt.getUTCDay(); // 0=Dimanche..6=Samedi
  return jsDay === 0 ? 7 : jsDay;
}

/**
 * Indique si la date ISO donnée est antérieure à aujourd'hui à Dakar.
 */
export function isPastDateDakar(dateStr: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
  return dateStr < getTodayDakarISO(now);
}

/**
 * Convertit un horaire HH:mm en minutes depuis minuit.
 */
export function timeToMinutes(timeStr: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return -1;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return -1;
  return hours * 60 + minutes;
}

/**
 * Retourne l'heure courante à Dakar en minutes depuis minuit.
 */
export function getCurrentMinutesDakar(now: Date = new Date()): number {
  const timePart = new Intl.DateTimeFormat('en-GB', {
    timeZone: SENEGAL_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  return timeToMinutes(timePart);
}

/**
 * Vérifie si un créneau horaire est déjà passé aujourd'hui à Dakar.
 */
export function isPastSlotDakar(dateStr: string, timeStr: string, now: Date = new Date()): boolean {
  const today = getTodayDakarISO(now);
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  const slotMinutes = timeToMinutes(timeStr);
  if (slotMinutes < 0) return true;
  return slotMinutes <= getCurrentMinutesDakar(now);
}

/**
 * Recherche si une date correspond à un jour férié sénégalais fermé.
 */
export function findClosedHolidayForDate(dateStr: string, holidays: Holiday[]): Holiday | undefined {
  return holidays.find((h) => h.date === dateStr && !h.isOpen);
}

/**
 * Vérifie si l'établissement est ouvert ce jour-là selon ses horaires déclarés.
 */
export function isTenantOpenOnDate(tenant: Tenant | undefined, dateStr: string): boolean {
  if (!tenant) return false;
  const isoDay = getIsoWeekdayFromISO(dateStr);
  if (isoDay < 0) return false;
  const configuredDays = tenant.openingHours?.days;
  if (!Array.isArray(configuredDays) || configuredDays.length === 0) return true;
  return configuredDays.some((d) => FRENCH_DAY_TO_ISO[d.trim().toLowerCase()] === isoDay);
}

/**
 * Vérifie si un créneau chevauche la pause prière du vendredi (13:00–15:00 par défaut).
 */
export function overlapsFridayPrayerPause(
  dateStr: string,
  timeStr: string,
  durationMinutes: number,
  tenant?: Tenant
): boolean {
  if (getIsoWeekdayFromISO(dateStr) !== 5) return false;
  const pauseStartStr = tenant?.openingHours?.fridayPrayerStart ?? '13:00';
  const pauseEndStr = tenant?.openingHours?.fridayPrayerEnd ?? '15:00';
  const pauseStart = timeToMinutes(pauseStartStr);
  const pauseEnd = timeToMinutes(pauseEndStr);
  const start = timeToMinutes(timeStr);
  if (start < 0 || pauseStart < 0 || pauseEnd < 0) return false;
  const end = start + Math.max(durationMinutes, 15);
  return start < pauseEnd && end > pauseStart;
}

/**
 * Vérifie si un créneau est en dehors des horaires d'ouverture ou chevauche la pause déjeuner.
 */
export function isWithinOpeningHours(
  timeStr: string,
  durationMinutes: number,
  tenant: Tenant | undefined
): { ok: boolean; reason?: string } {
  if (!tenant?.openingHours) return { ok: true };
  const start = timeToMinutes(timeStr);
  if (start < 0) return { ok: false, reason: 'Horaire invalide.' };
  const end = start + Math.max(durationMinutes, 15);
  const openStart = timeToMinutes(tenant.openingHours.start);
  const openEnd = timeToMinutes(tenant.openingHours.end);
  if (openStart >= 0 && openEnd >= 0 && (start < openStart || end > openEnd)) {
    return {
      ok: false,
      reason: `Hors horaires d'ouverture (${tenant.openingHours.start} – ${tenant.openingHours.end}).`,
    };
  }
  return { ok: true };
}

/**
 * Vérifie si un praticien consulte le jour correspondant à la date ISO.
 * Supporte la convention ISO 1=Lundi..7=Dimanche (et tolère 0=Dimanche).
 */
export function isPractitionerAvailableOnDate(
  practitioner: Practitioner | undefined,
  dateStr: string
): boolean {
  if (!practitioner) return false;
  const isoDay = getIsoWeekdayFromISO(dateStr);
  if (isoDay < 0) return false;
  if (!Array.isArray(practitioner.availableDays) || practitioner.availableDays.length === 0) {
    return isoDay >= 1 && isoDay <= 6;
  }
  return practitioner.availableDays.includes(isoDay) || (isoDay === 7 && practitioner.availableDays.includes(0));
}

const INACTIVE_STATUSES = new Set(['cancelled', 'no_show']);

/**
 * Récupère la durée en minutes d'un rendez-vous depuis le catalogue des prestations.
 */
export function getAppointmentDuration(apt: Appointment, services: MedicalService[]): number {
  const svc = services.find((s) => s.id === apt.serviceId);
  return Math.max(svc?.durationMinutes || 30, 15);
}

/**
 * Détecte tout conflit ou chevauchement horaire avec les rendez-vous existants du même praticien.
 */
export function findAppointmentConflict(params: {
  appointments: Appointment[];
  services: MedicalService[];
  tenantId: string;
  practitionerId: string;
  date: string;
  timeSlot: string;
  durationMinutes: number;
  excludeAppointmentId?: string;
}): Appointment | undefined {
  const {
    appointments,
    services,
    tenantId,
    practitionerId,
    date,
    timeSlot,
    durationMinutes,
    excludeAppointmentId,
  } = params;
  const start = timeToMinutes(timeSlot);
  if (start < 0) return undefined;
  const end = start + Math.max(durationMinutes, 15);

  return appointments.find((apt) => {
    if (apt.id === excludeAppointmentId) return false;
    if (apt.tenantId !== tenantId) return false;
    if (apt.practitionerId !== practitionerId) return false;
    if (apt.date !== date) return false;
    if (INACTIVE_STATUSES.has(apt.status)) return false;
    const aptStart = timeToMinutes(apt.timeSlot);
    if (aptStart < 0) return false;
    const aptEnd = aptStart + getAppointmentDuration(apt, services);
    return start < aptEnd && end > aptStart;
  });
}

/**
 * Valide complètement un créneau de rendez-vous (date, férié, horaires, vendredi, conflit/chevauchement).
 */
export function validateBookingSlot(params: {
  date: string;
  timeSlot: string;
  durationMinutes: number;
  tenant: Tenant | undefined;
  practitioner: Practitioner | undefined;
  appointments: Appointment[];
  services: MedicalService[];
  holidays: Holiday[];
  excludeAppointmentId?: string;
  allowPastToday?: boolean;
  now?: Date;
}): { valid: boolean; reason?: string } {
  const {
    date,
    timeSlot,
    durationMinutes,
    tenant,
    practitioner,
    appointments,
    services,
    holidays,
    excludeAppointmentId,
    allowPastToday = false,
    now = new Date(),
  } = params;

  if (!tenant) return { valid: false, reason: 'Établissement introuvable.' };
  if (!practitioner) return { valid: false, reason: 'Aucun praticien sélectionné.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { valid: false, reason: 'Date invalide.' };
  if (isPastDateDakar(date, now)) {
    return { valid: false, reason: 'Impossible de réserver sur une date passée.' };
  }
  const holiday = findClosedHolidayForDate(date, holidays);
  if (holiday) {
    return { valid: false, reason: `Établissement fermé : ${holiday.name}.` };
  }
  if (!isTenantOpenOnDate(tenant, date)) {
    return { valid: false, reason: `${tenant.name} est fermé ce jour-là.` };
  }
  if (!isPractitionerAvailableOnDate(practitioner, date)) {
    return { valid: false, reason: `${practitioner.name} ne consulte pas ce jour-là.` };
  }
  const startMin = timeToMinutes(timeSlot);
  if (startMin < 0) return { valid: false, reason: 'Horaire de rendez-vous invalide.' };
  const hoursCheck = isWithinOpeningHours(timeSlot, durationMinutes, tenant);
  if (!hoursCheck.ok) {
    return { valid: false, reason: hoursCheck.reason };
  }
  if (!allowPastToday && isPastSlotDakar(date, timeSlot, now)) {
    return { valid: false, reason: 'Ce créneau horaire est déjà passé.' };
  }
  if (overlapsFridayPrayerPause(date, timeSlot, durationMinutes, tenant)) {
    return {
      valid: false,
      reason: `Pause prière du vendredi (${tenant.openingHours.fridayPrayerStart || '13:00'} – ${tenant.openingHours.fridayPrayerEnd || '15:00'}).`,
    };
  }
  const conflict = findAppointmentConflict({
    appointments,
    services,
    tenantId: tenant.id,
    practitionerId: practitioner.id,
    date,
    timeSlot,
    durationMinutes,
    excludeAppointmentId,
  });
  if (conflict) {
    const conflictDur = getAppointmentDuration(conflict, services);
    return {
      valid: false,
      reason: `Créneau en conflit avec le RDV ${conflict.reference} (${conflict.timeSlot}, ${conflictDur} min).`,
    };
  }
  return { valid: true };
}

/**
 * Nettoie les chiffres d'un numéro de téléphone sénégalais (sans préfixe +221).
 */
export function normalizeSenegalPhoneDigits(input: string): string {
  const digitsOnly = input.replace(/\D/g, '');
  if (digitsOnly.startsWith('00221')) return digitsOnly.slice(5, 14);
  if (digitsOnly.startsWith('221') && digitsOnly.length >= 12) return digitsOnly.slice(3, 12);
  return digitsOnly.slice(0, 9);
}

/**
 * Valide un numéro mobile (70, 75, 76, 77, 78) ou fixe (33) sénégalais à 9 chiffres.
 */
export function isValidSenegalPhone(input: string, allowLandline = true): boolean {
  const digits = normalizeSenegalPhoneDigits(input);
  if (digits.length !== 9) return false;
  const mobileRegex = /^(70|75|76|77|78)\d{7}$/;
  const landlineRegex = /^33\d{7}$/;
  return mobileRegex.test(digits) || (allowLandline && landlineRegex.test(digits));
}

/**
 * Formate un numéro sénégalais au standard "+221 77 450 12 34".
 */
export function formatSenegalPhone(input: string): string {
  const digits = normalizeSenegalPhoneDigits(input);
  if (!digits) return '';
  if (digits.length !== 9) return input.trim();
  return `+221 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
}

/**
 * Nettoie une valeur destinée à un lien tel:.
 */
export function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^+\d]/g, '');
  return `tel:${cleaned}`;
}

/**
 * Validation simple d'adresse email.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/**
 * Génère un slug URL propre sans accents ni tirets en bordure.
 */
export function slugify(input: string, fallback = 'clinique'): string {
  const base = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || fallback;
}

/**
 * Valide qu'une URL d'image est sûre (https, http ou chemin relatif /).
 */
export function getSafeImageUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Protège une cellule CSV contre l'injection de formules dans Excel/LibreOffice
 * et échappe correctement les guillemets et retours ligne.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  let str = value == null ? '' : String(value);
  str = str.replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Extrait des initiales propres (2 lettres max) pour un avatar de secours.
 */
export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Dr\.?|Pr\.?|Mme|M\.)\s+/i, '')
    .trim();
  if (!cleaned) return 'SR';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Génère une référence de rendez-vous unique au format SunuRDV.
 */
export function generateAppointmentReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      suffix += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `SN-RDV-${suffix}`;
}

/**
 * Lit une donnée JSON depuis localStorage de manière sécurisée.
 */
export function readStoredJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

/**
 * Écrit une donnée JSON dans localStorage sans bloquer si le quota est atteint.
 */
export function writeStoredJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage indisponible ou plein : on continue en mémoire
  }
}
