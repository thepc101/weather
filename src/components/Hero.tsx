import { formatTemp } from '../lib/units';
import { weatherLabel } from '../lib/weatherCodes';
import type { UnitSettings, WeatherData } from '../types/weather';

interface HeroProps {
  data: WeatherData;
  settings: UnitSettings;
}

export function Hero({ data, settings }: HeroProps) {
  const { current, daily } = data;
  const today = daily[0];
  const unit = settings.temperature;
  const diff = current.apparentTemperature - current.temperature;
  const showFeelsLike = Math.abs(diff) >= 2.5;
  const primaryLine = showFeelsLike
    ? `Feels Like: ${formatTemp(current.apparentTemperature, unit)}`
    : weatherLabel(current.weatherCode);

  return (
    <header className="hero" aria-label={`Current weather in ${data.location.name}`}>
      <h1 className="hero__city">{data.location.name}</h1>
      <div className="hero__temp" aria-label={`${formatTemp(current.temperature, unit)} currently`}>
        {formatTemp(current.temperature, unit)}
      </div>
      <p className="hero__primary">{primaryLine}</p>
      <p className="hero__hilo">
        <span>H:{today ? formatTemp(today.tempMax, unit) : '—'}</span>
        <span>L:{today ? formatTemp(today.tempMin, unit) : '—'}</span>
      </p>
    </header>
  );
}
