export const SALON_RULES = {
  timezone: 'Africa/Johannesburg',
  openHour: 9,
  closeHour: 21,
  slotMinutes: 30,
  maxBookingsPerDay: 12,
  maxAdvanceDays: 30,
  cancellationNoticeHours: 24,
  depositRate: 0.3,
  closedDayOfWeek: 0, // Sunday
};

export function getSastNow(): Date {
  const sastString = new Date().toLocaleString('en-US', { timeZone: SALON_RULES.timezone });
  return new Date(sastString);
}

export function formatSastDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function validateBookingDate(dateStr: string): { valid: boolean; reason?: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = getSastNow();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const maxDate = new Date(todayStart);
  maxDate.setDate(todayStart.getDate() + SALON_RULES.maxAdvanceDays);

  if (target < todayStart) return { valid: false, reason: 'Cannot book dates in the past.' };
  if (target > maxDate) return { valid: false, reason: 'Bookings are only open up to 30 days ahead.' };
  if (target.getDay() === SALON_RULES.closedDayOfWeek) return { valid: false, reason: 'The Beauty Vault is closed on Sundays.' };
  return { valid: true };
}

export function generateTimeSlots(durationMins: number = 30): string[] {
  const slots: string[] = [];
  const startMins = SALON_RULES.openHour * 60;
  const closeMins = SALON_RULES.closeHour * 60;
  for (let m = startMins; m + durationMins <= closeMins; m += SALON_RULES.slotMinutes) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

export function calculateDepositZar(total: number): number {
  return Math.round(total * SALON_RULES.depositRate * 100) / 100;
}

export function generateReference(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export function canCancelOrReschedule(dateStr: string, timeStr: string): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const appt = new Date(y, m - 1, d, hh, mm, 0);
  const diffHours = (appt.getTime() - getSastNow().getTime()) / (1000 * 60 * 60);
  return diffHours >= SALON_RULES.cancellationNoticeHours;
}
