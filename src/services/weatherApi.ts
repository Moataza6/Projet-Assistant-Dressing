import axios from 'axios';
import { WeatherData } from '../types/dressing';

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Ciel dégagé et lumineux';
  if (code <= 3) return 'Passages nuageux doux';
  if (code <= 48) return 'Brume ou brouillard matinal';
  if (code <= 67) return 'Averses et pluie fine';
  if (code <= 77) return 'Chutes de neige';
  if (code <= 82) return 'Pluies soutenues';
  return 'Temps orageux';
}

export function isRainyWeatherCode(code: number, precipitation: number): boolean {
  return precipitation > 0.2 || (code >= 51 && code <= 99);
}

export async function searchCitySuggestions(
  query: string
): Promise<Array<{ name: string; country?: string; latitude: number; longitude: number }>> {
  if (query.trim().length < 2) return [];
  try {
    const res = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
      params: { name: query.trim(), count: 5, language: 'fr', format: 'json' },
      timeout: 6000
    });
    const results = Array.isArray(res.data?.results) ? res.data.results : [];
    return results.map((r: { name: string; country?: string; country_code?: string; latitude: number; longitude: number }) => ({
      name: `${r.name}${r.country_code ? ` (${r.country_code})` : ''}`,
      country: r.country,
      latitude: r.latitude,
      longitude: r.longitude
    }));
  } catch {
    return [];
  }
}

export async function searchCityCoordinates(
  cityName: string
): Promise<{ name: string; latitude: number; longitude: number } | null> {
  try {
    const res = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
      params: { name: cityName, count: 1, language: 'fr', format: 'json' },
      timeout: 8000
    });
    const first = res.data?.results?.[0];
    if (!first) return null;
    return {
      name: `${first.name}${first.country_code ? ` (${first.country_code})` : ''}`,
      latitude: first.latitude,
      longitude: first.longitude
    };
  } catch {
    return null;
  }
}

export async function fetchWeather(
  city: string,
  latitude: number,
  longitude: number
): Promise<WeatherData> {
  try {
    const res = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude,
        longitude,
        current: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum',
        timezone: 'auto',
        forecast_days: 7
      },
      timeout: 8000
    });

    const current = res.data?.current ?? {};
    const daily = res.data?.daily ?? {};
    const dates: string[] = daily.time ?? [];

    return {
      city,
      temperature: Math.round(current.temperature_2m ?? 9),
      apparentTemperature: Math.round(current.apparent_temperature ?? 7),
      humidity: Math.round(current.relative_humidity_2m ?? 75),
      precipitation: Number(current.precipitation ?? 0),
      weatherCode: Number(current.weather_code ?? 61),
      description: describeWeatherCode(Number(current.weather_code ?? 61)),
      dailyForecast: dates.map((d, idx) => ({
        date: d,
        tempMax: Math.round(daily.temperature_2m_max?.[idx] ?? 12),
        tempMin: Math.round(daily.temperature_2m_min?.[idx] ?? 5),
        precipitationSum: Number(daily.precipitation_sum?.[idx] ?? 0),
        weatherCode: Number(daily.weather_code?.[idx] ?? 3)
      }))
    };
  } catch {
    return {
      city,
      temperature: 9,
      apparentTemperature: 7,
      humidity: 82,
      precipitation: 1.4,
      weatherCode: 61,
      description: 'Matinée fraîche et averses éparses (mode hors-ligne)',
      dailyForecast: [
        { date: '2026-12-01', tempMax: 10, tempMin: 5, precipitationSum: 2.1, weatherCode: 61 },
        { date: '2026-12-02', tempMax: 11, tempMin: 4, precipitationSum: 0, weatherCode: 2 },
        { date: '2026-12-03', tempMax: 9, tempMin: 3, precipitationSum: 0.8, weatherCode: 53 },
        { date: '2026-12-04', tempMax: 13, tempMin: 6, precipitationSum: 0, weatherCode: 1 },
        { date: '2026-12-05', tempMax: 14, tempMin: 7, precipitationSum: 0, weatherCode: 0 }
      ]
    };
  }
}
