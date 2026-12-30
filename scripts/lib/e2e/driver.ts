// Drives the interview through its UI only: fields are found by the label the user sees, choices are clicked by their
// visible labels. Nothing here calls the engine in the page. Errors never carry answer values.
import { load } from "cheerio";
import { marked } from "marked";
import type { Locator, Page } from "playwright";
import type { Answers, App, Field, Screen } from "../../../src/engine/index.ts";

const TIMEOUT = 15_000;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** The words the user reads for a Markdown label. */
export const visibleText = (markdown: string): string => norm(load(`<body>${marked.parse(markdown ?? "", { async: false })}</body>`)("body").text());

export const screenSection = (page: Page): Locator => page.locator("main section[data-screen]");

export function screenForBlock(app: App, block: string): Screen {
  const s = app.content.screens.find((x) => x.blockId === block);
  if (!s) throw new Error(`no screen for block ${block}`);
  return s;
}

export async function currentScreenId(page: Page): Promise<string> {
  return (await screenSection(page).getAttribute("data-screen", { timeout: TIMEOUT })) ?? "";
}

export async function expectScreen(page: Page, id: string): Promise<void> {
  try {
    await page.locator(`main section[data-screen="${id}"]`).waitFor({ timeout: TIMEOUT });
  } catch {
    throw new Error(`expected screen ${id}, the page shows ${await currentScreenId(page).catch(() => "no screen")}`);
  }
}

interface Found {
  /** Position among `input[type=text], textarea`, or among `label`, inside the screen. */
  index: number;
  checked: boolean;
}

/** Text boxes whose visible label reads `label` ("" = a box with no label of its own). */
async function textBoxes(screen: Locator, label: string): Promise<number[]> {
  return screen.locator("input[type=text], textarea").evaluateAll(
    (els, want) =>
      els.flatMap((el, i) => {
        const l = (el as HTMLInputElement).labels?.[0]?.textContent ?? "";
        return l.toLowerCase().replace(/[^a-z0-9]/g, "") === want ? [i] : [];
      }),
    label,
  );
}

/** <label>s of choices that read `choice`, inside the group whose legend reads `group` ("" = a group with no legend). */
async function choiceLabels(screen: Locator, type: "radio" | "checkbox", group: string, choice: string): Promise<Found[]> {
  return screen.locator("label").evaluateAll(
    (els, [t, g, c]) => {
      const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
      return els.flatMap((el, index) => {
        const input = el.querySelector(`input[type=${t}]`) as HTMLInputElement | null;
        if (!input || n(el.textContent ?? "") !== c) return [];
        const legend = el.closest("fieldset")?.querySelector("legend")?.textContent ?? "";
        return n(legend) === g ? [{ index, checked: input.checked }] : [];
      });
    },
    [type, group, choice] as const,
  );
}

/** Which of several fields that look alike this one is (by their order on the screen). */
function occurrence(screen: Screen, field: Field, key: (f: Field) => string): number {
  return screen.fields.filter((f) => key(f) === key(field)).indexOf(field);
}

const kind = (f: Field): string => (f.datatype === "area" || f.datatype === "text" ? "box" : f.datatype);

async function setField(app: App, page: Page, screen: Screen, field: Field, value: unknown): Promise<void> {
  const box = screenSection(page);
  const label = visibleText(field.label);
  const where = `${screen.id} field ${field.var}`;
  const same = (f: Field) => `${kind(f)}|${visibleText(f.label)}`;
  const clickChoice = async (type: "radio" | "checkbox", choice: string, wanted: boolean): Promise<void> => {
    const nth = type === "checkbox" ? occurrence(screen, field, same) : 0;
    const found = (await choiceLabels(box, type, label, choice))[nth];
    if (!found) throw new Error(`${where}: no visible ${type} choice with that label`);
    if (found.checked !== wanted) await box.locator("label").nth(found.index).click({ timeout: TIMEOUT });
    const after = (await choiceLabels(box, type, label, choice))[nth];
    if (after?.checked !== wanted) throw new Error(`${where}: clicking the choice label did not ${wanted ? "select" : "clear"} it`);
  };

  if (field.datatype === "text" || field.datatype === "area") {
    const nth = occurrence(screen, field, same);
    const all = await textBoxes(box, label);
    const i = all[nth];
    if (i === undefined) throw new Error(`${where}: no visible text box with that label`);
    const target = box.locator("input[type=text], textarea").nth(i);
    await target.fill(String(value), { timeout: TIMEOUT });
  } else if (field.datatype === "yesnoradio") {
    await clickChoice("radio", norm(app.content.strings[value === true ? "yes" : "no"]!), true);
  } else if (field.datatype === "radio") {
    const c = field.choices.find((x) => x.value === value);
    if (!c) throw new Error(`${where}: the scenario's choice is not one of the question's choices`);
    await clickChoice("radio", visibleText(c.label), true);
  } else if (field.datatype === "checkboxes") {
    for (const [key, on] of Object.entries(value as Record<string, boolean>)) {
      // Recorded paths write some keys with another capitalisation or punctuation ("Yes." / "yes").
      const c = field.choices.find((x) => x.value === key) ?? (field.choices.length === 1 ? field.choices[0] : undefined);
      if (!c) throw new Error(`${where}: unknown checkbox ${key}`);
      await clickChoice("checkbox", visibleText(c.label), on);
    }
  } else if (field.datatype !== "acknowledgement") {
    throw new Error(`${where}: cannot enter a ${field.datatype} field`);
  }
}

export async function fillScreen(app: App, page: Page, screen: Screen, answers: Answers): Promise<void> {
  const unknown = Object.keys(answers).filter((v) => !screen.fields.some((f) => f.var === v));
  if (unknown.length > 0) throw new Error(`${screen.id}: the scenario answers ${unknown.join(", ")}, not asked on this screen`);
  for (const f of screen.fields) if (f.var in answers) await setField(app, page, screen, f, answers[f.var]);
}

/** Clicks and waits until the screen is replaced; a rejected Continue reports the platform's messages. */
export async function clickAndMove(page: Page, button: Locator): Promise<void> {
  const before = await screenSection(page).elementHandle();
  await button.click({ timeout: TIMEOUT });
  try {
    await page.waitForFunction((el) => !el!.isConnected, before, { timeout: TIMEOUT });
  } catch {
    const shown = await screenSection(page).getByRole("alert").allTextContents();
    throw new Error(`${await currentScreenId(page)}: did not leave the screen. ${shown.join(" | ")}`);
  }
}

export const continueButton = (app: App, page: Page): Locator => screenSection(page).getByRole("button", { name: app.content.strings["continue"]!, exact: true });

export const downloadButtons = (page: Page): Locator => screenSection(page).locator("button:has([data-part=filename])");
