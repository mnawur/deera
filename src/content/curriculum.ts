// فهرس المنهج — منقول من صفحة «المحتوى» في الكتاب (ص ٩–١٠)
import type { Unit } from '../core/types';

const L = (u: number, l: number) => () => import(`./u${u}/l${l}.ts`);
const X = (u: number, name: string) => () => import(`./u${u}/${name}.ts`);

/** الدروس التي اكتمل إنتاجها ومطابقتها؛ غيرها يظهر «قيد الإنتاج» ولا يُفتح */
export const READY = new Set<string>([
  'u1l1', 'u1l2', 'u1l3', 'u1l4', 'u1l5', 'u1eval', 'u1proj',
  'u2l1', 'u2l2', 'u2l3', 'u2l4', 'u2l5', 'u2eval', 'u3l1', 'u3l2', 'u3l3', 'u3l4', 'u3l5', 'u3eval', 'u4l1', 'u4l2', 'u4l3', 'u4l4', 'u4l5', 'u4eval', 'u5l1', 'u5l2', 'u5l3', 'u5l4', 'u5l5', 'u5eval',
]);

export const BOOK = {
  title: 'دولة الكويت: المسيرة والكيان',
  grade: 'الصف العاشر — المرحلة الثانوية',
  term: 'الفصل الدراسي الأول',
  year: '٢٠٢٦–٢٠٢٧م',
  edition: 'الطبعة الأولى',
  designer: 'أ. مناور خالد المطيري',
};

export const UNITS: Unit[] = [
  {
    no: 1, title: 'التاريخ: قراءة الماضي وفهم الحاضر', color: 'var(--u1)', pages: [13, 35],
    cover: { src: 'media/u1/cover.jpg', alt: 'غلاف الوحدة التعلمية الأولى', kind: 'illustration', page: 13 },
    lessons: [
      { no: 1, title: 'مفهوم علم التاريخ وخصائصه وأهميته وأركانه', page: 16, load: L(1, 1) },
      { no: 2, title: 'مصادر دراسة التاريخ وخطوات البحث فيه', page: 19, load: L(1, 2) },
      { no: 3, title: 'الباحث التاريخي وتحليل الحدث التاريخي', page: 22, load: L(1, 3) },
      { no: 4, title: 'دور التاريخ في بناء الهوية الوطنية وحمايتها', page: 25, load: L(1, 4) },
      { no: 5, title: 'التاريخ بين الحقيقة والتزييف وأثره في بناء الوعي المجتمعي', page: 28, load: L(1, 5) },
    ],
    extras: [
      { id: 'u1eval', title: 'تقويم الوحدة التعلمية الأولى', page: 32, load: X(1, 'eval') },
      { id: 'u1proj', title: 'مشروع الوحدة التعلمية', page: 34, load: X(1, 'project') },
    ],
  },
  {
    no: 2, title: 'الكويت من الجذور إلى الدولة الحديثة', color: 'var(--u2)', pages: [36, 65],
    lessons: [
      { no: 1, title: 'أرض الكويت الجذور الحضارية والتاريخية', page: 38, load: L(2, 1) },
      { no: 2, title: 'هجرة العتوب ونشأة نظام الحكم في الكويت', page: 42, load: L(2, 2) },
      { no: 3, title: 'حكام دولة الكويت مسيرة التحديات وصنع الإنجازات', page: 46, load: L(2, 3) },
      { no: 4, title: 'قادة دولة الكويت وصناعة التحول من الإمارة إلى الدولة الحديثة', page: 50, load: L(2, 4) },
      { no: 5, title: 'دولة الكويت المعاصرة: السيادة والدبلوماسية والعمل الإنساني', page: 54, load: L(2, 5) },
    ],
    extras: [{ id: 'u2eval', title: 'تقويم الوحدة التعلمية الثانية', page: 60, load: X(2, 'eval') }],
  },
  {
    no: 3, title: 'الجغرافيا وفهم العالم من حولنا', color: 'var(--u3)', pages: [66, 90],
    cover: { src: 'media/u3/cover.jpg', alt: 'غلاف الوحدة التعلمية الثالثة', kind: 'illustration', page: 65 },
    lessons: [
      { no: 1, title: 'مدخل إلى علم الجغرافيا وأهميتها ودور الجغرافي فيها', page: 68, load: L(3, 1) },
      { no: 2, title: 'الموقع الجغرافي وأثره في حياة الإنسان', page: 72, load: L(3, 2) },
      { no: 3, title: 'مظاهر السطح والمناخ وأثرهما في حياة الإنسان', page: 75, load: L(3, 3) },
      { no: 4, title: 'الحدود السياسية: نشأتها وأنواعها ووظائفها', page: 80, load: L(3, 4) },
      { no: 5, title: 'السكان في العالم وتوزيعهم الجغرافي', page: 84, load: L(3, 5) },
    ],
    extras: [{ id: 'u3eval', title: 'تقويم الوحدة التعلمية الثالثة', page: 87, load: X(3, 'eval') }],
  },
  {
    no: 4, title: 'جغرافيا الكويت: المكان وحياة الإنسان', color: 'var(--u4)', pages: [90, 115],
    cover: { src: 'media/u4/cover.jpg', alt: 'غلاف الوحدة التعلمية الرابعة', kind: 'illustration', page: 89 },
    lessons: [
      { no: 1, title: 'الموقع الجغرافي لدولة الكويت', page: 92, load: L(4, 1) },
      { no: 2, title: 'مظاهر سطح الأرض في دولة الكويت', page: 95, load: L(4, 2) },
      { no: 3, title: 'مناخ دولة الكويت', page: 100, load: L(4, 3) },
      { no: 4, title: 'حدود دولة الكويت ترسيخ السيادة ومواجهة التحديات', page: 104, load: L(4, 4) },
      { no: 5, title: 'سكان دولة الكويت النمو والتركيبة والتحديات', page: 107, load: L(4, 5) },
    ],
    extras: [{ id: 'u4eval', title: 'تقويم الوحدة التعلمية الرابعة', page: 111, load: X(4, 'eval') }],
  },
  {
    no: 5, title: 'النزاهة ومواجهة الجرائم المالية', color: 'var(--u5)', pages: [116, 138],
    cover: { src: 'media/u5/cover.jpg', alt: 'غلاف الوحدة التعلمية الخامسة', kind: 'illustration', page: 115 },
    lessons: [
      { no: 1, title: 'النزاهة ودورها في حماية المجتمع من الجريمة', page: 118, load: L(5, 1) },
      { no: 2, title: 'مواجهة الجريمة أهدافها وأدوار مؤسسات المجتمع', page: 121, load: L(5, 2) },
      { no: 3, title: 'جريمة السرقة مفهومها وأركانها وبعض أنواعها', page: 124, load: L(5, 3) },
      { no: 4, title: 'جريمة النصب والاحتيال مفهومها وأشكالها', page: 127, load: L(5, 4) },
      { no: 5, title: 'جريمة خيانة الأمانة مفهومها وأركانها وصورها', page: 131, load: L(5, 5) },
    ],
    extras: [{ id: 'u5eval', title: 'تقويم الوحدة التعلمية الخامسة', page: 134, load: X(5, 'eval') }],
  },
];

export const ORDINAL = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'];
export const ORDINAL_M = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
export const toAr = (n: number | string) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
