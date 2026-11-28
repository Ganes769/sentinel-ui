import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import type { IntegrationDefinition } from '@/data/integrations'

export function ComingSoonSheet({
  open,
  onOpenChange,
  definition,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  definition: IntegrationDefinition | null
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Integration coming soon"
      description={
        definition
          ? `${definition.name} account connection is not available yet.`
          : 'This integration is currently in development.'
      }
      footer={
        <Button className="w-full" onClick={() => onOpenChange(false)}>
          Got it
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-[13px] leading-6 text-ink">
          This integration is currently in development. You will be able to securely connect your
          account and customize what Sentinel AI monitors.
        </p>
        <p className="text-[12px] leading-5 text-muted">
          No OAuth, credentials, or backend calls are active in this placeholder phase. Preferences
          you set on this device stay local until the real connector ships.
        </p>
        {definition?.privacyNote && (
          <p className="border border-line px-3 py-3 text-[12px] leading-5 text-muted">
            {definition.privacyNote}
          </p>
        )}
      </div>
    </Sheet>
  )
}
