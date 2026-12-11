import type { ComponentConfig } from "@puckeditor/core";
import { MenuView } from "@/components/preview/menu-view";
import { ContactView } from "@/components/preview/contact-view";
import { safeImageSrc } from "@/lib/safe-url";
import { imageToDataUrl } from "@/lib/image-upload";
import { parseFields } from "@/lib/data-blocks";
import type { ContactBlock, MenuBlock } from "@/lib/types/blocks";

const wrap = { padding: "64px 20px", maxWidth: 1100, margin: "0 auto", minWidth: 0, overflow: "hidden" } as const;
const T = (label: string) => ({ type: "text", label }) as const;
const A = (label: string) => ({ type: "textarea", label }) as const;

/** Link field with an upload button: the photo is kept in the draft as base64 and becomes a file in the site folder on publish. */
const UploadField = (label: string) =>
  ({
    type: "custom",
    label,
    render: ({ value, onChange }: { value?: string; onChange: (v: string) => void }) => (
      <div style={{ display: "grid", gap: 8 }}>
        <input
          type="text"
          dir="ltr"
          value={value?.startsWith("data:") ? "" : (value ?? "")}
          placeholder={value?.startsWith("data:") ? "Uploaded photo ✓" : "https://…"}
          onChange={(e) => onChange(e.target.value)}
          style={{ width: "100%", padding: "10px 12px", border: "1px solid #ddd", borderRadius: 8, font: "inherit" }}
        />
        <label style={{ display: "inline-flex", minHeight: 44, alignItems: "center", justifyContent: "center", border: "1px solid #ddd", borderRadius: 8, cursor: "pointer", fontSize: 14 }}>
          Upload a photo
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: "none" }}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                onChange(await imageToDataUrl(f));
              } catch (err) {
                alert(err instanceof Error ? err.message : "Upload failed");
              }
            }}
          />
        </label>
      </div>
    ),
  }) as never;

export type MenuProps = Omit<MenuBlock, "kind" | "style" | "id">;
export const Menu: ComponentConfig<MenuProps & { id: string }> = {
  label: "Menu / Catalog",
  fields: {
    id: { type: "text", visible: false } as never,
    title: T("Title"),
    currency: T("Currency (EGP / ج.م)"),
    view: { type: "select", label: "Layout", options: [{ label: "Tabs", value: "tabs" }, { label: "List", value: "list" }, { label: "Grid with photos", value: "grid" }, { label: "Compact", value: "compact" }] },
    categories: {
      type: "array",
      label: "Categories",
      getItemSummary: (c: { name?: string }) => c.name || "Category",
      defaultItemProps: { name: "New category", items: [] },
      arrayFields: {
        name: T("Category name"),
        items: {
          type: "array",
          label: "Items",
          getItemSummary: (i: { name?: string; price?: string }) => `${i.name || "Item"} ${i.price || ""}`.trim(),
          defaultItemProps: { name: "New item", description: "", price: "0", image: "", badge: "", available: true },
          arrayFields: {
            name: T("Name"),
            description: A("Description"),
            price: T("Price"),
            image: UploadField("Photo"),
            badge: T("Badge (New, Spicy…)"),
            available: { type: "radio", label: "Available", options: [{ label: "Yes", value: true }, { label: "Sold out", value: false }] },
          },
        },
      },
    },
  },
  defaultProps: {
    id: "",
    title: "Our menu",
    currency: "EGP",
    view: "tabs",
    categories: [{ name: "Favourites", items: [{ name: "House special", description: "Our best seller.", price: "85", image: "", badge: "New", available: true }] }],
  },
  render: ({ id: _id, ...p }) => {
    void _id;
    return (
      <section id="menu" style={wrap}>
        <MenuView block={{ id: "m", kind: "menu", style: "light", ...(p as MenuProps) } as MenuBlock} muted="opacity-70" />
      </section>
    );
  },
};

export type ContactProps = Omit<ContactBlock, "kind" | "style" | "id">;
export const Contact: ComponentConfig<ContactProps & { id: string }> = {
  label: "Contact & hours",
  fields: {
    id: { type: "text", visible: false } as never,
    title: T("Title"),
    phone: T("Phone"),
    whatsapp: T("WhatsApp"),
    address: T("Address"),
    mapUrl: T("Map link"),
    qrUrl: T("QR code points to"),
    hours: { type: "array", label: "Opening hours", getItemSummary: (h: { day?: string }) => h.day || "Hours", defaultItemProps: { day: "Daily", time: "9:00 – 17:00" }, arrayFields: { day: T("Days"), time: T("Time") } },
  },
  defaultProps: { id: "", title: "Visit us", phone: "", whatsapp: "", address: "", mapUrl: "", qrUrl: "", hours: [{ day: "Daily", time: "9:00 – 17:00" }] },
  render: ({ id: _id, ...p }) => {
    void _id;
    return (
      <section id="contact" style={wrap}>
        <ContactView block={{ id: "c", kind: "contact", style: "light", ...(p as ContactProps) } as ContactBlock} muted="opacity-70" />
      </section>
    );
  },
};

export const ImageBlock: ComponentConfig<{ id: string; src: string; alt: string; caption: string }> = {
  label: "Image",
  fields: { id: { type: "text", visible: false } as never, src: UploadField("Image"), alt: T("Describe the image"), caption: T("Caption") },
  defaultProps: { id: "", src: "", alt: "", caption: "" },
  render: ({ src, alt, caption }) => {
    const s = safeImageSrc(src);
    return (
      <figure style={{ margin: 0, padding: "24px var(--site-gutter, 24px)" }}>
        {s ? (
           
          <img src={s} alt={alt} style={{ display: "block", width: "100%", maxWidth: 960, margin: "0 auto", borderRadius: 16 }} />
        ) : (
          <div style={{ height: 220, borderRadius: 16, background: "var(--site-color-background-subtle, #f5f5f5)", display: "grid", placeItems: "center", opacity: 0.7 }}>Add an image link</div>
        )}
        {caption ? <figcaption style={{ textAlign: "center", marginTop: 8, opacity: 0.7 }}>{caption}</figcaption> : null}
      </figure>
    );
  },
};

export type DataFormProps = { id: string; collection: string; title: string; fields: string; submitLabel: string; successText: string };
const inputStyle = { width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(128,128,128,.35)", font: "inherit", background: "transparent", color: "inherit" } as const;

/** Backend form: posts to the site's own D1 collection (Dynamic plan). The integration script binds it on the published page. */
export const DataForm: ComponentConfig<DataFormProps> = {
  label: "Data form (backend)",
  fields: {
    id: { type: "text", visible: false } as never,
    collection: T("Collection name (a-z, e.g. bookings)"),
    title: T("Title"),
    fields: A("Fields: key:Label, key:Label (e.g. name:الاسم, phone:الموبايل, notes:ملاحظات)"),
    submitLabel: T("Button text"),
    successText: T("Success message"),
  },
  defaultProps: { id: "", collection: "bookings", title: "احجز دلوقتي", fields: "name:الاسم, phone:الموبايل, notes:ملاحظات", submitLabel: "إرسال", successText: "وصلنا طلبك، هنكلمك قريب." },
  render: ({ id: _id, collection, title, fields, submitLabel, successText }) => {
    void _id;
    return (
      <section style={wrap}>
        <form data-ws-collection={collection} data-ws-ok={successText} style={{ maxWidth: 560, margin: "0 auto", display: "grid", gap: 12 }}>
          {title ? <h2 style={{ margin: 0 }}>{title}</h2> : null}
          {parseFields(fields).map((f) => (
            <label key={f.key} style={{ display: "grid", gap: 6 }}>
              <span>{f.label}</span>
              {f.kind === "textarea" ? <textarea name={f.key} rows={3} maxLength={2000} style={inputStyle} /> : <input name={f.key} type={f.kind} maxLength={2000} style={inputStyle} />}
            </label>
          ))}
          <button type="submit" style={{ padding: "13px 18px", borderRadius: 12, border: 0, font: "inherit", fontWeight: 700, cursor: "pointer", background: "var(--site-color-primary, #111)", color: "var(--site-color-on-primary, #fff)" }}>{submitLabel}</button>
          <p data-ws-msg role="status" style={{ margin: 0, minHeight: 20 }} />
        </form>
      </section>
    );
  },
};

export type DataListProps = { id: string; collection: string; title: string; empty: string };

/** Shows records from a D1 collection (for example reviews). Reading is switched on automatically when the page is saved. */
export const DataList: ComponentConfig<DataListProps> = {
  label: "Data list (backend)",
  fields: { id: { type: "text", visible: false } as never, collection: T("Collection name (a-z)"), title: T("Title"), empty: T("Text when empty") },
  defaultProps: { id: "", collection: "reviews", title: "آراء العملاء", empty: "لسه مفيش بيانات." },
  render: ({ id: _id, collection, title, empty }) => {
    void _id;
    return (
      <section style={wrap}>
        {title ? <h2 style={{ marginTop: 0 }}>{title}</h2> : null}
        <div data-ws-list={collection} data-ws-empty={empty} style={{ display: "grid", gap: 12 }} />
      </section>
    );
  },
};
