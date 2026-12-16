import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { LoginPage } from '../components/LoginPage';
import { Chat, type MangoPatient } from './Chat';
import '../index.css';

function isPatient(value: unknown): value is MangoPatient {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<MangoPatient>;
  return typeof p.id === 'string' && /^\d+$/.test(p.id)
    && typeof p.name === 'string' && !!p.name.trim()
    && typeof p.age === 'number' && Number.isInteger(p.age) && p.age >= 0 && p.age <= 130
    && (p.dms_company === undefined || typeof p.dms_company === 'string')
    && (p.dms_program === undefined || typeof p.dms_program === 'string');
}

function Widget() {
  const { user, loading, login, error, refresh } = useAuth();
  const [patient, setPatient] = useState<MangoPatient | null>(null);
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(false);
  const needsRecheck = useRef(false);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== window.parent) return;
      if (event.data?.type === 'mango:hide') {
        setVisible(false);
        needsRecheck.current = true;
      } else if (event.data?.type === 'mango:patient' && isPatient(event.data.patient)) {
        // The operator may have signed out or switched accounts in another tab.
        if (needsRecheck.current) {
          needsRecheck.current = false;
          setChecking(true);
          void refresh(true).finally(() => setChecking(false));
        }
        setPatient(event.data.patient);
        setVisible(true);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) {
        window.parent.postMessage({ type: 'medtrust:close' }, location.origin);
      }
    }
    window.addEventListener('message', receive);
    window.addEventListener('keydown', onKey, true);
    window.parent.postMessage({ type: 'medtrust:ready' }, location.origin);
    return () => {
      window.removeEventListener('message', receive);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [refresh]);

  if (loading) return <p className="p-5" role="status">Проверяем сессию…</p>;
  if (error) return (
    <div className="p-5 text-sm" role="alert">
      {error} <button className="text-blue-700 underline" onClick={() => void refresh()}>Повторить</button>
    </div>
  );
  if (!user) return <LoginPage onLogin={login} />;
  if (!patient) return <p className="p-5">Откройте MedTrust из карточки пациента в MANGO.</p>;
  return <>
    {checking && <p className="p-5" role="status">Проверяем сессию…</p>}
    <Workspace key={user.id} userId={user.id} patient={patient} visible={visible && !checking} />
  </>;
}

// Each visited card keeps its own draft and pending requests, even when hidden.
function Workspace({ userId, patient, visible }: { userId: string; patient: MangoPatient; visible: boolean }) {
  const [visited, setVisited] = useState<MangoPatient[]>([patient]);
  useEffect(() => {
    setVisited(cards => [...cards.filter(card => card.id !== patient.id), patient]);
  }, [patient]);

  return visited.map(card => (
    <Chat key={card.id} patient={card} active={visible && patient.id === card.id}
      storageKey={`medtrust.mango.${userId}.${card.id}`} />
  ));
}

createRoot(document.getElementById('root')!).render(<AuthProvider><Widget /></AuthProvider>);
