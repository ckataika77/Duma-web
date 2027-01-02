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

export type SocialAccount = {
  provider: string;
  email: string;
  name: string | null;
  linked_at: string;
  last_used_at: string | null;
};
export type CustomerAddress = {
  id: number;
  label: string;
  address_line: string;
  area: string;
  city: string;
  landmark: string | null;
  delivery_instructions: string | null;
  latitude: number;
  longitude: number;
  is_default: boolean;
};

/* The cart */

export type Channel = "delivery" | "pickup";
export type ServerLine = {
  id: number;
  item: Named;
  variant: Named;
  modifiers: { group: Named; options: Named[] }[];
  quantity: number;
  instructions: string | null;
  unit_price_minor: number | null;
  line_total_minor: number | null;
  refusal: { code: string; subject_id: number | null; message: string } | null;
};
/** A time the customer chose, or null for as soon as possible. */
export type Schedule = { scheduled_for: string } | null;
export type ServerCart = {
  id: number;
  version: number;
  channel: Channel;
  schedule: Schedule;
  restaurant: { slug: string; name: string };
  branch: Named;
  lines: ServerLine[];
  quote: {
    subtotal_minor: number | null;
    delivery_fee_minor: number | null;
    /** Only when the cart has one. The total is already less its discount. */
    coupon?: CartCoupon;
    total_minor: number | null;
    minimum_order_minor: number | null;
    minimum_order_met: boolean | null;
    branch: Intake | null;
    delivery: (Quote & { address_id: number }) | null;
    schedule: { valid: boolean; reason: string | null } | null;
  } | null;
};

/** What a cart's coupon takes off, or why it takes nothing. */
export type CartCoupon = {
  code: string;
  /** Null while the food can't be priced. */
  discount_minor: number | null;
  minimum_order_minor: number;
  refusal: { code: string; message: string } | null;
};

/* Orders */

export type OrderStatus =
  | "awaiting_payment"
  | "pending"
  | "accepted"
  | "preparing"
  | "ready"
  | "picked_up"
  | "delivered"
  | "delivery_failed"
  | "rejected"
  | "cancelled";
export type OrderSummary = {
  reference: string;
  display_code: string;
  status: OrderStatus;
  channel: Channel;
  restaurant: { slug: string; name: string };
  branch: Named;
  total_minor: number;
  item_count: number;
  placed_at: string;
  schedule: Schedule;
};
export type Network = "airtel_money" | "tnm_mpamba";
export type Payment = {
  reference: string;
  status: "pending" | "verifying" | "paid" | "closed";
  amount_minor: number;
  expires_at: string;
  can_pay: boolean;
  charges: {
    reference: string;
    status: "processing" | "failed" | "paid" | "to_be_refunded" | "under_review";
    network: Network;
    phone_last4: string;
  }[];
  refunds: { reference: string; amount_minor: number; reason: string; status: "paid" | "owed" }[];
};
export type Order = Omit<OrderSummary, "item_count"> & {
  payment_method: "cash" | "online";
  subtotal_minor: number;
  delivery_fee_minor: number;
  /** Only when a coupon was used. */
  discount?: { code: string; amount_minor: number };
  lines: {
    line_number: number;
    item: Named;
    variant: Named;
    modifiers: { group: Named; options: Named[] }[];
    quantity: number;
    line_total_minor: number;
    instructions: string | null;
  }[];
  note: string | null;
  contact: { phone: string | null };
  /** Personal details are null once the API has removed them. */
  delivery: {
    address_line: string | null;
    area: string | null;
    city: string | null;
    landmark: string | null;
    instructions: string | null;
    latitude: number | null;
    longitude: number | null;
  } | null;
  cancelled_by: string | null;
  delivery_failure_code: string | null;
  events: {
    status: OrderStatus;
    actor: "customer" | "restaurant" | "rider" | "system" | "administrator";
    reason: string | null;
    occurred_at: string;
  }[];
  /** Only for an order paid online. */
  payment?: Payment;
  /** Only for an order that was handed over; null until it is reviewed. */
  review?: OrderReview | null;
};

type ReviewContent = {
  restaurant_rating: number;
  food_rating: number;
  delivery_rating: number | null;
  comment: string | null;
  reply: { body: string; at: string } | null;
  created_at: string;
};
/** The customer's own. */
export type OrderReview = ReviewContent & { hidden: boolean };
/** As anyone sees it. The name is null once the API has removed it. */
export type RestaurantReview = ReviewContent & { id: number; author: string | null };

/** The DumaBuy rider bringing an order. There is none when the restaurant delivers it itself. */
export type Ride = {
  status:
    | "no_platform_rider"
    | "rider_assigned"
    | "on_the_way"
    | "problem"
    | "rider_changed"
    | "failed"
    | "delivered";
  rider: {
    display_name: string;
    vehicle: { type: string; registration: string | null };
    /** Null until they have the food, and again once it is over. */
    phone: string | null;
  } | null;
  position: { latitude: number; longitude: number; age_seconds: number; is_current: boolean } | null;
  delivery_code: string | null;
  arrived_at: string | null;
};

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
  accepts_scheduled_orders: boolean;
  availability: Availability;
};
export type Period = { opens_at: string; closes_at: string };
export type BranchDetail = CatalogBranch & {
  weekly_hours: { day_of_week: number; periods: Period[] }[];
  special_hours: { dates: { date: string; closed: boolean; periods: Period[] }[] };
};
/** The average of the visible reviews. */
export type Rating = { average: number; count: number };
/** A coupon a restaurant shows to everyone. */
export type Offer = {
  code: string;
  type: "percent" | "fixed";
  percent: number | null;
  amount_minor: number | null;
  max_discount_minor: number | null;
  minimum_order_minor: number;
  /** The dishes it is for; empty for all food. Missing from an older API. */
  menu_items?: { id: number; name: string }[];
  currency: string;
  ends_at: string | null;
  restaurant: { slug: string; name: string; logo_url: string | null };
};
export type Cuisine = { slug: string; name: string };
export type Kitchen = {
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  cuisines: Cuisine[];
  /** Missing before the first review. */
  rating?: Rating;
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
