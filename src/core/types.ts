// أنواع بيانات المنهج والمشاهد — DEERA
// كل نص هنا منقول من الكتاب المدرسي، وكل عنصر يحمل رقم صفحته المطبوعة.

/** مصدر الإجابة: رسمي من نص الكتاب، أو استنتاجي مقترح من المحتوى */
export type AnswerKind = 'book' | 'inferred' | 'open';

export interface Media {
  src: string;          // مسار نسبي داخل public/media
  alt: string;
  caption?: string;     // نص التعليق كما في الكتاب (مثل: شكل ١ ...)
  /** نوع الوسيط: صورة الكتاب الأصلية / وثيقة / خريطة / رسم توضيحي تخيلي من الكتاب */
  kind?: 'photo' | 'document' | 'map' | 'illustration' | 'infographic' | 'chart';
  page?: number;        // الصفحة المطبوعة
  focus?: [number, number]; // نقطة تركيز الكاميرا (نسبة 0..1)
}

export interface Question {
  q: string;
  a?: string | string[];
  answerKind?: AnswerKind;
  /** نوع تفاعلي اختياري */
  type?: 'open' | 'mcq' | 'tf' | 'match' | 'order' | 'classify' | 'fill' | 'map';
  options?: string[];
  correct?: number | boolean | number[];
  pairs?: [string, string][];
  items?: string[];            // للترتيب (بالترتيب الصحيح)
  groups?: { name: string; items: string[] }[]; // للتصنيف
  blanks?: string[];           // لإكمال الفراغ
  lines?: string[];            // أسطر فرعية (مثل: الزمان / المكان)
  page?: number;
  label?: string;              // مثل: نشاط (١)
  media?: Media;
  /** نشاط الخريطة: الرموز ومواضعها الصحيحة (نسبة 0..100 على صورة الخريطة الصماء) */
  places?: { label: string; symbol: string; x: number; y: number }[];
  /** نصف قطر القبول في نشاط الخريطة (نسبة مئوية) */
  tolerance?: number;
}

export interface Item {
  title: string;
  text?: string;
  media?: Media;
  sub?: string[];
  icon?: string;        // رمز SVG داخلي اختياري
  q?: string;           // سؤال مصاحب
  tag?: string;
}

export interface TimelineEvent { date: string; title: string; text?: string; media?: Media; }

export interface MapLayer {
  id: string; name: string;
  /** عناصر الطبقة بإحداثيات نسبية على صورة الخريطة (0..100) */
  marks?: { x: number; y: number; label: string; text?: string }[];
  path?: { points: [number, number][]; label?: string; dashed?: boolean };
  areas?: { points: [number, number][]; label?: string; color?: string }[];
  color?: string;
  visible?: boolean;
}

export interface DiagramNode { id: string; text: string; sub?: string; kind?: 'cause' | 'effect' | 'core' | 'step' | 'note'; }

export type SceneKind =
  | 'opening' | 'objectives' | 'narrative' | 'definition' | 'panels' | 'items'
  | 'shahed' | 'activities' | 'timeline' | 'map' | 'diagram' | 'compare'
  | 'chart' | 'motion' | 'summary' | 'references' | 'quiz' | 'lens' | 'table' | 'model3d' | 'standards' | 'project' | 'ruler' | 'density' | 'story' | 'beforeafter';

export interface SceneBase {
  id: string;
  kind: SceneKind;
  title: string;
  page?: number | number[];      // الصفحة المطبوعة
  /** كلمات مفتاحية لتعرّف المفاهيم صوتيًا */
  voice?: string[];
  /** ملاحظات المعلم (من الكتاب أو توجيه تدريسي) */
  notes?: string;
  /** نص إضافي في رأس المشهد */
  lead?: string;
  media?: Media;
  /** أقسام الدرس التي يغطيها هذا المشهد — لسجل المطابقة */
  covers?: string[];
}

export interface StoryCast { id: string; name: string; color?: string; side?: 'a' | 'b'; }
/** مرحلة من القصة: سطر لشخصية أو للراوي، أو وقفة سؤال للمتعلمين، أو خلاصة من الكتاب */
export interface StoryBeat { who?: string; focus?: string; text?: string; place?: string; ask?: string; moral?: string; answer?: string; media?: Media; }
export interface Scene extends SceneBase {
  cast?: StoryCast[];
  beats?: StoryBeat[];
  // حقول متنوعة حسب النوع
  paragraphs?: string[];
  verse?: { text: string; ref: string };
  term?: string;
  definition?: string;
  items?: Item[];
  layout?: 'row' | 'grid' | 'stack' | 'ring';
  questions?: Question[];
  events?: TimelineEvent[];
  layers?: MapLayer[];
  approximate?: boolean;
  nodes?: DiagramNode[];
  edges?: [string, string][];
  diagramStyle?: 'flow' | 'cause-effect' | 'concept' | 'cycle' | 'tree';
  columns?: { title: string; points: string[]; media?: Media }[];
  chart?: { type: 'bar' | 'pie' | 'line'; unit?: string; data: { label: string; value: number }[]; source?: string };
  frames?: MotionFrame[];
  table?: { head: string[]; rows: string[][] };
  model?: string;
  extra?: any;
}

/** لقطة من مشهد موشن جرافيك برمجي */
export interface MotionFrame {
  text: string;
  sub?: string;
  media?: Media;
  zoom?: [number, number, number]; // x%, y%, scale
  dur?: number;                     // ثوانٍ
  icon?: string;
}

export interface Lesson {
  id: string;          // u1l1
  unit: number;
  no: number;
  title: string;
  pages: [number, number];   // الصفحات المطبوعة
  learn: string[];           // سنتعلم في هذا الدرس
  cover?: Media;
  scenes: Scene[];
  status?: 'ready' | 'draft';
}

export interface Unit {
  no: number;
  title: string;
  color: string;
  pages: [number, number];
  cover?: Media;
  standards?: { field: string; items: { text: string; indicators: string }[] }[];
  lessons: { no: number; title: string; page: number; load: () => Promise<{ default: Lesson }> }[];
  extras: { id: string; title: string; page: number; load: () => Promise<{ default: Lesson }> }[];
}

export const PDF_OFFSET = 1; // رقم الصفحة الرقمية = المطبوعة + 1
