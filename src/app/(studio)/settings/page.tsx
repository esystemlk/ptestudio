'use client';

import { useState } from 'react';
import { Characters, Onboarding } from '@/components/dialogs';
import { PushSettings } from '@/components/push';
import { useStudio } from '@/components/studio';
import { Heading, Icon, Portrait } from '@/components/ui';
import { MAIN_SITE } from '@/lib/api';
import { sections } from '@/lib/tasks';

export default function Settings() {
  const { name, target, exam, pte, save, open, toast } = useStudio();
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), displayName = String(f.get('name')).trim();
    if (displayName.length < 2) { toast('Enter your name.'); return; }
    setBusy(true);
    if (await save({ displayName, targetScore: Number(f.get('target')), examDate: String(f.get('exam')) || null }, { goal: Number(f.get('goal')) })) toast('Your settings are saved.');
    setBusy(false);
  };
  return <div className="page"><Heading title="Make this space your own." text="A few small preferences for a more comfortable study session." />
    <div className="settings-grid">
      <section className="panel settings-card">
        <div className="profileActions"><button data-portrait aria-label="Change your character" onClick={() => open('Choose your character', <Characters />)}><Portrait n={pte.avatar ?? 0} /></button><div><b>Choose from 132 characters</b><br /><button className="text-button" onClick={() => open('Update your study plan', <Onboarding />)}>Update study plan</button></div></div>
        {pte.weak && <p>Focus · {sections.find(s => s.id === pte.weak)?.name}</p>}
        {/* key: refill the form when the study plan dialog changes these values */}
        <form onSubmit={submit} key={[name, target, exam, pte.goal].join()}>
          <h3>Your study profile</h3>
          <label className="form-label" htmlFor="name">Display name</label><input className="form-input" id="name" name="name" defaultValue={name} maxLength={60} required autoComplete="name" />
          <label className="form-label" htmlFor="target">Target PTE score</label><select className="form-input" id="target" name="target" defaultValue={target}>{[...new Set([50, 58, 65, 79, 90, target])].sort((a, b) => a - b).map(n => <option key={n}>{n}</option>)}</select>
          <label className="form-label" htmlFor="exam">Exam date</label><input className="form-input" id="exam" name="exam" type="date" defaultValue={exam} />
          <label className="form-label" htmlFor="goal">Daily practice goal</label><select className="form-input" id="goal" name="goal" defaultValue={pte.goal ?? 20}>{[10, 20, 30].map(n => <option key={n} value={n}>{n} minutes</option>)}</select>
          <button className="button" style={{ marginTop: 23 }} disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
        </form>
      </section>
      <PushSettings />
      <section className="panel settings-card"><h3>Your comfort comes first.</h3>
        <label className="setting-row"><span><strong>Reduce motion</strong><small>Keep movement to a minimum.</small></span><input type="checkbox" checked={!!pte.motionOff} onChange={e => save({}, { motionOff: e.target.checked })} /></label>
        <label className="setting-row"><span><strong>Stronger secondary text</strong><small>Increase contrast for supporting text.</small></span><input type="checkbox" checked={!!pte.contrast} onChange={e => save({}, { contrast: e.target.checked })} /></label>
        <div className="setting-row"><span><strong>Keyboard navigation</strong><small>Press / for search. Escape closes dialogs.</small></span><Icon name="check" /></div>
        <div className="notice"><Icon name="shield" />Your name, target score and exam date are shared with smartlabs.lk and the mobile app.</div>
        <a className="text-button" href={`${MAIN_SITE}/delete-account`} target="_blank" rel="noreferrer">Delete my account</a></section>
    </div></div>;
}
