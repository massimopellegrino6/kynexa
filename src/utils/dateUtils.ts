import {Language} from '../types/kynexa';

export const getCurrentIsoDate = (): string => {
  return new Date().toISOString().slice(0, 10);
};

export const getCurrentIsoTimestamp = (): string => {
  return new Date().toISOString();
};

export const addDaysToIsoDate = (baseIsoDate: string, days: number): string => {
  const datePart = baseIsoDate.slice(0, 10);
  const parsed = new Date(`${datePart}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    now.setUTCDate(now.getUTCDate() + days);
    return now.toISOString().slice(0, 10);
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
};

export const isIsoDateExpired = (
  expiresAt: string,
  referenceIsoDate: string = getCurrentIsoDate()
): boolean => {
  if (!expiresAt) return true;
  const exp = expiresAt.slice(0, 10);
  const ref = referenceIsoDate.slice(0, 10);
  return exp < ref;
};

export const isDemandActive = (
  status: string,
  expiresAt: string,
  referenceIsoDate: string = getCurrentIsoDate()
): boolean => {
  return status === 'active' && !isIsoDateExpired(expiresAt, referenceIsoDate);
};

export const formatLocalDate = (isoDate: string, language: Language): string => {
  if (!isoDate) return '';
  const datePart = isoDate.slice(0, 10);
  const parsed = new Date(`${datePart}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(language === 'it' ? 'it-IT' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
};
