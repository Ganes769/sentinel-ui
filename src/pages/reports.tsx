import { motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { reports } from '@/data/mock'
import { cn } from '@/lib/utils'

const statusClass = {
  Ready: 'border-accent/40 text-accent',
  Draft: 'border-line text-ink',
  Scheduled: 'border-line text-muted',
}

export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const selected = reports.find((report) => report.id === params.get('id')) ?? reports[0]

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <header className="mb-5">
        <h1 className="text-[clamp(24px,3vw,32px)] font-semibold tracking-[-0.03em]">Reports</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">
          Reports are coming soon. The briefs below are a layout preview, not live output.
        </p>
      </header>

      <div className="grid gap-3 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-2">
          {reports.map((report) => {
            const active = report.id === selected.id
            return (
              <button
                key={report.id}
                type="button"
                onClick={() => setParams({ id: report.id })}
                className={cn(
                  'w-full border px-3 py-3 text-left cursor-pointer',
                  active ? 'border-ink/40 bg-card' : 'border-line bg-transparent hover:border-ink/25',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-ink">{report.title}</span>
                  <Badge className={statusClass[report.status]}>{report.status}</Badge>
                </span>
                <span className="mt-1 block text-[11px] text-muted">{report.period}</span>
                <span className="mt-2 block text-[10px] tracking-[0.08em] uppercase text-muted">
                  {report.highlights} highlights · {report.updated}
                </span>
              </button>
            )
          })}
        </div>

        <Card className="p-5">
          <Badge className={statusClass[selected.status]}>{selected.status}</Badge>
          <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.03em]">{selected.title}</h2>
          <p className="mt-1 text-[11px] tracking-[0.08em] uppercase text-muted">
            {selected.period} · {selected.updated}
          </p>
          <p className="mt-4 max-w-2xl text-[13px] leading-6 text-ink">{selected.summary}</p>
          <div className="mt-6 space-y-5">
            {selected.sections.map((section) => (
              <section key={section.heading}>
                <h3 className="text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
                  {section.heading}
                </h3>
                <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted">{section.body}</p>
              </section>
            ))}
          </div>
        </Card>
      </div>
    </motion.div>
  )
}
