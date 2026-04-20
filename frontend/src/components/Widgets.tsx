import { useEffect, useState } from "react";
import { sendMessage } from "../services/agentService";

export function WidgetWeather() {
  const [data, setData] = useState<{ temp: number; cond: string; loc: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    sendMessage("/weather New York").then((res) => {
      if (!active) return;
      if (res.success && res.data?.weather) {
        setData({
          temp: res.data.weather.temperature,
          cond: res.data.weather.condition,
          loc: res.data.weather.city || "New York"
        });
      }
      setLoading(false);
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="flex h-36 flex-col justify-between rounded-xl border border-white/20 bg-gradient-to-br from-indigo-900/80 to-purple-900/80 p-4 shadow-inner">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-indigo-200">WEATHER</h3>
        <span className="text-xl">🌤️</span>
      </div>
      {loading ? (
        <p className="animate-pulse text-xs text-white/50">Loading...</p>
      ) : data ? (
        <div>
          <p className="text-3xl font-bold text-white">{Math.round(data.temp)}°C</p>
          <p className="text-sm font-medium text-indigo-100">{data.cond}</p>
          <p className="text-xs text-indigo-300">{data.loc}</p>
        </div>
      ) : (
        <p className="text-xs text-red-200/70">Weather unavailable</p>
      )}
    </div>
  );
}

export function WidgetTrends() {
  const [trends, setTrends] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    sendMessage("/trends").then((res) => {
      if (!active) return;
      if (res.success && res.data?.trends) {
        setTrends(res.data.trends.slice(0, 3));
      }
      setLoading(false);
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="flex h-36 flex-col justify-between rounded-xl border border-white/20 bg-gradient-to-br from-emerald-900/80 to-teal-900/80 p-4 shadow-inner">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-emerald-200">AI TRENDS</h3>
        <span className="text-xl">📈</span>
      </div>
      {loading ? (
        <p className="animate-pulse text-xs text-white/50">Loading...</p>
      ) : trends.length > 0 ? (
        <ul className="flex flex-col gap-1.5 mt-2">
          {trends.map((t, i) => (
            <li key={i} className="text-xs font-medium text-emerald-50 max-w-full truncate">
              <span className="text-emerald-400 mr-2">#{i + 1}</span> {t}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-red-200/70">Trends unavailable</p>
      )}
    </div>
  );
}
