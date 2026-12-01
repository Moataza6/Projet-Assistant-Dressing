import axios from 'axios';
import { HolidayItem } from '../types/dressing';

const FALLBACK_HOLIDAYS_2026: HolidayItem[] = [
  { date: '2026-01-01', localName: 'Jour de l’an', name: "New Year's Day" },
  { date: '2026-04-06', localName: 'Lundi de Pâques', name: 'Easter Monday" ' },
  { date: '2026-05-01', localName: 'Fête du Travail', name: 'Labour Day' },
  { date: '2026-05-08', localName: 'Victoire 1945', name: 'Victory in Europe Day' },
  { date: '2026-05-14', localName: 'Ascension', name: 'Ascension Day' },
  { date: '2026-05-25', localName: 'Lundi de Pentecôte', name: 'Whit Monday' },
  { date: '2026-07-14', localName: 'Fête nationale', name: 'Bastille Day' },
  { date: '2026-08-15', localName: 'Assomption', name: 'Assumption Day' },
  { date: '2026-11-01', localName: 'Toussaint', name: "All Saints' Day" },
  { date: '2026-11-11', localName: 'Armistice 1918', name: 'Armistice Day' },
  { date: '2026-12-25', localName: 'Jour de Noël', name: 'Christmas Day' }
];

export async function fetchPublicHolidays(year = 2026, countryCode = 'FR'): Promise<HolidayItem[]> {
  try {
    const res = await axios.get<HolidayItem[]>(
      `https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`,
      { timeout: 8000 }
    );
    return Array.isArray(res.data) ? res.data : FALLBACK_HOLIDAYS_2026;
  } catch {
    return FALLBACK_HOLIDAYS_2026;
  }
}

export function suggestOccasionForHoliday(holiday: HolidayItem): {
  label: 'Week-end prolongé' | 'Soirée / Fête';
  reason: string;
} {
  const day = new Date(holiday.date).getDay();
  if (day === 1 || day === 4 || day === 5) {
    return {
      label: 'Week-end prolongé',
      reason: `${holiday.localName} tombe un ${day === 1 ? 'lundi' : day === 4 ? 'jeudi (pont possible)' : 'vendredi'} : idéal pour préparer une tenue détente ou valise.`
    };
  }
  return {
    label: 'Soirée / Fête',
    reason: `${holiday.localName} : prévoyez une tenue habillée ou festive.`
  };
}
