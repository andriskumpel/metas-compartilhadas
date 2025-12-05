import { toZonedTime, fromZonedTime } from 'date-fns-tz';

export const TIMEZONE = 'America/Sao_Paulo';

/**
 * Converte uma data UTC para o timezone de São Paulo
 */
export function toSaoPauloTime(date: Date): Date {
  return toZonedTime(date, TIMEZONE);
}

/**
 * Converte uma data do timezone de São Paulo para UTC
 */
export function fromSaoPauloTime(date: Date): Date {
  return fromZonedTime(date, TIMEZONE);
}

/**
 * Retorna a data/hora atual no timezone de São Paulo
 */
export function nowInSaoPaulo(): Date {
  return toZonedTime(new Date(), TIMEZONE);
}

/**
 * Retorna o início do dia atual no timezone de São Paulo
 */
export function startOfDayInSaoPaulo(date?: Date): Date {
  const targetDate = date || new Date();
  const spTime = toZonedTime(targetDate, TIMEZONE);
  spTime.setHours(0, 0, 0, 0);
  return spTime;
}
