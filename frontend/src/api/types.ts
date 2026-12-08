// TypeScript mirrors of the Pydantic schemas in backend/app/schemas.py

// The keys the 3D view understands (see three/Car.tsx and backend/app/seed.py)
export type OptionParams = {
  color?: string; // paint, rim tint or seat colour
  finish?: "gloss" | "matte"; // paint
  trim?: "black"; // Blackout package: grille, rear bumper, splitter, badges
  hood?: "black"; // Contrast hood
  glass?: "tinted"; // Tinted windows
};

export type Option = {
  code: string;
  name: string;
  price: number;
  is_default: boolean;
  params: OptionParams;
};

export type Category = {
  code: string;
  name: string;
  required: boolean;
  multi_select: boolean;
  options: Option[];
};

export type Rule = { option: string; kind: "requires" | "excludes"; target: string };

export type CarModelData = {
  model: {
    slug: string;
    name: string;
    brand: string;
    base_price: number;
    description: string;
    categories: Category[];
  };
  rules: Rule[];
};

export type Quote = {
  base_price: number;
  options_price: number;
  total: number;
  valid: boolean;
  conflicts: string[];
  missing: string[];
};

export type SavedConfiguration = {
  share_code: string;
  model_slug: string;
  model_name: string;
  option_codes: string[];
  total_price: number;
  created_at: string;
};

export type User = { id: number; email: string; role: "user" | "admin" };
