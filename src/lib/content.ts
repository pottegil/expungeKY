// Typed readers for the generated content/ JSON. Nothing here alters text.
import site from "../../content/site.json";
import home from "../../content/pages/home.json";
import startHere from "../../content/pages/start-here.json";
import faq from "../../content/pages/faq.json";
import about from "../../content/pages/about.json";
import contact from "../../content/pages/contact.json";
import chargeLookup from "../../content/apps/charge-lookup.json";

export interface MenuItem { label: string; href: string | null; children: MenuItem[] }
export interface Heading { level: number; html: string }
export interface Button { label: string | null; href: string; icon?: string }
export interface FaqItem { index: number; anchor: string | null; questionHtml: string; answerHtml: string }
export interface FormField { name: string; type: string; required: boolean; label: string; requiredMarker: string | null }
export type Section =
  | { kind: "richtext" | "banner"; html: string }
  | ({ kind: "heading" } & Heading)
  | ({ kind: "button" } & Button)
  | { kind: "panel"; position: unknown; heading: Heading; body: string; button: Button }
  | { kind: "faq"; items: FaqItem[] }
  | { kind: "form"; fields: FormField[]; submitLabel: string; sendingLabel: string; noJsMessage: string };
export interface PageData { slug: string; title: string | null; documentTitle: string; sections: Section[] }

export const siteData = site as unknown as {
  siteTitle: string; homeHref: string; tagline: string; contactButton: { label: string; href: string }; menu: MenuItem[];
};
export const pages = {
  home: home as unknown as PageData,
  startHere: startHere as unknown as PageData,
  faq: faq as unknown as PageData,
  about: about as unknown as PageData,
  contact: contact as unknown as PageData,
};
export const chargeLookupData = chargeLookup as unknown as { app: { title: string }; screens: { body: string }[] };
