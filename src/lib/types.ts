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

/* Restaurants and institutions the signed-in person belongs to */

export type Membership = { id: number; role: string; branch_ids?: number[] };
export type Restaurant = {
  id: number;
  name: string;
  slug: string;
  phone: string | null;
  email: string | null;
  status: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  currency: string;
  business_structure?: Named | null;
  cuisines?: (Named & { slug: string })[];
  my_membership?: Membership | null;
};
export type Institution = {
  id: number;
  name: string;
  type: string | null;
  status: string;
  exclusive_membership: boolean;
  my_membership?: Membership | null;
};
export type Branch = {
  id: number;
  name: string;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  phone: string | null;
  city: string | null;
  timezone: string;
  has_coordinates: boolean;
  is_active: boolean;
};
export type Period = { opens_at: string; closes_at: string };
export type BranchState = Availability & {
  channels: Record<
    "delivery" | "pickup",
    {
      offered: boolean;
      paused: boolean;
      pause: { paused_until: string | null; reason: string | null } | null;
    }
  >;
  hold: { held_at: string; reason: string | null } | null;
  zones_outside_policy: Named[];
};
export type DeliverySettings = {
  offers_delivery: boolean;
  offers_pickup: boolean;
  preparation_minutes: number;
  minimum_order_minor: number;
};
export type Zone = {
  id: number;
  name: string;
  max_distance_m: number;
  delivery_fee_minor: number;
  minimum_order_minor: number | null;
  estimated_minutes: number;
  is_active: boolean;
  outside_policy: boolean;
};
export type ZoneLimits = {
  min_fee_minor: number;
  max_fee_minor: number;
  max_distance_m: number;
  max_zones_per_branch: number;
};
export type Member = {
  id: number;
  user: Named;
  role: string;
  status: string;
  branch_ids: number[] | null;
};
export type Invitation = {
  id: number;
  target: string;
  role: string;
  status: string;
  expires_at: string;
};

/* Menu management. `version` goes back with each change, so two people can't overwrite each other. */

export type Category = {
  id: number;
  name: string;
  description: string | null;
  is_visible: boolean;
  version: number;
};
export type ItemVariant = { id: number; name: string; price_minor: number; is_default: boolean };
export type Item = {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  allergen_info: string | null;
  status: "draft" | "published" | "archived";
  version: number;
  image: { url: string } | null;
  variants: ItemVariant[];
};
export type ExtraGroup = {
  id: number;
  name: string;
  min_selections: number;
  max_selections: number;
  version: number;
  options?: { id: number; name: string; price_minor: number }[];
  item_count?: number;
};
export type BranchItem = {
  id: number;
  name: string;
  status: string;
  branch: { is_offered: boolean; is_available: boolean };
};

/* Restaurant applications */

export type Requirement = {
  id: number;
  title: string;
  note: string | null;
  is_required: boolean;
  status: string;
  waiver_reason: string | null;
};
export type ApplicationDocument = {
  id: number;
  requirement_id: number | null;
  original_name: string;
  size_bytes: number;
  status: string;
  uploaded_at: string;
};
export type Application = {
  id: number;
  status: string;
  business_name: string;
  business_structure?: Named | null;
  registration_number: string | null;
  tax_number: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  branch: {
    name: string | null;
    address: string | null;
    latitude: string | null;
    longitude: string | null;
  };
  review_note: string | null;
  rejection_reason: string | null;
  applicant?: { id: number; name: string; email: string | null; phone: string | null };
  requirements?: Requirement[];
  documents?: ApplicationDocument[];
  submitted_at: string | null;
};

/* Administration */

export type AdminRestaurant = Restaurant & {
  branch_count?: number;
  branches_without_coordinates_count?: number;
  branches?: Branch[];
  owners?: { membership_id: number; user_id: number; name: string; email: string | null }[];
};
export type DeliveryPolicy = ZoneLimits & {
  id: number;
  currency: string;
  note: string | null;
  is_current: boolean;
  created_at: string;
};
export type ReferenceRow = Named & {
  slug?: string;
  code?: string;
  description?: string | null;
  requirement?: string;
  is_active: boolean;
  position: number;
};
