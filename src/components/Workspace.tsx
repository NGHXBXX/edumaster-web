import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import type { Edition, ExportFormat, FormState, GeneratedMaterial, GenType } from '../types';
import { GRADES, INITIAL_FORM, SUBJECTS, TEXTBOOKS, TYPE_NAME, FORMAT_EXT, buildTitle, savedToGenerated } from '../types';
import { ClassroomMode } from './ClassroomMode';
import { ResultPanel } from './ResultPanel';
import { SavedLibrary } from './SavedLibrary';

interface WorkspaceProps {
  username: string;
  onLogout: () => void;
}

type Tab = 'generate' | 'library';

export function Workspace({ username, onLogout }: WorkspaceProps) {
  const [tab, setTab] = useState<Tab>('generate');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [material, setMaterial] = useState<GeneratedMaterial | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [classroomMaterial, setClassroomMaterial] = useState<GeneratedMaterial | null>(null);
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.topic.trim()) {
      setError('请填写知识点 / 课题');
      return;
    }
    setBusy(true);
    setError(null);
    setMaterial(null);
    try {
      const response = await api.generate(form);
      setMaterial({
        title: buildTitle(form),
        type: form.type,
        questions: response.questions,
        answers: response.answers,
        content: response.content,
      });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '生成失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  }

  async function handleExport(edition: Edition, format: ExportFormat) {
    if (!material) return;
    setExporting(true);
    try {
      const content = edition === 'teacher' ? material.content : material.questions;
      const title = `${material.title}-${edition === 'teacher' ? '教师版' : '学生版'}`;
      const blob = await api.exportFile({ content, format, title });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title}.${FORMAT_EXT[format]}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      window.alert(cause instanceof ApiError ? cause.message : '导出失败');
    } finally {
      setExporting(false);
    }
  }

  async function handleSave() {
    if (!material) return;
    await api.saveSaved({
      title: material.title,
      subject: form.subject,
      grade: form.grade,
      type: form.type,
      questions: material.questions,
      answers: material.answers,
    });
    setLibraryRefreshKey((key) => key + 1);
  }

  async function openSaved(id: string) {
    try {
      const saved = await api.getSaved(id);
      setClassroomMaterial(savedToGenerated(saved));
    } catch (cause) {
      window.alert(cause instanceof ApiError ? cause.message : '打开失败');
    }
  }

  return (
    <>
      <header className="topbar">
        <strong>EduMaster</strong>
        <div className="topbar__right">
          <nav className="tabs">
            <button
              type="button"
              className={`tab${tab === 'generate' ? ' is-active' : ''}`}
              onClick={() => setTab('generate')}
            >
              备课
            </button>
            <button
              type="button"
              className={`tab${tab === 'library' ? ' is-active' : ''}`}
              onClick={() => setTab('library')}
            >
              我的题库
            </button>
          </nav>
          <span className="topbar__user">{username}</span>
          <button type="button" className="button button--secondary" onClick={onLogout}>
            退出登录
          </button>
        </div>
      </header>

      {tab === 'generate' ? (
        <main className="workspace">
          <section className="panel form-panel">
            <div className="eyebrow">TEACHING INTENT</div>
            <h1>生成教学内容</h1>
            <p className="muted">选择教材与年级，描述你的教学意向。</p>
            <form onSubmit={handleGenerate}>
              <label>
                学科
                <select value={form.subject} onChange={(event) => setField('subject', event.target.value)}>
                  {SUBJECTS.map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
              </label>
              <label>
                教材版本
                <select value={form.textbook} onChange={(event) => setField('textbook', event.target.value)}>
                  {TEXTBOOKS.map((textbook) => (
                    <option key={textbook}>{textbook}</option>
                  ))}
                </select>
              </label>
              <label>
                年级
                <select value={form.grade} onChange={(event) => setField('grade', event.target.value)}>
                  {GRADES.map((grade) => (
                    <option key={grade}>{grade}</option>
                  ))}
                </select>
              </label>
              <label>
                知识点 / 课题
                <input
                  value={form.topic}
                  placeholder="如：一次函数"
                  onChange={(event) => setField('topic', event.target.value)}
                  required
                />
              </label>
              <label>
                教学目标
                <textarea
                  value={form.objective}
                  placeholder="如：理解概念并能解决实际问题"
                  onChange={(event) => setField('objective', event.target.value)}
                />
              </label>
              <label>
                输出类型
                <select value={form.type} onChange={(event) => setField('type', event.target.value as GenType)}>
                  <option value="lesson">教学设计</option>
                  <option value="exam">试卷</option>
                  <option value="questions">随堂题</option>
                </select>
              </label>
              <button type="submit" className="button button--primary" disabled={busy}>
                {busy ? `${TYPE_NAME[form.type]}生成中……` : '开始生成'}
              </button>
            </form>
          </section>

          <ResultPanel
            material={material}
            busy={busy}
            error={error}
            exporting={exporting}
            onMaterialChange={setMaterial}
            onExport={handleExport}
            onSave={handleSave}
            onOpenClassroom={() => setClassroomMaterial(material)}
          />
        </main>
      ) : (
        <main className="workspace workspace--library">
          <SavedLibrary onOpen={openSaved} refreshKey={libraryRefreshKey} />
        </main>
      )}

      {classroomMaterial && (
        <ClassroomMode material={classroomMaterial} onClose={() => setClassroomMaterial(null)} />
      )}
    </>
  );
}
