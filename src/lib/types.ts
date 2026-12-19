/** What the Duma API sends back. Prices ending in `_minor` are in tambala (100 = MWK 1). */

export type User = {
  id: number;
  name: string;
  email: string | null;
  email_verified_at: string | null;
  phone: string | null;
  phone_verified_at: string | null;
  has_password: boolean;
  has_verified_contact: boolean;
  roles: string[];
};

export type Named = { id: number; name: string };

/* Public catalogue */

export type Intake = { accepting: boolean; reason: string | null };
export type Availability = {
  status: string;
  open_now: boolean;
  delivery: Intake;
  pickup: Intake;
  closes_at: string | null;
  next_opens_at: string | null;
};
export type Quote = {
  eligible: boolean;
  reason: string | null;
  distance_m: number | null;
  fee_minor: number | null;
  minimum_order_minor: number | null;
  estimated_minutes: number | null;
};
export type CatalogBranch = {
  id: number;
  name: string;
  address: string | null;
  city: string | null;
  latitude: string | null;
  longitude: string | null;
  phone: string | null;
  preparation_minutes: number;
  availability: Availability;
};
export type Cuisine = { slug: string; name: string };
export type Kitchen = {
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  cuisines: Cuisine[];
};
export type KitchenCard = Kitchen & {
  accepting: boolean;
  best_branch: (CatalogBranch & { delivery_quote: Quote | null }) | null;
};
export type KitchenDetail = Kitchen & { branches: CatalogBranch[] };

export type Variant = {
  id: number;
  name: string;
  is_default: boolean;
  price_minor: number;
  available: boolean;
};
export type MenuDish = {
  id: number;
  name: string;
  description: string | null;
  allergen_info: string | null;
  image: { url: string } | null;
  available: boolean;
  orderable_now: boolean;
  variants: Variant[];
  modifier_group_ids: number[];
};
export type ModifierChoice = {
  id: number;
  name: string;
  min_selections: number;
  max_selections: number;
  options: { id: number; name: string; price_minor: number; available: boolean }[];
};
export type BranchMenu = {
  branch: CatalogBranch;
  categories: { id: number; name: string; in_window: boolean; items: MenuDish[] }[];
  modifier_groups: ModifierChoice[];
};
