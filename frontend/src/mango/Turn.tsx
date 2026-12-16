import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Flag, Globe, LoaderCircle } from 'lucide-react';
import { askWebSearch, sendFeedback } from '../api/query';
import { AnswerBlock } from '../components/AnswerBlock';
import { SourceModal } from '../components/SourceModal';
import { WebAnswerBlock } from '../components/WebAnswerBlock';
import type { ConversationItem, Source, WebSearchData } from '../types';

interface Props {
  item: ConversationItem;
  active: boolean;
  conversationId?: string;
  onRetry: () => void;
  disabled: boolean;
}

export function Turn({ item, active, conversationId, onRetry, disabled }: Props) {
  const { question, queryId, answer } = item;
  const [source, setSource] = useState<Source | null>(null);
  const [gap, setGap] = useState<'idle' | 'pending' | 'saved' | 'error' | 'feedbackOnly'>('idle');
  const [web, setWeb] = useState<WebSearchData>();
  const [searching, setSearching] = useState(false);
  const [webError, setWebError] = useState('');
  const webPanel = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!active) setSource(null); }, [active]);
  useEffect(() => {
    if (active && (web || webError || searching)) webPanel.current?.scrollIntoView({ block: 'nearest' });
  }, [active, web, webError, searching]);

  async function report() {
    if (!queryId || gap === 'pending' || gap === 'saved') return;
    setGap('pending');
    try {
      const result = await sendFeedback({
        queryId, question, conversationId, rating: 'negative',
        reasonCode: item.status === 'no_answer' ? 'no_knowledge_base_answer' : 'knowledge_incomplete',
      });
      setGap(result.gap_recorded ? 'saved' : 'feedbackOnly');
    } catch { setGap('error'); }
  }

  async function searchWeb() {
    if (searching) return;
    setWebError('');
    setSearching(true);
    try {
      // Only the operator's question goes to manual search, never the CRM profile.
      const result = await askWebSearch(question);
      if (result.status === 'disabled') setWebError('Веб-поиск отключён на сервере.');
      else if (result.status === 'api_error') setWebError('Сервис веб-поиска недоступен. Повторите попытку.');
      else if (!result.answer?.trim()) setWebError('В интернете не найдено подходящих результатов.');
      else setWeb(result);
    } catch {
      setWebError('Не удалось выполнить веб-поиск. Повторите попытку.');
    } finally { setSearching(false); }
  }

  return (
    <article className="space-y-2">
      <div className="ml-auto w-fit max-w-[92%] rounded-2xl rounded-tr-sm bg-blue-600 px-4 py-2 text-sm text-white">
        {question}
      </div>
      {item.status === 'error' ? (
        <div role="alert">Ответ не получен.{' '}
          <button className="text-blue-700 underline" disabled={disabled} onClick={onRetry}>Повторить вопрос</button>
        </div>
      ) : (
        <>
          {answer ? (
            <AnswerBlock compact hideQuestion answer={answer} selectedPatient={null}
              onCitationClick={id => setSource(answer.sources.find(s => s.id === id) ?? null)} />
          ) : <p className="rounded-xl border border-blue-200 bg-white p-3">В базе знаний нет подтверждённого ответа.</p>}
          {answer && answer.sources.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {answer.sources.map(s => (
                <button key={s.id} onClick={() => setSource(s)}
                  className="flex min-w-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2 py-1.5 text-left text-xs text-blue-700 hover:bg-blue-50">
                  <BookOpen size={15} className="shrink-0" /> [{s.id}] {s.title}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={!queryId || gap === 'pending' || gap === 'saved'}
              onClick={report} className="flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-70">
              {gap === 'saved' ? <Check size={16} /> : <Flag size={16} />}
              {gap === 'saved' ? 'Пробел зарегистрирован' : gap === 'pending' ? 'Отправляем…' : 'Сообщить о пробеле в БЗ'}
            </button>
            <button type="button" disabled={searching || !!web || question.length < 3 || question.length > 3000}
              onClick={searchWeb} className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {searching ? <LoaderCircle size={16} className="animate-spin" /> : <Globe size={16} />}
              {searching ? 'Ищем в интернете…' : 'Найти в интернете'}
            </button>
          </div>
          {(question.length < 3 || question.length > 3000) && (
            <p className="text-xs text-slate-600">Для веб-поиска нужно от 3 до 3000 символов.</p>
          )}
          {gap === 'error' && <p role="alert">Не удалось отправить сообщение о пробеле. Попробуйте ещё раз.</p>}
          {gap === 'feedbackOnly' && <p role="status">Отзыв сохранён, но регистрация пробела не подтверждена.</p>}
          <div ref={webPanel} aria-live="polite">
            {webError && <p role="alert">{webError}</p>}
            {web && <WebAnswerBlock data={web} />}
          </div>
          {source && active && <SourceModal source={source} onClose={() => setSource(null)} />}
        </>
      )}
    </article>
  );
}
