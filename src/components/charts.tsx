/** Gráficos (Recharts) isolados em um chunk carregado sob demanda. */
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, LineChart, Line, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar, Cell } from 'recharts';

const axis = { stroke: 'var(--muted)', fontSize: 11, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }, labelStyle: { color: 'var(--fg)', fontWeight: 700 } } as const;
const shortDay = (d: string) => { const [, m, day] = d.split('-'); return `${day}/${m}`; };

export function ActivityArea({ data }: { data: Array<{ day: string; minutes: number; questions: number }> }) {
  return <ResponsiveContainer width="100%" height={220}><AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
    <defs><linearGradient id="gMin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10b981" stopOpacity={0.35} /><stop offset="1" stopColor="#10b981" stopOpacity={0} /></linearGradient>
      <linearGradient id="gQ" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f4c5c" stopOpacity={0.3} /><stop offset="1" stopColor="#0f4c5c" stopOpacity={0} /></linearGradient></defs>
    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
    <XAxis dataKey="day" tickFormatter={shortDay} {...axis} /><YAxis {...axis} allowDecimals={false} />
    <Tooltip {...tip} labelFormatter={(l) => shortDay(String(l))} />
    <Area type="monotone" dataKey="minutes" name="Minutos" stroke="#10b981" strokeWidth={2} fill="url(#gMin)" />
    <Area type="monotone" dataKey="questions" name="Questões" stroke="#16697a" strokeWidth={2} fill="url(#gQ)" />
  </AreaChart></ResponsiveContainer>;
}

export function SubjectBars({ data }: { data: Array<{ name: string; accuracy: number; color: string }> }) {
  return <ResponsiveContainer width="100%" height={Math.max(200, data.length * 34)}><BarChart data={data} layout="vertical" margin={{ left: 10, right: 16 }}>
    <XAxis type="number" domain={[0, 100]} {...axis} unit="%" /><YAxis type="category" dataKey="name" width={150} {...axis} />
    <Tooltip {...tip} formatter={(v) => `${v}%`} />
    <Bar dataKey="accuracy" name="Acerto" radius={[0, 8, 8, 0]}>{data.map((d, i) => <Cell key={i} fill={d.color} />)}</Bar>
  </BarChart></ResponsiveContainer>;
}

export function TrendLine({ data, dataKey, name, color = '#10b981', yUnit }: { data: Array<Record<string, unknown>>; dataKey: string; name: string; color?: string; yUnit?: string }) {
  return <ResponsiveContainer width="100%" height={220}><LineChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="label" {...axis} /><YAxis {...axis} unit={yUnit} />
    <Tooltip {...tip} /><Line type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} dot={{ r: 3 }} />
  </LineChart></ResponsiveContainer>;
}

export function StackedBars({ data, keys }: { data: Array<Record<string, unknown>>; keys: Array<{ key: string; name: string; color: string }> }) {
  return <ResponsiveContainer width="100%" height={240}><BarChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="label" {...axis} /><YAxis {...axis} allowDecimals={false} />
    <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
    {keys.map((k) => <Bar key={k.key} dataKey={k.key} name={k.name} stackId="a" fill={k.color} />)}
  </BarChart></ResponsiveContainer>;
}

export function SubjectRadar({ data }: { data: Array<{ subject: string; value: number }> }) {
  return <ResponsiveContainer width="100%" height={280}><RadarChart data={data} outerRadius="72%">
    <PolarGrid stroke="var(--border)" /><PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--muted)', fontSize: 10 }} />
    <Radar dataKey="value" name="Acerto %" stroke="#10b981" fill="#10b981" fillOpacity={0.3} /><Tooltip {...tip} />
  </RadarChart></ResponsiveContainer>;
}

export function SimpleBars({ data, color = '#0f766e', unit }: { data: Array<{ label: string; value: number }>; color?: string; unit?: string }) {
  return <ResponsiveContainer width="100%" height={220}><BarChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="label" {...axis} /><YAxis {...axis} unit={unit} />
    <Tooltip {...tip} /><Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} />
  </BarChart></ResponsiveContainer>;
}
