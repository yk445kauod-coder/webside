import type { Metadata } from "next";
import Link from "next/link";
import { BUSINESS_CATALOG } from "@/lib/template-business";

export const metadata: Metadata = { title: "القوالب" };


const PREMIUM: Array<[string, string]> = [
  ["restaurant", "مطعم"], ["cafe", "كافيه"], ["bakery", "حلويات"], ["salon", "صالون"], ["clinic", "عيادة"],
  ["gym", "جيم"], ["shop", "متجر أزياء"], ["portfolio", "بورتفوليو"], ["agency", "وكالة إبداعية"], ["jewellery", "مجوهرات"],
  ["dental", "أسنان"], ["law", "محاماة"], ["realestate", "عقارات"], ["hotel", "فندق"], ["school", "مدرسة"], ["wedding", "فرح"], ["autorepair", "ورشة سيارات"], ["cleaning", "تنظيف"], ["photographer", "مصور"], ["travel", "سياحة"],
];

function PremiumGallery() {
  return (
    <section className="mt-8">
      <ul className=" grid grid-cols-2 gap-4 lg:grid-cols-5">
        {PREMIUM.map(([key, label]) => (
          <li key={key} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/templates/premium/${key}/thumb.png`} alt={label} loading="lazy" className="aspect-[4/3] w-full object-cover object-top" />
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="font-semibold">{label}</span>
              <span className="flex items-center gap-3">
                <a href={`/templates/premium/${key}/index.html`} target="_blank" rel="noreferrer" className="text-sm font-medium text-muted underline">معاينة</a>
                <Link href={`/dashboard/templates/${key}`} className="rounded-lg bg-[#FD6B47] px-3 py-1.5 text-sm font-semibold text-white">استخدم</Link>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BusinessGallery() {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">قوالب بريميوم (Dynamic)</h2>
      <p className="mt-1 text-sm opacity-75">تصميمات حصرية بحركة وثلاثي الأبعاد، متاحة في باقة Dynamic.</p>
      <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BUSINESS_CATALOG.map((t) => (
          <li key={t.key} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
            <iframe src={`/api/templates/${t.key}/preview`} title={t.name} loading="lazy" tabIndex={-1} className="pointer-events-none h-52 w-full origin-top-left border-0" />
            <div className="flex items-center justify-between gap-2 p-3">
              <span><b className="block">{t.nameAr}</b><span className="text-xs text-muted">{t.system}</span></span>
              <span className="flex items-center gap-3">
                <a href={`/api/templates/${t.key}/preview`} target="_blank" rel="noreferrer" className="text-sm font-medium text-muted underline">معاينة</a>
                <Link href={`/dashboard/templates/${t.key}`} className="rounded-lg bg-[#FD6B47] px-3 py-1.5 text-sm font-semibold text-white">استخدم</Link>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TemplatesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6" dir="rtl">
      <h1 className="text-2xl font-bold sm:text-3xl">اختار قالب وابدأ</h1>
      <p className="mt-2 max-w-xl text-[15px] opacity-75">
        كل قالب جاهز بتصميمه وألوانه وحركته. احكيلنا عن شغلك والذكاء الاصطناعي بيكتب المحتوى، وبعدها تعدّل أي حاجة بإيدك.
      </p>
      <PremiumGallery />
      <BusinessGallery />
    </div>
  );
}
