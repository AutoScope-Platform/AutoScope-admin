import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useCounts, waiting } from '../lib/counts.jsx';
import { cx } from '../lib/format.js';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import { Avatar, Button } from './ui.jsx';

export const NAV = [
  {
    group: null,
    items: [
      { to: '/', label: 'Overview', icon: 'gauge', end: true },
      { to: '/inbox', label: 'Inbox', icon: 'inbox', count: 'inbox' },
    ],
  },
  {
    group: 'Marketplace',
    items: [
      { to: '/users', label: 'Users', icon: 'users' },
      { to: '/listings', label: 'Listings', icon: 'tag' },
      { to: '/risk', label: 'Risk flags', icon: 'alert', count: 'risk' },
      { to: '/orders', label: 'Orders and jobs', icon: 'list' },
    ],
  },
  {
    group: 'Platform',
    items: [
      { to: '/money', label: 'Money', icon: 'wallet' },
      { to: '/announcements', label: 'Announcements', icon: 'megaphone' },
      { to: '/staff', label: 'Staff', icon: 'shield' },
      { to: '/audit', label: 'Audit log', icon: 'log' },
    ],
  },
];

function Nav({ onNavigate }) {
  const { can } = useAuth();
  const { counts } = useCounts();
  const location = useLocation();
  const wrap = useRef(null);
  const [glide, setGlide] = useState(null);
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector('.nav-link.active');
    setGlide(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
  }, [location.pathname]);
  const number = { inbox: waiting(counts), risk: counts?.flagged_users };
  return (
    <nav className="nav" ref={wrap} aria-label="Main">
      {glide && <span className={cx('nav-tab', glide.y < 2 && 'at-top')} aria-hidden style={{ transform: `translateY(${glide.y}px)`, height: glide.h }} />}
      {NAV.map((group, gi) => {
        const items = group.items.filter((item) => can(item.to));
        if (!items.length) return null;
        return (
          <div key={gi} style={{ display: 'contents' }}>
            {group.group && <div className="nav-group-label">{group.group}</div>}
            {items.map((item) => {
              const n = item.count && number[item.count];
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cx('nav-link', isActive && 'active')} onClick={onNavigate}>
                  <Icon name={item.icon} />
                  {item.label}
                  {n > 0 && (
                    <span className={cx('nav-count', item.count === 'inbox' && counts?.sos > 0 && 'urgent')} aria-label={`${n} waiting`}>
                      {n}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

export default function Layout({ children }) {
  const { user, roleLabel, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <div className={cx('shell', open && 'nav-open')}>
      <aside className="sidebar">
        <div className="side-top">
          <a className="brand" href="/" aria-label="AutoScope Admin, overview">
            <Logo />
          </a>
        </div>
        <Nav onNavigate={() => setOpen(false)} />
        <div className="sidebar-foot">
          <div className="me">
            <Avatar name={user.full_name} />
            <div>
              <div className="me-name">{user.full_name}</div>
              <div className="me-role">{roleLabel}</div>
            </div>
            <Button size="sm" variant="on-brand" icon="logout" aria-label="Sign out" title="Sign out" onClick={() => signOut()} />
          </div>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden />}
      <div className="main">
        <div className="topbar-mobile">
          <Button variant="on-brand" icon="menu" aria-label="Open menu" onClick={() => setOpen(true)} />
          <Logo sub={null} />
        </div>
        {children}
      </div>
    </div>
  );
}
