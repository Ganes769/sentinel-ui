import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { LogIn, LogOut, Settings, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '@/context/app-context'
import { useSession } from '@/context/session'
import { cn } from '@/lib/utils'

export function Avatar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex size-7 shrink-0 items-center justify-center border border-line bg-raised text-[11px] font-semibold tracking-[0.08em] text-ink',
        className,
      )}
      aria-hidden
    >
      G
    </span>
  )
}

const itemClass =
  'flex cursor-pointer items-center gap-2 px-2.5 py-2 text-[12px] tracking-[0.04em] text-ink outline-none data-[highlighted]:bg-white/[0.04]'

export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { notify } = useApp()
  const { session, logout } = useSession()

  async function handleSignOut() {
    const problem = await logout()
    notify(problem ? `Could not sign out. ${problem}` : 'Signed out')
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className={cn(
          'flex w-full items-center gap-2.5 text-left outline-none cursor-pointer hover:bg-white/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent',
          compact ? 'justify-center p-1' : 'px-2 py-1.5',
        )}
        aria-label="Open profile menu"
      >
        <Avatar />
        {!compact && (
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium tracking-[0.04em] text-ink">Ganesh</span>
            <span className="block truncate text-[10px] tracking-[0.08em] uppercase text-muted">
              Personal workspace
            </span>
          </span>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side={compact ? 'right' : 'top'}
          align="end"
          sideOffset={8}
          className="menu-in z-50 w-56 border border-line bg-raised p-1"
        >
          <div className="px-2.5 py-2">
            <p className="text-[12px] font-medium text-ink">Ganesh</p>
            <p className="text-[10px] tracking-[0.08em] uppercase text-muted">Personal workspace</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild className={itemClass}>
            <Link to="/settings">
              <UserRound className="size-3.5 text-muted" />
              Profile
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={itemClass}>
            <Link to="/settings">
              <Settings className="size-3.5 text-muted" />
              Settings
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {session?.authenticated ? (
            <DropdownMenu.Item className={itemClass} onSelect={() => void handleSignOut()}>
              <LogOut className="size-3.5 text-muted" />
              Sign out
            </DropdownMenu.Item>
          ) : (
            <DropdownMenu.Item asChild className={itemClass}>
              <Link to="/integrations/gmail">
                <LogIn className="size-3.5 text-muted" />
                Sign in
              </Link>
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
