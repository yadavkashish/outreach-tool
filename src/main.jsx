import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { EmailComposer, Home, Login, OutreachTracker, ProspectDetail, ProspectList, Shell } from './components';
import { Onboarding } from './workspace';
import { StartupShortlist } from './startups';
import './style.css';

function StartupState({ state, error, retry }) {
  if (state === 'loading') return <main className="auth-page"><div className="startup-card"><div className="brand"><b>R</b>Relay</div><div className="inline-loading">Loading your workspace…</div></div></main>;
  return <main className="auth-page"><div className="startup-card"><div className="brand"><b>R</b>Relay</div><div className="notice notice-error"><strong>Relay could not start.</strong><br />{error}</div><p>The app could not confirm your session because its API is unavailable or misconfigured.</p><button className="button" onClick={retry}>Retry</button></div></main>;
}

function App() {
  const [user, setUser] = useState(undefined);
  const [startup, setStartup] = useState({ state: 'loading', error: '' });
  const [page, setPage] = useState('home');
  const [profile, setProfile] = useState(null);
  const [outreach, setOutreach] = useState([]);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, bad = false) => { setToast({ message, bad }); window.setTimeout(() => setToast(null), 3200); };
  async function boot() { setStartup({ state: 'loading', error: '' }); try { const data = await api('/auth/me'); setUser(data.user ?? null); setStartup({ state: 'ready', error: '' }); } catch (error) { setUser(null); setStartup({ state: 'error', error: error.message || 'Unable to reach the Relay API.' }); } }
  useEffect(() => { boot(); }, []);
  useEffect(() => { if (user) { api('/profile').then(setProfile).catch(e => notify(e.message, true)); api('/outreach').then(setOutreach).catch(e => notify(e.message, true)); } }, [user, page]);
  async function logout() { try { await api('/auth/logout', { method: 'POST' }); setUser(null); setPage('home'); } catch (error) { notify(error.message, true); } }
  function openPerson(person) { setSelected(person); setPage('detail'); }
  async function openDraft(prospectId) { try { openPerson(await api(`/prospects/${prospectId}`)); } catch (error) { notify(error.message, true); } }

  if (startup.state !== 'ready') return <StartupState {...startup} retry={boot} />;
  if (!user) return <Login setUser={setUser} />;
  const content = page === 'home' ? <Home setPage={setPage} outreach={outreach} />
    : page === 'onboarding' ? <Onboarding profile={profile} setProfile={setProfile} notify={notify} />
      : page === 'people' ? <ProspectList open={openPerson} profile={profile} />
        : page === 'startups' ? <StartupShortlist />
        : page === 'detail' ? <ProspectDetail person={selected} back={() => setPage('people')} compose={person => { setSelected(person); setPage('compose'); }} />
          : page === 'compose' ? <EmailComposer person={selected} back={() => setPage('detail')} done={target => setPage(target || 'outreach')} notify={notify} />
            : <OutreachTracker open={openDraft} notify={notify} refresh={page} />;
  return <><Shell user={user} page={page} setPage={setPage} logout={logout}>{content}</Shell>{toast && <div className={`toast ${toast.bad ? 'toast-error' : ''}`} role="status">{toast.message}</div>}</>;
}

createRoot(document.getElementById('root')).render(<App />);
