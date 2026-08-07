'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Timer, StickyNote } from 'lucide-react'
import { format } from 'date-fns'

const tabs = [
  { href: '/dashboard', label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/tracker',   label: 'Tracker',    icon: Timer },
  { href: '/notes',     label: 'Notes',      icon: StickyNote },
]

export default function TabNav() {
  const pathname = usePathname()
  const today = format(new Date(), 'EEE, MMM d')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark')
  }, [])

  return (
    <nav className="tab-nav">
      <div className="tab-nav-inner">
        <div className="app-brand">
          <span className="brand-dot" />
          <span className="brand-name">FlowTrack</span>
        </div>

        <div className="tab-list">
          {tabs.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href === '/tracker' && pathname === '/')
            return (
              <Link
                key={href}
                href={href}
                id={`tab-${label.toLowerCase()}`}
                className={`tab-link${isActive ? ' active' : ''}`}
              >
                <Icon size={15} />
                <span>{label}</span>
              </Link>
            )
          })}
        </div>

        <div className="nav-right" style={{ display: 'flex', alignItems: 'center' }}>
          <div className="nav-date">{today}</div>
        </div>
      </div>
    </nav>
  )
}
