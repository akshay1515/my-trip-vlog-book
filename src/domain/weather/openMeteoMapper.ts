import type { StopWeatherSnapshot } from '../../data/weatherStopsData.ts';

export interface WeatherCoordinateTarget {
  readonly id: string;
  readonly lat: number;
  readonly lon: number;
}

interface RawOpenMeteoEntry {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
    is_day?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    uv_index_max?: number[];
    wind_speed_10m_max?: number[];
    sunrise?: string[];
    sunset?: string[];
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    apparent_temperature?: number[];
    weather_code?: number[];
    wind_speed_10m?: number[];
    is_day?: number[];
  };
}

export function buildOpenMeteoMultiStopUrl(
  targets: ReadonlyArray<WeatherCoordinateTarget>,
  forecastDays = 7,
): string {
  const lats = targets.map((s) => s.lat).join(',');
  const lons = targets.map((s) => s.lon).join(',');
  return (
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lats}&longitude=${lons}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day` +
    `&hourly=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max,sunrise,sunset` +
    `&timezone=Asia%2FKolkata&forecast_days=${forecastDays}`
  );
}

/** Maps Open-Meteo multi-location JSON array into normalized domain StopWeatherSnapshot records. */
export function mapOpenMeteoStopsResponse(
  rawPayload: unknown,
  targets: ReadonlyArray<WeatherCoordinateTarget>,
): Record<string, StopWeatherSnapshot> {
  const list = (Array.isArray(rawPayload) ? rawPayload : [rawPayload]) as RawOpenMeteoEntry[];
  const stops: Record<string, StopWeatherSnapshot> = {};

  for (let i = 0; i < targets.length; i++) {
    const meta = targets[i];
    const entry = list[i];
    if (!entry) continue;

    const cur = entry.current ?? {};
    const d = entry.daily ?? {};
    const hr = entry.hourly ?? {};
    const dates = Array.isArray(d.time) ? d.time : [];
    const hourTimes = Array.isArray(hr.time) ? hr.time : [];

    stops[meta.id] = {
      stopId: meta.id,
      current: {
        time: cur.time ?? new Date().toISOString(),
        temperature: Number(cur.temperature_2m ?? 0),
        apparentTemperature: Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
        humidity: Number(cur.relative_humidity_2m ?? 0),
        weatherCode: Number(cur.weather_code ?? 0),
        windSpeed: Number(cur.wind_speed_10m ?? 0),
        windDirection: typeof cur.wind_direction_10m === 'number' ? cur.wind_direction_10m : undefined,
        windGusts: typeof cur.wind_gusts_10m === 'number' ? cur.wind_gusts_10m : undefined,
        isDay: cur.is_day !== 0,
        liveProvider: 'openmeteo',
      },
      daily: dates.map((dateStr, idx) => {
        const sr = d.sunrise?.[idx] ?? '';
        const ss = d.sunset?.[idx] ?? '';
        return {
          date: dateStr,
          weatherCode: Number(d.weather_code?.[idx] ?? 0),
          tempMax: Number(d.temperature_2m_max?.[idx] ?? 0),
          tempMin: Number(d.temperature_2m_min?.[idx] ?? 0),
          precipProbMax: Number(d.precipitation_probability_max?.[idx] ?? 0),
          uvIndexMax: Number(d.uv_index_max?.[idx] ?? 0),
          windSpeedMax: Number(d.wind_speed_10m_max?.[idx] ?? 0),
          sunrise: sr.includes('T') ? sr.split('T')[1].slice(0, 5) : sr,
          sunset: ss.includes('T') ? ss.split('T')[1].slice(0, 5) : ss,
        };
      }),
      hourly: hourTimes.slice(0, 48).map((timeStr, idx) => ({
        time: timeStr,
        temperature: Number(hr.temperature_2m?.[idx] ?? cur.temperature_2m ?? 0),
        apparentTemperature: Number(
          hr.apparent_temperature?.[idx] ?? hr.temperature_2m?.[idx] ?? cur.temperature_2m ?? 0,
        ),
        weatherCode: Number(hr.weather_code?.[idx] ?? cur.weather_code ?? 0),
        windSpeed: Number(hr.wind_speed_10m?.[idx] ?? cur.wind_speed_10m ?? 0),
        isDay: hr.is_day?.[idx] !== 0,
      })),
    };
  }

  return stops;
}
