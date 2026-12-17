import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, LoaderCircle, MessageSquarePlus, Search, Sparkles, UserCheck } from 'lucide-react';
import { askKnowledgeBase, isNoAnswer, loadConversationItems, mapQueryResponse, QueryApiError, type CrmPatientContext } from '../api/query';
import { loadPopularQuestions } from '../data/popularQuestions';
import type { ConversationItem } from '../types';
import { Turn } from './Turn';

export type MangoPatient = CrmPatientContext & { id: string; name: string };
type Props = { patient: MangoPatient; active: boolean; storageKey: string };

function readId(key: string) {
  try { return localStorage.getItem(key) || undefined; }
  catch { return undefined; }
}

function storeId(key: string, id?: string) {
  try {
    if (id) localStorage.setItem(key, id);
    else localStorage.removeItem(key);
  } catch { /* The in-memory conversation remains usable without local storage. */ }
}

const years = new Intl.PluralRules('ru');
const yearLabels: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'год', few: 'года', many: 'лет' };

export function Chat({ patient, active, storageKey }: Props) {
  const [conversationId, setConversationId] = useState(() => readId(storageKey));
  const [history, setHistory] = useState<'loading' | 'ready' | 'error'>(conversationId ? 'loading' : 'ready');
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(!conversationId);
  const [templates, setTemplates] = useState(loadPopularQuestions);
  const input = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);

  function remember(id?: string) {
    setConversationId(id);
    storeId(storageKey, id);
  }

  useEffect(() => {
    if (history !== 'loading' || !conversationId) return;
    let cancelled = false;
    loadConversationItems(conversationId).then(messages => {
      if (cancelled) return;
      setItems(messages);
      setExpanded(!messages.length);
      setHistory('ready');
    }).catch(err => {
      if (cancelled) return;
      if (err instanceof QueryApiError && err.status === 404) {
        setConversationId(undefined);
        storeId(storageKey);
        setExpanded(true);
        setHistory('ready');
      } else setHistory('error');
    });
    return () => { cancelled = true; };
  }, [conversationId, history, storageKey]);

  useEffect(() => {
    if (active) setTemplates(loadPopularQuestions());
  }, [active, expanded]);

  useEffect(() => {
    const list = scroll.current;
    if (!active || !list) return;
    // Keep the beginning of a long reply in view.
    const last = list.querySelector<HTMLElement>('article:last-of-type');
    list.scrollTop = expanded ? 0 : last && !sending && !error ? last.offsetTop : list.scrollHeight;
  }, [active, expanded, items, sending, error]);

  function fill(value: string) {
    setDraft(value);
    setError('');
    input.current?.focus();
    input.current?.setSelectionRange(value.length, value.length);
  }

  function startNewChat() {
    remember();
    setHistory('ready');
    setItems([]);
    setDraft('');
    setError('');
    setExpanded(true);
    input.current?.focus();
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || sending || history !== 'ready') return;
    setSending(true);
    setExpanded(false);
    setError('');
    try {
      const data = await askKnowledgeBase(question, patient, conversationId);
      if (data.answer_review_diagnostics?.status === 'conversation_not_found') {
        remember();
        setItems([]);
        setError('История диалога недоступна. Отправьте вопрос ещё раз, чтобы начать новый диалог.');
        return;
      }
      if (!data.query_id || !data.conversation_id) throw new Error('Invalid response');
      const noAnswer = isNoAnswer(data);
      const answer = mapQueryResponse(question, data);
      remember(data.conversation_id);
      setItems(previous => [...previous, {
        id: data.query_id, queryId: data.query_id, question, timestamp: answer.timestamp,
        status: noAnswer ? 'no_answer' : 'answer', answer: noAnswer ? undefined : answer,
        feedback: null, sourcesExpanded: false,
      }]);
      setDraft('');
    } catch {
      setError('Не удалось получить ответ от MedTrust. Вопрос сохранён в поле ввода. Попробуйте ещё раз.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className={active ? 'flex h-dvh flex-col gap-2 p-2.5 text-sm text-slate-900' : 'hidden'}>
      <section className="shrink-0 rounded-xl border border-blue-200 bg-white p-3 shadow-xs">
        <div className="flex items-center gap-2 rounded-lg border border-blue-100 border-l-4 border-l-blue-500 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
          <UserCheck size={17} className="shrink-0" />
          <span className="min-w-0 flex-1">{patient.name} · {patient.age} {yearLabels[years.select(patient.age)]}</span>
          <button type="button" onClick={startNewChat} disabled={sending}
            className="flex shrink-0 items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50">
            <MessageSquarePlus size={15} /> Новый диалог
          </button>
        </div>
        <form className="mt-2 flex gap-2" onSubmit={send}>
          <input ref={input} value={draft} aria-label="Вопрос пациента" maxLength={4000} readOnly={sending}
            onChange={event => { setDraft(event.target.value); setError(''); }}
            placeholder={items.length ? 'Задайте уточняющий вопрос…' : 'Введите вопрос пациента…'}
            className="min-w-0 flex-1 rounded-lg border border-blue-200 px-3 py-2 outline-blue-500 placeholder:text-slate-500" />
          <button type="submit" disabled={!draft.trim() || sending || history !== 'ready'}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            {sending ? <LoaderCircle size={16} className="animate-spin" /> : <Search size={16} />} Спросить
          </button>
        </form>
      </section>

      <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}
        className="flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-left text-sm font-semibold hover:bg-blue-50">
        <Sparkles size={16} className="text-blue-600" /> Шаблоны вопросов
        <ChevronDown size={16} className={expanded ? 'ml-auto rotate-180' : 'ml-auto'} />
      </button>

      <div ref={scroll} className="relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain [overflow-wrap:anywhere]">
        {expanded && (
          <section className="space-y-3 rounded-xl border border-blue-200 bg-white p-3">
            {!templates.categories.length && <p>Нет сохранённых шаблонов.</p>}
            {templates.categories.map(group => (
              <div key={group.id}>
                <h3 className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{group.name}</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {group.presets.map(preset => (
                    <button type="button" key={preset.id} onClick={() => fill(preset.value)} disabled={sending}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-left text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50">
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}
        {history === 'loading' && <p role="status">Загружаем историю…</p>}
        {history === 'error' && <div role="alert">Не удалось загрузить историю.{' '}
          <button className="text-blue-700 underline" onClick={() => setHistory('loading')}>Повторить</button>
        </div>}
        {items.map(item => (
          <Turn key={item.id} item={item} active={active} conversationId={conversationId}
            onRetry={() => fill(item.question)} disabled={sending} />
        ))}
        {sending && <p role="status" className="flex items-center gap-2 p-2 text-blue-700">
          <LoaderCircle className="animate-spin" size={16} /> Ищем ответ в базе знаний…
        </p>}
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-white p-3 text-red-700">{error}</p>}
      </div>
    </main>
  );
}
