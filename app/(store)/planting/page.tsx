import type { Metadata } from "next";
import Link from "next/link";
import { getBundles, getCatalog, getSettings } from "../../lib/data";
import { getLang, getT } from "../../lib/i18n-server";
import { pick } from "../../lib/format";
import { PLANTING_KINDS } from "../../lib/types";
import { bundleTreeCount } from "../../lib/pricing";
import { PlantingRequest } from "../../components/store/PlantingRequest";
import { RulerIcon, ShovelIcon, TruckIcon } from "../../components/icons";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: pick(lang, "زراعة الحدائق والأراضي", "Garden and land planting"),
    description: pick(
      lang,
      "حدد مساحة أرضك، شوف الشجر المناسب للزراعة، وابعت طلب وهنكلمك نحدد الأسعار بعد المعاينة.",
      "Enter your area, see the trees that suit it, and send a request. We'll call you to price it after a site visit.",
    ),
  };
}

export default async function PlantingPage() {
  const [{ t, lang }, bundles, catalog, settings] = await Promise.all([
    getT(),
    getBundles("planting"),
    getCatalog(),
    getSettings(),
  ]);
  const trees = catalog
    .filter((c) => PLANTING_KINDS.includes(c.kind))
    .map((c) => ({
      id: c.id,
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      sizeAr: c.sizeAr,
      sizeEn: c.sizeEn,
      imageUrl: c.imageUrl,
      areaPerUnit: c.areaPerUnit,
    }));
  const bundleOptions = bundles.map((b) => ({
    id: b.id,
    nameAr: b.nameAr,
    nameEn: b.nameEn,
    descriptionAr: b.descriptionAr,
    descriptionEn: b.descriptionEn,
    imageUrl: b.imageUrl,
    treeCount: bundleTreeCount(b),
  }));

  return (
    <>
      <header className="container-page pb-10 pt-12 md:pt-16">
        <h1 className="font-display max-w-3xl text-3xl leading-tight md:text-5xl">
          {t("نزرع حديقتك أو أرضك بالشجر.", "We plant your garden or land with trees.")}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-moss md:text-lg">
          {t(
            "حدد مساحة أرضك، وهنوريك الشجر المناسب لها. الأسعار بنحددها معاك بعد المعاينة، والطلب بيوصلك لفريقنا وهنكلمك.",
            "Start with your area and we'll show the trees that suit it. Prices are agreed with you after a site visit; your request goes straight to our team and we'll call you.",
          )}
        </p>
        <ul className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
          <li className="flex items-start gap-3">
            <RulerIcon className="mt-0.5 shrink-0 text-harvest-deep" />
            <span>{t("بنخطط أماكن الشجر والمسافات قبل الزراعة", "We plan positions and spacing before planting")}</span>
          </li>
          <li className="flex items-start gap-3">
            <ShovelIcon className="mt-0.5 shrink-0 text-harvest-deep" />
            <span>{t("الأسعار بعد المعاينة، بنراجعها معاك قبل أي تنفيذ", "Prices come after the visit and are agreed with you before any work")}</span>
          </li>
          <li className="flex items-start gap-3">
            <TruckIcon className="mt-0.5 shrink-0 text-harvest-deep" />
            <span>{t("التوصيل والزراعة من المشتل لحد الجورة", "Delivery and planting from our nursery to the pit")}</span>
          </li>
        </ul>
      </header>

      <section className="container-page pb-16">
        <PlantingRequest trees={trees} bundles={bundleOptions} whatsapp={settings.whatsapp} />
      </section>

      <section className="container-page pb-20">
        <div className="rounded-[var(--radius-panel)] bg-harvest-soft p-8 md:p-12">
          <h2 className="text-2xl font-bold md:text-3xl">{t("أرض أكبر من فدان؟", "More than a feddan?")}</h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-moss">
            {t(
              "للمزارع والكمباوندات بنعمل معاينة ونقترح الأصناف ونظام الزراعة والري المناسب، وبعدين نبعت عرض سعر.",
              "For farms and compounds we visit the site, suggest varieties and a planting layout, then send a quote.",
            )}
          </p>
          <Link href="/contact?topic=planting" className="btn btn-harvest mt-6">
            {t("اطلب معاينة وعرض سعر", "Request a site visit and quote")}
          </Link>
        </div>
      </section>
    </>
  );
}
