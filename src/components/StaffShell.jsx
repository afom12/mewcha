import { useEffect, useState } from 'react'
import { LogOut, Menu, Search, X } from 'lucide-react'

const COLLAPSE_KEY = 'mewcha:sidebar-collapsed'

/**
 * Shared staff layout for caseworker, partner, and admin.
 * Sidebar 248px / 72px icon rail, top bar with title + search + prototype tag.
 */
export default function StaffShell({
  roleLabel,
  me,
  logout,
  nav,
  bottomNav = [],
  active,
  onNavigate,
  title,
  searchPlaceholder = 'Search',
  searchValue = '',
  onSearch,
  children,
}) {
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false }
  })
  const [drawer, setDrawer] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0') } catch { /* private mode */ }
  }, [collapsed])

  useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 900) setDrawer(false) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const go = (id) => {
    onNavigate(id)
    setDrawer(false)
  }

  const initials = (me?.name ?? '?').split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()

  const sidebar = (
    <aside
      className={`flex h-full flex-col border-r border-line bg-surface transition-[width] duration-150 ease-out ${
        collapsed ? 'w-[72px]' : 'w-[248px]'
      }`}
    >
      <div className={`flex h-14 shrink-0 items-center border-b border-line ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="grid h-9 w-9 place-items-center rounded-[6px] font-display text-sm font-semibold text-spruce hover:bg-spruce-soft"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            M
          </button>
        ) : (
          <>
            <div>
              <p className="font-display text-lg leading-none text-ink">Mewcha</p>
              <p className="mt-0.5 text-[11px] text-muted">{roleLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="hidden h-8 w-8 place-items-center rounded-[6px] text-muted hover:bg-canvas min-[900px]:grid"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2 py-3" aria-label="Primary">
        <NavGroup items={nav} active={active} onNavigate={go} collapsed={collapsed} />
        {bottomNav.length > 0 && (
          <div className="mt-auto border-t border-line pt-3">
            <NavGroup items={bottomNav} active={active} onNavigate={go} collapsed={collapsed} />
          </div>
        )}
      </nav>

      <div className={`shrink-0 border-t border-line ${collapsed ? 'p-2' : 'p-3'}`}>
        {collapsed ? (
          <button
            type="button"
            onClick={logout}
            title={`${me?.name} · Sign out`}
            className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-spruce-soft text-xs font-semibold text-spruce hover:bg-spruce-mid"
          >
            {initials}
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-spruce-soft text-xs font-semibold text-spruce">{initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{me?.name}</p>
              <p className="truncate text-[11px] text-muted">{roleLabel}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="grid h-8 w-8 place-items-center rounded-[6px] text-muted hover:bg-canvas hover:text-ink"
            >
              <LogOut size={16} strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>
    </aside>
  )

  return (
    <div className="flex h-full min-h-[560px] bg-canvas">
      {/* Desktop sidebar */}
      <div className="hidden h-full shrink-0 min-[900px]:block">{sidebar}</div>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 min-[900px]:hidden">
          <button type="button" className="anim-backdrop absolute inset-0 bg-ink/30" aria-label="Close menu" onClick={() => setDrawer(false)} />
          <div className="anim-drawer absolute inset-y-0 left-0 shadow-[var(--shadow-float)]">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-3 sm:px-5">
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-[6px] text-ink hover:bg-canvas min-[900px]:hidden"
            onClick={() => setDrawer(true)}
            aria-label="Open menu"
          >
            <Menu size={20} strokeWidth={1.75} />
          </button>

          <h1 className="min-w-0 truncate font-display text-lg text-ink sm:text-xl">{title}</h1>

          {onSearch && (
            <label className="relative ml-auto hidden w-full max-w-xs sm:block">
              <Search size={16} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={searchValue}
                onChange={(e) => onSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-[6px] border border-line bg-canvas pl-9 pr-3 text-sm outline-none placeholder:text-muted focus:border-spruce focus:bg-surface"
              />
            </label>
          )}

          <span className={`${onSearch ? '' : 'ml-auto'} hidden rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] text-muted md:inline`}>
            Prototype: fictional data
          </span>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1280px] px-3 py-4 sm:px-5 sm:py-5 lg:px-7">{children}</div>
        </main>
      </div>
    </div>
  )
}

function NavGroup({ items, active, onNavigate, collapsed }) {
  // Group consecutive items that share a `group` label
  const groups = []
  for (const item of items) {
    const g = item.group ?? ''
    const last = groups[groups.length - 1]
    if (last && last.name === g) last.items.push(item)
    else groups.push({ name: g, items: [item] })
  }

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.name || g.items[0].id}>
          {g.name && !collapsed && (
            <p className="mb-1 px-3 text-[11px] font-medium text-muted">{g.name}</p>
          )}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const isActive = active === item.id
              const Icon = item.icon
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={item.label}
                    className={`relative flex h-10 w-full items-center gap-3 rounded-[6px] text-sm transition ${
                      collapsed ? 'justify-center px-0' : 'px-3'
                    } ${
                      isActive
                        ? 'bg-spruce-soft font-medium text-spruce'
                        : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-marigold" aria-hidden />
                    )}
                    <Icon size={20} strokeWidth={1.75} className="shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && item.badge > 0 && (
                      <span className="ml-auto rounded-full bg-risk-critical px-1.5 py-0.5 font-tabular text-[10px] font-semibold text-white">
                        {item.badge}
                      </span>
                    )}
                    {collapsed && item.badge > 0 && (
                      <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-risk-critical" aria-hidden />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
