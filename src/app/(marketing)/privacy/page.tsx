import { getT } from "@/lib/lang";
import type { Metadata } from "next";
import { PageShell, LegalSection } from "@/components/marketing/legal-shell";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const t = await getT();
  return (
    <PageShell title={t("Privacy policy")} intro="إيه البيانات اللي بنجمعها وبنستخدمها ليه. آخر تحديث: ديسمبر 2026.">
      <div dir="rtl">
        <LegalSection title="اللي بنجمعه">
          <p>البريد الإلكتروني واسمك واسم الموقع، وكلمة السر (بنخزّنها مشفّرة بشكل لا يمكن عكسه). ومحتوى مواقعك، وإثباتات التحويل اللي بترفعها للاشتراك.</p>
        </LegalSection>
        <LegalSection title="بنستخدمه في إيه">
          <p>عشان نشغّل حسابك ونبني وننشر مواقعك ونراجع الاشتراكات ونتواصل معاك بخصوص خدمتك. مش بنبيع بياناتك.</p>
        </LegalSection>
        <LegalSection title="الذكاء الاصطناعي">
          <p>لما بتطلب من المساعد يعدّل موقعك، نص طلبك والمحتوى المتعلق بيه بيتبعت لخدمة ذكاء اصطناعي خارجية عشان تنفّذ الطلب. متحطش فيه بيانات سرية.</p>
        </LegalSection>
        <LegalSection title="مين بيشوف بياناتك">
          <p>فريق WebSide للمراجعة والدعم، ومزودو الاستضافة اللي بنشغّل عليهم المنصة. المواقع المنشورة عامة بطبيعتها، أي حاجة تنشرها بيشوفها أي حد.</p>
        </LegalSection>
        <LegalSection title="الكوكيز">
          <p>بنستخدم كوكي جلسة ضروري لتسجيل الدخول فقط.</p>
        </LegalSection>
        <LegalSection title="حقوقك">
          <p>تقدر تطلب نسخة من بياناتك أو تمسح موقعك وحسابك. كلّمنا ونعمل ده.</p>
        </LegalSection>
        <LegalSection title="مصادر مفتوحة">
          <p>أيقونات Twemoji من Twitter/X تحت رخصة CC-BY 4.0، وأيقونات Lucide تحت رخصة ISC.</p>
        </LegalSection>
      </div>
    </PageShell>
  );
}
