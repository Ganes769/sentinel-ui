import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { weeklyDiscoveries } from '@/data/mock'
import { categoryColor } from '@/lib/presentation'
import type { Category } from '@/types'

const series: Category[] = ['Technology', 'AI Research', 'Business', 'Opportunities']

type TipPayload = {
  name?: string
  value?: number | string
  color?: string
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: ReadonlyArray<TipPayload>
  label?: string | number
}) {
  if (!active || !payload?.length) return null
  const total = payload.reduce((sum, item) => sum + Number(item.value ?? 0), 0)

  return (
    <div className="border border-line bg-raised px-3 py-2.5">
      <div className="mb-2 flex items-center justify-between gap-8">
        <span className="text-[11px] tracking-[0.08em] uppercase text-muted">{label}</span>
        <span className="text-[12px] text-ink tabular-nums">{total}</span>
      </div>
      <div className="space-y-1">
        {payload.map((item) => (
          <div key={item.name} className="flex items-center justify-between gap-6 text-[11px]">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="size-1.5" style={{ background: item.color }} />
              {item.name}
            </span>
            <span className="text-ink tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DiscoveriesChart() {
  return (
    <div>
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyDiscoveries} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barSize={18}>
            <CartesianGrid vertical={false} stroke="rgba(236,235,228,0.12)" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#75746C', fontSize: 11 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#75746C', fontSize: 11 }} />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ fill: 'rgba(236,235,228,0.04)' }}
              wrapperStyle={{ outline: 'none' }}
              contentStyle={{ background: 'transparent', border: 'none', padding: 0, boxShadow: 'none' }}
            />
            {series.map((name) => (
              <Bar key={name} dataKey={name} stackId="discoveries" fill={categoryColor[name]} radius={0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {series.map((name) => (
          <span key={name} className="flex items-center gap-1.5 text-[11px] tracking-[0.06em] uppercase text-muted">
            <span className="size-1.5" style={{ background: categoryColor[name] }} />
            {name}
          </span>
        ))}
      </div>
    </div>
  )
}
