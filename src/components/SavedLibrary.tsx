import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { SavedSummary } from '../types';
import { TYPE_NAME } from '../types';

interface SavedLibraryProps {
  /** 打开某条已保存材料（父组件负责取全量并进入课堂模式） */
  onOpen: (id: string) => void;
  refreshKey?: number;
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function SavedLibrary({ onOpen, refreshKey = 0 }: SavedLibraryProps) {
  const [items, setItems] = useState<SavedSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.listSaved());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`删除「${title}」？此操作不可恢复。`)) return;
    try {
      await api.deleteSaved(id);
      setItems((previous) => previous.filter((item) => item.id !== id));
    } catch (cause) {
      window.alert(cause instanceof ApiError ? cause.message : '删除失败');
    }
  }

  return (
    <section className="panel library-panel">
      <div className="result-head">
        <div>
          <div className="eyebrow">SAVED BANK</div>
          <h2>我的题库</h2>
        </div>
        <button type="button" className="button button--secondary" onClick={() => void load()}>
          刷新
        </button>
      </div>

      {loading ? (
        <div className="library-empty">加载中……</div>
      ) : error ? (
        <div className="library-empty">{error}</div>
      ) : items.length === 0 ? (
        <div className="library-empty">还没有保存的题目。去「备课」生成后点「保存」即可。</div>
      ) : (
        <ul className="library-list">
          {items.map((item) => (
            <li key={item.id} className="library-item">
              <div className="library-item__main">
                <div className="library-item__title">{item.title}</div>
                <div className="library-item__meta">
                  {item.subject} · {item.grade} · {TYPE_NAME[item.type as keyof typeof TYPE_NAME] ?? item.type} ·{' '}
                  {item.hasAnswers ? '含答案' : '无答案'} · {formatTime(item.createdAt)}
                </div>
              </div>
              <div className="library-item__actions">
                <button type="button" className="button button--primary" onClick={() => onOpen(item.id)}>
                  投屏
                </button>
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => void handleDelete(item.id, item.title)}
                >
                  删除
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
