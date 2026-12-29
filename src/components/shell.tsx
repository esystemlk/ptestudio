'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/firebase';
import { forget, refresh } from '@/lib/push-client';
import { adminItem, navItems as studentItems } from '@/lib/tasks';
import { Characters, More, News, Onboarding, PickSession, Search } from './dialogs';
import { useStudio } from './studio';
import { Icon, LivePip, Logo, NavArt, Portrait } from './ui';

const PHONE_TABS: Record<string, string> = { home: 'Home', practice: 'Practice', mocks: 'Mocks', progress: 'Progress' };

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, name, pte, credits, isNew, staff, plan, paid, open } = useStudio();
  const navItems = staff ? [...studentItems, adminItem] : studentItems;
  const path = usePathname();
  const here = navItems.find(n => n.href !== '/' && path.startsWith(n.href)) ?? navItems[0];
  const ai = credits[0];

  // First visit with this account, whether it is brand new or years old. Closed without finishing: asks again next browser session.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const key = `pte-studio-setup-${user.uid}`; if (!isNew || sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); open('Set up your studio', <Onboarding />); }, []);
  useEffect(() => { void refresh(user.uid); }, [user.uid]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName ?? '') || document.querySelector('.overlay:not([hidden])')) return;
      e.preventDefault(); open('Find your next step.', <Search />);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  const navLink = (n: (typeof studentItems)[number], phone = false) => (
    <Link href={n.href} title={n.name} className={`${phone ? '' : 'nav-item '}${here === n ? 'active' : ''}`} aria-current={here === n ? 'page' : undefined}><NavArt icon={n.icon} paint={n.paint} /><span>{phone ? PHONE_TABS[n.id] : n.name}</span></Link>
  );

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="sidebar" aria-label="Main navigation">
      <Link className="brand" href="/" aria-label="SmartLabs PTE Studio home"><Logo /><small>PTE STUDIO</small></Link>
      <div className="workspace-label">YOUR STUDY SPACE</div>
      <nav>{navItems.map(n => <div key={n.id}>{n.id === 'credits' && <div className="nav-separator" />}{navLink(n)}</div>)}</nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><span className="mini-star"><LivePip /></span><strong>Study with Pip</strong><p>Pick a session that fits your day.</p><button className="text-button" onClick={() => open('How much time do you have?', <PickSession />)}>Choose a session →</button></div>
        <Link className="profile-button" href="/settings"><span className="avatar"><Portrait n={pte.avatar ?? 0} /></span><span>{name}<small>{staff ? 'SmartLabs team' : plan ? 'Package running' : paid ? 'Using credits' : 'Free training'}</small></span><span className="profile-dots">···</span></Link>
      </div>
    </aside>
    <div className="app-window">
      <header className="topbar">
        <Link className="mobile-brand" href="/"><Logo /></Link>
        <div className="breadcrumb">Your workspace <span>/</span> <strong>{here.name}</strong></div>
        <div className="topbar-actions">
          <button className="text-button" id="exitStudio" onClick={() => void forget(user.uid).then(() => signOut(auth))}>Sign out</button>
          <button className="search-trigger" aria-label="Search PTE Studio" onClick={() => open('Find your next step.', <Search />)}><Icon name="search" /><span>Find anything</span><kbd>/</kbd></button>
          <Link className="credits-mini" href="/credits" aria-label={`${ai.unlimited ? 'Unlimited' : ai.paid} AI credits, view balances`}><Icon name="sparkles" /><span>{ai.unlimited ? '∞' : ai.paid} <span className="credit-word">AI credits</span></span></Link>
          <button className="icon-button notification-button" aria-label="News from SmartLabs" onClick={() => open('News from SmartLabs', <News />)}><Icon name="bell" /></button>
          <button className="avatar top-avatar" aria-label="Change your character" onClick={() => open('Choose your character', <Characters />)}><Portrait n={pte.avatar ?? 0} /></button>
        </div>
      </header>
      <main id="main" tabIndex={-1} key={path}>{children}</main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.filter(n => PHONE_TABS[n.id]).map(n => <span key={n.id} style={{ display: 'contents' }}>{navLink(n, true)}</span>)}
        <button aria-label="More navigation options" className={PHONE_TABS[here.id] ? '' : 'active'} onClick={() => open('Your whole study space.', <More />)}><Icon name="more" /><span>More</span></button>
      </nav>
    </div>
  </>;
}
