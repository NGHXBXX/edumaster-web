import { useState } from 'react';
import type { Edition, ExportFormat, GeneratedMaterial } from '../types';
import { EXPORT_FORMATS, FORMAT_EXT, joinContent } from '../types';
import { RichText } from './RichText';

interface ResultPanelProps {
  material: GeneratedMaterial | null;
  busy: boolean;
  error: string | null;
  exporting: boolean;
  onMaterialChange: (material: GeneratedMaterial) => void;
  onExport: (edition: Edition, format: ExportFormat) => Promise<void>;
  onSave: () => Promise<void>;
  onOpenClassroom: () => void;
}

export function ResultPanel({
  material,
  busy,
  error,
  exporting,
  onMaterialChange,
  onExport,
  onSave,
  onOpenClassroom,
}: ResultPanelProps) {
  const [editing, setEditing] = useState(false);
  const [edition, setEdition] = useState<Edition>('teacher');
  const [format, setFormat] = useState<ExportFormat>('PDF');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const hasMaterial = Boolean(material);
  const hasAnswers = Boolean(material && material.answers.trim());

  function toggleEditing() {
    setEditing((value) => !value);
  }

  function updateQuestions(questions: string) {
    if (!material) return;
    onMaterialChange({ ...material, questions, content: joinContent(questions, material.answers) });
  }

  function updateAnswers(answers: string) {
    if (!material) return;
    onMaterialChange({ ...material, answers, content: joinContent(material.questions, answers) });
  }

  async function handleCopy() {
    if (!material) return;
    const text = edition === 'teacher' ? material.content : material.questions;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      window.alert('复制失败，请手动选择文本复制');
    }
  }

  async function handleSave() {
    try {
      await onSave();
      setSaved(true);
      setTimeout(() => setSaved(false), 1600);
    } catch (cause) {
      window.alert(cause instanceof Error ? cause.message : '保存失败');
    }
  }

  return (
    <section className="panel result-panel">
      <div className="result-head">
        <div>
          <div className="eyebrow">GENERATED MATERIAL</div>
          <h2>生成结果</h2>
        </div>
        <div className="result-actions">
          <select value={edition} onChange={(event) => setEdition(event.target.value as Edition)}>
            <option value="teacher">教师版（含答案）</option>
            <option value="student">学生版（无答案）</option>
          </select>
          <select value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
            {EXPORT_FORMATS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button type="button" className="button button--secondary" onClick={toggleEditing} disabled={!hasMaterial}>
            {editing ? '完成编辑' : '编辑'}
          </button>
          <button type="button" className="button button--secondary" onClick={onOpenClassroom} disabled={!hasMaterial}>
            课堂模式
          </button>
          <button
            type="button"
            className="button button--primary"
            onClick={() => material && onExport(edition, format)}
            disabled={!hasMaterial || exporting}
          >
            {exporting ? '导出中……' : '下载'}
          </button>
          <button type="button" className="button button--secondary" onClick={handleCopy} disabled={!hasMaterial}>
            {copied ? '已复制' : '复制'}
          </button>
          <button type="button" className="button button--secondary" onClick={handleSave} disabled={!hasMaterial}>
            {saved ? '已保存' : '保存'}
          </button>
        </div>
      </div>

      {!material ? (
        <div className="result-placeholder">
          {busy ? (
            <div className="loading">生成中，通常需要 10～30 秒……</div>
          ) : (
            <div className="result-empty">{error ?? '填写教学意向后开始生成。'}</div>
          )}
        </div>
      ) : (
        <>
          {editing ? (
            <textarea
              className="editor"
              value={material.questions}
              onChange={(event) => updateQuestions(event.target.value)}
              spellCheck={false}
              aria-label="题目（可编辑）"
            />
          ) : (
            <RichText text={material.questions} className="result-view" />
          )}

          {hasAnswers && !editing && (
            <section className="answer-box">
              <div className="answer-head">
                <strong>教师答案与解析</strong>
                <span>仅教师可见，导出学生版时不包含</span>
              </div>
              <RichText text={material.answers} className="result-view result-view--answers" />
            </section>
          )}

          {hasAnswers && editing && (
            <textarea
              className="editor editor--small"
              value={material.answers}
              onChange={(event) => updateAnswers(event.target.value)}
              spellCheck={false}
              aria-label="答案（可编辑）"
            />
          )}

          <p className="hint">
            生成内容可点「编辑」直接修改后再导出；「课堂模式」可投到大屏用彩色笔批注（默认学生版，不投答案）。
            下载文件名：{material.title}-{edition === 'teacher' ? '教师版' : '学生版'}.{FORMAT_EXT[format]}
          </p>
        </>
      )}
    </section>
  );
}
