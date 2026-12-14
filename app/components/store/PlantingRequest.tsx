"use client";

import { useMemo, useState, useTransition } from "react";
import { submitPlantingRequest, type PlantingRequestResult } from "../../actions/orders";
import { treesForArea } from "../../lib/pricing";
import { normalizePhone } from "../../lib/format";
import { useLang } from "../LangProvider";
import { Thumb } from "./Thumb";
import { CheckIcon, MinusIcon, PlusIcon, WhatsAppIcon } from "../icons";

export type PlantingTreeOption = {
  id: number;
  nameAr: string;
  nameEn: string;
  sizeAr: string;
  sizeEn: string;
  imageUrl: string;
  areaPerUnit: number | null;
};

export type PlantingBundleOption = {
  id: number;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  imageUrl: string;
  treeCount: number;
};

const FEDDAN_M2 = 4200;

/** The planting flow: pick your area, see the trees that suit it, optionally choose, and send a request. Prices are confirmed after a site visit. */
export function PlantingRequest({
  trees,
  bundles,
  whatsapp,
}: {
  trees: PlantingTreeOption[];
  bundles: PlantingBundleOption[];
  whatsapp: string;
}) {
  const { t, lang } = useLang();
  const [unit, setUnit] = useState<"m2" | "feddan">("m2");
  const [areaInput, setAreaInput] = useState("");
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [bundleIds, setBundleIds] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<NonNullable<PlantingRequestResult["errors"]>>({});
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const areaM2 = useMemo(() => {
    const n = Number(areaInput);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(unit === "feddan" ? n * FEDDAN_M2 : n);
  }, [areaInput, unit]);

  const wa = normalizePhone(whatsapp)
    ? `https://wa.me/${normalizePhone(whatsapp)}`
    : "";

  const nameOf = (o: { nameAr: string; nameEn: string }) => (lang === "ar" ? o.nameAr : o.nameEn);

  const toggleTree = (tree: PlantingTreeOption) => {
    setSelected((current) => {
      const next = { ...current };
      if (next[tree.id] !== undefined) delete next[tree.id];
      else {
        const fits = treesForArea(areaM2, tree.areaPerUnit);
        next[tree.id] = fits && fits > 0 ? Math.min(fits, 500) : 1;
      }
      return next;
    });
  };

  const setQuantity = (id: number, value: number) => {
    setSelected((current) => ({ ...current, [id]: Math.min(500, Math.max(1, Math.floor(value) || 1)) }));
  };

  const toggleBundle = (id: number) => {
    setBundleIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  };

  const submit = () => {
    setErrors({});
    startTransition(async () => {
      const result = await submitPlantingRequest({
        name,
        phone,
        city,
        notes,
        area: areaM2,
        trees: Object.entries(selected).map(([id, quantity]) => ({ id: Number(id), quantity })),
        bundles: bundleIds,
        lang,
      });
      if (result.ok) setDone(true);
      else setErrors(result.errors ?? { form: t("تعذر إرسال الطلب.", "The request could not be sent.") });
    });
  };

  if (done) {
    return (
      <div className="rounded-[var(--radius-panel)] bg-forest p-8 text-white md:p-12">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-mint text-forest">
          <CheckIcon size={28} />
        </span>
        <h2 className="mt-5 text-2xl font-bold md:text-3xl">{t("وصل طلبك، وهنكلمك.", "We have your request. We'll call you.")}</h2>
        <p className="mt-3 max-w-xl text-sm leading-8 text-white/85">
          {t(
            "فريق جنان هيكلمك على الموبايل اللي سجلته نراجع المساحة والشجر المختار، ونحدد ميعاد المعاينة ونبعتلك عرض السعر.",
            "The Genaan team will call the mobile number you gave us to review your area and tree choices, arrange a site visit, and send you a quote.",
          )}
        </p>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-light mt-6">
            <WhatsAppIcon size={18} />
            {t("كلمنا على واتساب", "Message us on WhatsApp")}
          </a>
        )}
      </div>
    );
  }

  const err = (key: keyof typeof errors) => (errors[key] ? <p className="mt-1.5 text-sm text-danger">{errors[key]}</p> : null);

  return (
    <div className="space-y-10">
      {/* Step 1 — the area */}
      <section className="rounded-[var(--radius-panel)] border border-line-soft bg-white p-6 md:p-8" aria-labelledby="area-heading">
        <h2 id="area-heading" className="text-2xl font-bold">
          <span className="num me-2 inline-grid h-8 w-8 place-items-center rounded-full bg-harvest text-sm text-white">1</span>
          {t("حدد مساحة الأرض", "Start with your area")}
        </h2>
        <p className="mt-2 text-sm leading-7 text-moss">
          {t(
            "اكتب مساحة الحديقة أو الأرض، وهنرى لك الشجر المناسب للمساحة دي.",
            "Enter your garden or land area and we'll show the trees that suit it.",
          )}
        </p>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="label">{unit === "m2" ? t("المساحة بالمتر المربع", "Area in square metres") : t("المساحة بالفدان", "Area in feddans")}</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              className="field num mt-1 w-40 text-start"
            />
          </label>
          <div role="group" aria-label={t("وحدة المساحة", "Area unit")} className="flex overflow-hidden rounded-[var(--radius-control)] border border-line">
            {(["m2", "feddan"] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                onClick={() => setUnit(u)}
                className={`px-4 py-2.5 text-sm font-semibold ${unit === u ? "bg-forest text-white" : "bg-white text-forest hover:bg-mist/60"}`}
              >
                {u === "m2" ? t("م²", "m²") : t("فدان", "feddan")}
              </button>
            ))}
          </div>
          {areaM2 > 0 && (
            <p className="num rounded-lg bg-mist px-3 py-2 text-sm font-semibold text-canopy">
              {unit === "feddan"
                ? t(`≈ ${areaM2.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} م²`, `≈ ${areaM2.toLocaleString("en-US")} m²`)
                : t(
                    `≈ ${(areaM2 / FEDDAN_M2).toFixed(2)} فدان`,
                    `≈ ${(areaM2 / FEDDAN_M2).toFixed(2)} feddan`,
                  )}
            </p>
          )}
        </div>
        {err("area")}
      </section>

      {/* Step 2 — the trees that suit the area, without prices */}
      <section aria-labelledby="trees-heading">
        <h2 id="trees-heading" className="text-2xl font-bold">
          <span className="num me-2 inline-grid h-8 w-8 place-items-center rounded-full bg-harvest text-sm text-white">2</span>
          {t("الشجر المتاح للزراعة", "Trees available for planting")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-moss">
          {t(
            "الأسعار بتتحدد بعد المعاينة وحسب الأصناف والمقاسات المتاحة وقت التنفيذ. اختار اللي يعجبك أو سيب الاختيار علينا.",
            "Prices are set after the site visit, depending on the varieties and sizes available at the time. Pick what you like, or leave the choice to us.",
          )}
        </p>

        {areaM2 <= 0 ? (
          <p className="mt-6 rounded-[var(--radius-card)] border border-dashed border-line p-10 text-center text-moss">
            {t("اكتب مساحتك في الخطوة الأولى علشان تشوف الشجر المناسب.", "Enter your area in step 1 to see the trees that suit it.")}
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {trees.map((tree) => {
              const isSelected = selected[tree.id] !== undefined;
              const fits = treesForArea(areaM2, tree.areaPerUnit);
              return (
                <li key={tree.id} className={`flex flex-col overflow-hidden rounded-[var(--radius-card)] border bg-white ${isSelected ? "border-harvest" : "border-line-soft"}`}>
                  <Thumb src={tree.imageUrl} alt={nameOf(tree)} service="planting" className="aspect-[4/3] w-full" />
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="text-base font-bold leading-6">{nameOf(tree)}</h3>
                    {(tree.sizeAr || tree.sizeEn) && <p className="text-sm text-moss">{lang === "ar" ? tree.sizeAr : tree.sizeEn}</p>}
                    <p className="mt-1.5 text-xs font-semibold text-harvest-deep">{t("متاح للزراعة", "Available for planting")}</p>
                    {fits !== null && fits > 0 && (
                      <p className="num mt-1.5 rounded-lg bg-mist px-2.5 py-1.5 text-xs font-semibold text-canopy">
                        {t(
                          `مساحتك تكفي حوالي ${fits.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} شجرة`,
                          `Your area fits about ${fits.toLocaleString("en-US")} trees`,
                        )}
                      </p>
                    )}
                    <div className="mt-auto pt-4">
                      {isSelected ? (
                        <div className="flex items-center gap-2">
                          <div className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-line bg-white">
                            <button
                              type="button"
                              onClick={() => setQuantity(tree.id, selected[tree.id] - 1)}
                              className="grid h-full w-9 place-items-center text-forest"
                              aria-label={t(`تقليل ${nameOf(tree)}`, `Fewer ${nameOf(tree)}`)}
                            >
                              <MinusIcon size={16} />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={500}
                              value={selected[tree.id]}
                              onChange={(e) => setQuantity(tree.id, Number(e.target.value))}
                              className="num h-full w-12 border-x border-line bg-transparent text-center text-sm font-semibold focus:outline-none"
                              aria-label={t(`عدد ${nameOf(tree)}`, `Number of ${nameOf(tree)}`)}
                            />
                            <button
                              type="button"
                              onClick={() => setQuantity(tree.id, selected[tree.id] + 1)}
                              className="grid h-full w-9 place-items-center text-forest"
                              aria-label={t(`زيادة ${nameOf(tree)}`, `More ${nameOf(tree)}`)}
                            >
                              <PlusIcon size={16} />
                            </button>
                          </div>
                          <button type="button" onClick={() => toggleTree(tree)} className="btn btn-ghost btn-sm text-danger">
                            {t("إلغاء", "Remove")}
                          </button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => toggleTree(tree)} className="btn btn-outline btn-sm w-full">
                          <PlusIcon size={16} />
                          {t("أضف للطلب", "Add to request")}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {bundles.length > 0 && areaM2 > 0 && (
          <div className="mt-10">
            <h3 className="text-lg font-bold">{t("أو باقة زراعة جاهزة على قد مساحتك", "Or a ready planting bundle for your area")}</h3>
            <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {bundles.map((b) => {
                const isSelected = bundleIds.includes(b.id);
                return (
                  <li key={b.id} className={`overflow-hidden rounded-[var(--radius-card)] border bg-white ${isSelected ? "border-harvest" : "border-line-soft"}`}>
                    <div className="flex items-stretch gap-4 p-4">
                      <Thumb src={b.imageUrl} alt="" service="planting" className="h-20 w-20 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold leading-6">{nameOf(b)}</p>
                        <p className="num text-sm text-moss">
                          {t(
                            `${b.treeCount.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} شجرة`,
                            `${b.treeCount.toLocaleString("en-US")} trees`,
                          )}
                        </p>
                        <p className="text-xs font-semibold text-harvest-deep">{t("السعر بعد المعاينة", "Priced after the site visit")}</p>
                        <button
                          type="button"
                          onClick={() => toggleBundle(b.id)}
                          className={`btn btn-sm mt-3 ${isSelected ? "btn-outline text-danger" : "btn-harvest"}`}
                        >
                          {isSelected ? t("إلغاء الاختيار", "Deselect") : t("اختر الباقة", "Choose bundle")}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* Step 3 — contact and send */}
      <section className="rounded-[var(--radius-panel)] border border-line-soft bg-white p-6 md:p-8" aria-labelledby="contact-heading">
        <h2 id="contact-heading" className="text-2xl font-bold">
          <span className="num me-2 inline-grid h-8 w-8 place-items-center rounded-full bg-harvest text-sm text-white">3</span>
          {t("ابعت الطلب", "Send the request")}
        </h2>
        <p className="mt-2 text-sm leading-7 text-moss">
          {t("هنكلمك نراجع التفاصيل ونحدد ميعاد المعاينة.", "We'll call you to confirm the details and arrange the site visit.")}
        </p>
        {errors.form && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-danger">{errors.form}</p>}
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("الاسم", "Name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="field mt-1" />
            {err("name")}
          </label>
          <label className="block">
            <span className="label">{t("الموبايل", "Mobile")}</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" dir="ltr" placeholder="01xxxxxxxxx" className="field mt-1 text-start" />
            {err("phone")}
          </label>
          <label className="block">
            <span className="label">{t("المدينة / المنطقة (اختياري)", "City / area (optional)")}</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="field mt-1" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">{t("ملاحظات (اختياري)", "Notes (optional)")}</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder={t("مثلًا: نوع التربة، مصدر الري، أصناف مفضلة…", "For example: soil type, water source, preferred varieties…")}
              className="field mt-1"
            />
          </label>
        </div>
        <button type="button" onClick={submit} disabled={pending} className="btn btn-harvest mt-6">
          {pending ? t("بنبعت…", "Sending…") : t("ابعت طلب الزراعة", "Send planting request")}
        </button>
        <p className="mt-3 text-xs text-moss">
          {t("اختيار الشجر اختياري — تقدر تسيب الاختيار علينا بعد المعاينة.", "Choosing trees is optional — you can leave the choice to us after the visit.")}
        </p>
      </section>
    </div>
  );
}
