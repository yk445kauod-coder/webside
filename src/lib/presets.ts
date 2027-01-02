// Ready templates: a composition of components plus Arabic starting content.
import { VOCABS, newBlock, type Doc, type Library, type Vocab } from "./blocks";

const LAYOUTS = [["headers/1", "sections/1", "feature-grids/1", "product-cards/1", "testimonials/1", "ctas/1", "footers/1"], ["announcements/1", "headers/2", "ctas/2", "sections/3", "product-collections/1", "faqs/1", "contact-forms/1", "footers/2"], ["headers/3", "sections/5", "stats/1", "feature-grids/3", "team-sections/1", "pricing/1", "newsletter-signup/1", "footers/3"]];

export const PRESETS: { key: string; label: string; accent: string; vocab: Vocab }[] = [
  {"key": "cafe", "label": "كافيه", "accent": "amber", "vocab": {"name": "كافيه", "headline": "قهوة على مزاجك", "about": "حبوب مختارة وقعدة مريحة من الصبح لآخر الليل.", "items": ["إسبريسو", "لاتيه", "حلويات طازة", "قعدة هادية"], "cta": "اطلب دلوقتي"}},
  {"key": "restaurant", "label": "مطعم", "accent": "red", "vocab": {"name": "مطعم", "headline": "أكل بيت بطعم يفرق", "about": "أطباق بتتعمل طازة بمكونات مختارة كل يوم.", "items": ["المشويات", "الأطباق الرئيسية", "المقبلات", "التوصيل"], "cta": "شوف المنيو"}},
  {"key": "shop", "label": "متجر", "accent": "violet", "vocab": {"name": "متجر", "headline": "كل اللي بتدوّر عليه", "about": "منتجات مختارة بعناية وتوصيل لحد بابك.", "items": ["وصل حديثاً", "الأكثر مبيعاً", "العروض", "هدايا"], "cta": "تسوّق الآن"}},
  {"key": "clinic", "label": "عيادة", "accent": "sky", "vocab": {"name": "عيادة", "headline": "صحتك في إيد أمينة", "about": "كشف دقيق ومتابعة مستمرة ومواعيد منظمة.", "items": ["الكشف", "المتابعة", "التحاليل", "الاستشارات"], "cta": "احجز موعد"}},
  {"key": "salon", "label": "صالون وتجميل", "accent": "rose", "vocab": {"name": "صالون وتجميل", "headline": "اعتني بنفسك", "about": "خبرة واهتمام بالتفاصيل في كل زيارة.", "items": ["قص وتصفيف", "العناية بالبشرة", "الأظافر", "عروض العرايس"], "cta": "احجزي دلوقتي"}},
  {"key": "gym", "label": "جيم", "accent": "orange", "vocab": {"name": "جيم", "headline": "ابدأ تغييرك النهارده", "about": "أجهزة حديثة ومدربين معاك خطوة بخطوة.", "items": ["تمارين القوة", "اللياقة", "حصص جماعية", "مدرب خاص"], "cta": "اشترك"}},
  {"key": "company", "label": "شركة", "accent": "indigo", "vocab": {"name": "شركة", "headline": "حلول تكبّر شغلك", "about": "فريق متخصص بيحوّل أفكارك لنتايج.", "items": ["الاستشارات", "التصميم", "التطوير", "الدعم"], "cta": "كلّمنا"}},
  {"key": "realestate", "label": "عقارات", "accent": "emerald", "vocab": {"name": "عقارات", "headline": "بيتك الجديد يبدأ من هنا", "about": "وحدات متنوعة ومعاينة قبل أي قرار.", "items": ["شقق للبيع", "شقق للإيجار", "محلات", "أراضي"], "cta": "احجز معاينة"}},
  {"key": "portfolio", "label": "معرض أعمال", "accent": "stone", "vocab": {"name": "معرض أعمال", "headline": "شغل بيتكلم عن نفسه", "about": "مشاريع مختارة بتوضّح أسلوبي وخبرتي.", "items": ["هوية بصرية", "تصوير", "مواقع", "إعلانات"], "cta": "ابدأ مشروعك"}},
  {"key": "academy", "label": "سنتر تعليمي", "accent": "teal", "vocab": {"name": "سنتر تعليمي", "headline": "اتعلّم بطريقة تفهمك", "about": "شرح واضح ومتابعة ومجموعات صغيرة.", "items": ["الكورسات", "المواعيد", "المدرسين", "الامتحانات"], "cta": "سجّل دلوقتي"}},
];
for (const p of PRESETS) VOCABS[p.key] = p.vocab;

export const vocabOf = (key: string): Vocab => VOCABS[key] ?? PRESETS[6].vocab;

export function fromPreset(key: string, layout: number, lib: Library): Doc {
  const p = PRESETS.find((x) => x.key === key) ?? PRESETS[6];
  const blocks = LAYOUTS[layout % LAYOUTS.length].filter((c) => lib[c]).map((c) => newBlock(c, lib, p.vocab));
  return { title: p.label, accent: p.accent, font: "Cairo", vocab: p.key, blocks };
}

export const LAYOUT_COUNT = LAYOUTS.length;
