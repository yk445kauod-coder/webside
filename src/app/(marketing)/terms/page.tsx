import { getT } from "@/lib/lang";
import type { Metadata } from "next";
import { PageShell, LegalSection } from "@/components/marketing/legal-shell";

export const metadata: Metadata = { title: "Terms of use", alternates: { canonical: "/terms" } };

export default async function TermsPage() {
  const t = await getT();
  return (
    <PageShell title={t("Terms of use")} intro="الشروط دي بتحكم استخدامك لـ WebSide. آخر تحديث: ديسمبر 2026.">
      <div dir="rtl">
        <LegalSection title="الخدمة">
          <p>WebSide منصة بتساعدك تبني موقع من قالب، تعدّله، وتنشره. الميزات والأسعار والحدود بتظهر في صفحة الأسعار وممكن تتغيّر، والتغيير مش بيمس فترة اشتراك مدفوعة شغالة.</p>
        </LegalSection>
        <LegalSection title="حسابك">
          <p>أنت مسؤول عن حسابك وكلمة السر. لازم تدّي بيانات صحيحة، ومينفعش تستخدم الحساب لحاجة مخالفة للقانون.</p>
        </LegalSection>
        <LegalSection title="المحتوى بتاعك">
          <p>المحتوى والصور والنصوص اللي بتحطها في موقعك ملكك، وأنت اللي مسؤول عن إن عندك الحق تستخدمها. بنحتفظ بحق إيقاف أي موقع فيه محتوى مضلل أو مسيء أو ينتهك حقوق غيرك.</p>
        </LegalSection>
        <LegalSection title="الاشتراك والدفع">
          <p>الدفع حالياً يدوي (تحويل على الطرق المعروضة في صفحة الاشتراكات). الاشتراك مدته 30 يوم من تاريخ اعتماد التحويل، والتجديد قبل الانتهاء بيتضاف على المدة المتبقية. التفعيل بيتم بعد مراجعة فريقنا للتحويل.</p>
          <p>مفيش استرداد بعد اعتماد الاشتراك وبدء المدة، إلا لو حصل خطأ من عندنا. ابعتلنا وهنبص في الحالة.</p>
        </LegalSection>
        <LegalSection title="الإتاحة">
          <p>بنحاول الخدمة تفضل شغالة، لكن مش بنضمن إنها مش هتتوقف أو تتأخر. ممكن نوقفها مؤقتاً للصيانة.</p>
        </LegalSection>
        <LegalSection title="إنهاء الحساب">
          <p>تقدر تمسح موقعك أو حسابك في أي وقت. ولو حصلت مخالفة للشروط ممكن نوقف الحساب.</p>
        </LegalSection>
        <LegalSection title="مسؤوليتنا">
          <p>الخدمة بتتقدم كما هي. مسؤوليتنا عن أي خسارة ملهاش تتعدى المبلغ اللي دفعته في آخر اشتراك.</p>
        </LegalSection>
        <LegalSection title="تواصل">
          <p>لأي سؤال عن الشروط ابعتلنا من صفحة الدعم داخل حسابك (الدعم والشكاوى)، وبنرد عليك هناك.</p>
        </LegalSection>
      </div>
    </PageShell>
  );
}
