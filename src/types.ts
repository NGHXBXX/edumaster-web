export type GenType = 'lesson' | 'exam' | 'questions';

export const TYPE_NAME: Record<GenType, string> = {
  lesson: '教学设计',
  exam: '试卷',
  questions: '随堂题',
};

export const SUBJECTS = ['语文', '数学', '英语', '物理', '化学', '生物', '历史', '地理', '道德与法治', '科学'];
export const TEXTBOOKS = ['人教版', '北师大版', '苏教版', '部编版', '沪教版', '外研版', '其他版本'];
export const GRADES = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '七年级', '八年级', '九年级', '高一', '高二', '高三'];

export interface FormState {
  subject: string;
  textbook: string;
  grade: string;
  topic: string;
  objective: string;
  type: GenType;
}

export const INITIAL_FORM: FormState = {
  subject: '数学',
  textbook: '人教版',
  grade: '八年级',
  topic: '',
  objective: '',
  type: 'lesson',
};

/** 后端 /api/generations 的响应 */
export interface GenerationResponse {
  type: string;
  questions: string;
  answers: string;
  content: string;
}

/** 前端持有的生成结果（含自动生成的标题） */
export interface GeneratedMaterial {
  title: string;
  type: GenType;
  questions: string;
  answers: string;
  content: string;
}

export type ExportFormat = 'MARKDOWN' | 'HTML' | 'PDF' | 'DOC' | 'EXCEL';

export type Edition = 'student' | 'teacher';

export const EXPORT_FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'MARKDOWN', label: 'Markdown (.md)' },
  { value: 'HTML', label: 'HTML (.html)' },
  { value: 'PDF', label: 'PDF (.pdf)' },
  { value: 'DOC', label: 'Word (.docx)' },
  { value: 'EXCEL', label: 'Excel (.xlsx)' },
];

export const FORMAT_EXT: Record<ExportFormat, string> = {
  MARKDOWN: 'md',
  HTML: 'html',
  PDF: 'pdf',
  DOC: 'docx',
  EXCEL: 'xlsx',
};

export interface LoginResponse {
  username: string;
}

/** 已保存材料的列表项 */
export interface SavedSummary {
  id: string;
  title: string;
  subject: string;
  grade: string;
  type: string;
  createdAt: number;
  questionChars: number;
  hasAnswers: boolean;
}

/** 已保存材料的完整内容 */
export interface SavedMaterial {
  id: string;
  title: string;
  subject: string;
  grade: string;
  type: GenType;
  questions: string;
  answers: string;
  createdAt: number;
}

export function savedToGenerated(material: SavedMaterial): GeneratedMaterial {
  return {
    title: material.title,
    type: material.type,
    questions: material.questions,
    answers: material.answers,
    content: joinContent(material.questions, material.answers),
  };
}

/** 拼接导出用的完整内容：题目 + 答案 */
export function joinContent(questions: string, answers: string): string {
  const q = questions.trim();
  const a = answers.trim();
  return a ? `${q}\n\n${a}` : q;
}

/** 生成结果标题：八年级数学-一次函数-教学设计 */
export function buildTitle(form: FormState): string {
  const topic = form.topic.trim() || '未命名课题';
  return `${form.grade}${form.subject}-${topic}-${TYPE_NAME[form.type]}`;
}
