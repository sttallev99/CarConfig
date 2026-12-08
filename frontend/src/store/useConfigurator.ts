import { create } from "zustand";
import { api } from "../api/client";
import type { CarModelData, Option, OptionParams, Quote } from "../api/types";

export type CameraPreset = "front" | "side" | "rear" | "top" | "wheel";
export type Renderer = "three" | "unreal" | "mock";

type State = {
  data: CarModelData | null;
  selection: Record<string, string[]>; // category code -> selected option codes
  quote: Quote | null;
  notice: string | null; // short message, e.g. "Sport package added"
  camera: CameraPreset;
  cameraVersion: number; // increases on every camera click, so the same preset can be re-applied
  autoRotate: boolean;
  renderer: Renderer;
  error: string | null;

  load: (slug: string) => Promise<void>;
  select: (categoryCode: string, optionCode: string) => void;
  applyCodes: (codes: string[]) => void;
  setCamera: (preset: CameraPreset) => void;
  setAutoRotate: (on: boolean) => void;
  setRenderer: (renderer: Renderer) => void;
  refreshQuote: () => Promise<void>;
};

let quoteRequestId = 0; // used to ignore answers to old quote requests

export const useConfigurator = create<State>((set, get) => ({
  data: null,
  selection: {},
  quote: null,
  notice: null,
  camera: "front",
  cameraVersion: 0,
  autoRotate: true,
  renderer: "three",
  error: null,

  async load(slug) {
    try {
      const data = await api.getModel(slug);
      // Start with the default option of every category
      const selection: Record<string, string[]> = {};
      for (const cat of data.model.categories) {
        selection[cat.code] = cat.options.filter((o) => o.is_default).map((o) => o.code);
      }
      set({ data, selection, error: null });
      await get().refreshQuote();
    } catch (e) {
      set({ error: (e as Error).message });
    }
  },

  select(categoryCode, optionCode) {
    const { data, selection } = get();
    if (!data) return;
    const category = data.model.categories.find((c) => c.code === categoryCode)!;
    const current = selection[categoryCode] ?? [];
    let next: string[];
    if (category.multi_select) {
      next = current.includes(optionCode) ? current.filter((c) => c !== optionCode) : [...current, optionCode];
    } else {
      next = [optionCode];
    }
    let newSelection = { ...selection, [categoryCode]: next };
    let notice: string | null = null;

    // Convenience: if the chosen option requires another one, add it automatically
    for (const rule of data.rules) {
      if (rule.option === optionCode && rule.kind === "requires" && next.includes(optionCode)) {
        const target = findOption(data, rule.target);
        if (target && !newSelection[target.category].includes(rule.target)) {
          newSelection = { ...newSelection, [target.category]: [...newSelection[target.category], rule.target] };
          notice = `${target.option.name} was added - it is required.`;
        }
      }
    }
    set({ selection: newSelection, notice });
    void get().refreshQuote();
  },

  applyCodes(codes) {
    // Used for shared links and live sync: rebuild the selection from a flat list of codes
    const { data } = get();
    if (!data) return;
    const selection: Record<string, string[]> = {};
    for (const cat of data.model.categories) {
      selection[cat.code] = cat.options.filter((o) => codes.includes(o.code)).map((o) => o.code);
    }
    set({ selection, notice: null });
    void get().refreshQuote();
  },

  setCamera: (camera) => set((s) => ({ camera, cameraVersion: s.cameraVersion + 1, autoRotate: false })),
  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setRenderer: (renderer) => set({ renderer }),

  async refreshQuote() {
    const { data } = get();
    if (!data) return;
    const id = ++quoteRequestId;
    try {
      const quote = await api.quote(data.model.slug, selectedCodes(get().selection));
      if (id === quoteRequestId) set({ quote }); // only the latest answer counts
    } catch (e) {
      if (id === quoteRequestId) set({ error: (e as Error).message });
    }
  },
}));

// ---------- helpers ----------

export function selectedCodes(selection: Record<string, string[]>): string[] {
  return Object.values(selection).flat().sort();
}

function findOption(data: CarModelData, code: string) {
  for (const cat of data.model.categories) {
    const option = cat.options.find((o) => o.code === code);
    if (option) return { category: cat.code, option };
  }
  return null;
}

/** Merged 3D parameters of everything selected in one category. */
export function paramsFor(data: CarModelData | null, selection: Record<string, string[]>, category: string): OptionParams {
  if (!data) return {};
  const options: Option[] = data.model.categories
    .find((c) => c.code === category)
    ?.options.filter((o) => selection[category]?.includes(o.code)) ?? [];
  return Object.assign({}, ...options.map((o) => o.params));
}
