"use client";

import type { ReactNode } from "react";
import { Building2, LogIn, ShieldCheck, Store } from "lucide-react";
import { api, upload } from "@/lib/api";
import type { Branch, Category, Cuisine, Institution, Item, Named, Restaurant } from "@/lib/types";
import {
  ActionButton,
  ApiForm,
  Area,
  Field,
  IMAGES,
  Loaded,
  pickFile,
  Status,
  Tick,
  useApi,
  useChange,
  useToast,
} from "./kit";
import { can, useSession } from "./Session";

export type Workspace = "restaurant" | "admin" | "institution";

const GATES = {
  restaurant: {
    icon: Store,
    title: "Your restaurant, in one place",
    none: "This account isn’t part of a restaurant yet. Apply to list yours, or enter the code from an invitation.",
  },
  admin: {
    icon: ShieldCheck,
    title: "DumaBuy administration",
    none: "This account isn’t a DumaBuy administrator.",
  },
  institution: {
    icon: Building2,
    title: "Meals for your organisation",
    none: "This account isn’t part of an organisation yet. Ask your manager for an invitation, then enter its code.",
  },
};

/** Lets someone into a workspace only once they're signed in and belong there. */
export function Gate({
  workspace,
  goProfile,
  children,
}: {
  workspace: Workspace;
  goProfile: (section: string) => void;
  children: ReactNode;
}) {
  const session = useSession();
  if (!session.ready)
    return (
      <div className="page-loading" role="status">
        <span />
        <p>Opening your workspace</p>
      </div>
    );
  const allowed =
    workspace === "admin"
      ? session.user?.roles.includes("admin")
      : workspace === "restaurant"
        ? session.restaurant
        : session.institution;
  if (allowed) return children;
  const { icon: Icon, title, none } = GATES[workspace];
  return (
    <div className="empty-state live-gate">
      <Icon size={34} strokeWidth={1.5} />
      <h2>{title}</h2>
      {session.problem ? (
        <>
          <p role="alert">{session.problem.message}</p>
          <button onClick={session.refresh}>Try again</button>
        </>
      ) : session.user ? (
        <>
          <p>{none}</p>
          {workspace === "restaurant" && (
            <button onClick={() => goProfile("Your restaurant")}>Apply</button>
          )}{" "}
          {workspace !== "admin" && (
            <button onClick={() => goProfile("Join a team")}>Enter a code</button>
          )}{" "}
          <button onClick={session.signOut}>Sign out</button>
        </>
      ) : (
        <>
          <p>Sign in to continue.</p>
          <button onClick={() => session.openAuth("login")}>
            <LogIn size={14} /> Sign in
          </button>
        </>
      )}
    </div>
  );
}

/** What is set up and what still stops a restaurant from taking orders. */
export function RestaurantOverview({
  restaurant,
  open,
}: {
  restaurant: Restaurant;
  open: (section: string) => void;
}) {
  const base = `restaurants/${restaurant.id}`;
  const branches = useApi<Branch[]>(`${base}/branches?per_page=100`);
  const categories = useApi<Category[]>(`${base}/menu/categories`);
  const published = useApi<Item[]>(`${base}/menu/items?status=published&per_page=1`);
  const drafts = useApi<Item[]>(`${base}/menu/items?status=draft&per_page=1`);
  const active = branches.data?.filter((branch) => branch.is_active) ?? [];
  const unplaced = active.filter((branch) => !branch.has_coordinates);
  const count = (value: number | undefined) => value ?? "–";
  const facts: [string, number | string, string, string][] = [
    ["Active branches", count(branches.data && active.length), "Branches", unplaced.length ? `${unplaced.length} need a map position` : "All on the map"],
    ["Items on the menu", count(published.meta?.total), "Menu", `${count(drafts.meta?.total)} drafts`],
    ["Menu categories", count(categories.data?.length), "Menu", "Arrange them under Menu"],
  ];
  const todo = [
    !restaurant.logo_url && ["Add your logo", "Settings"],
    !restaurant.cover_url && ["Add a cover photo", "Settings"],
    branches.data && !active.length && ["Open your first branch", "Branches"],
    published.meta?.total === 0 && ["Put your first item on the menu", "Menu"],
  ].filter((item): item is string[] => Array.isArray(item));
  return (
    <div className="ops-stack">
      <div className="campaign-metrics">
        {facts.map(([label, value, section, note]) => (
          <article key={label}>
            <small>{label}</small>
            <b>{value}</b>
            <span>{note}</span>
            <button className="text-action" onClick={() => open(section)}>
              Open {section.toLowerCase()}
            </button>
          </article>
        ))}
      </div>
      {branches.error && <p className="form-error">{branches.error.message}</p>}
      {todo.length > 0 && (
        <section className="ops-panel">
          <div className="ops-panel-heading">
            <h3>Still to do</h3>
          </div>
          {todo.map(([label, section]) => (
            <div className="live-row" key={label}>
              <h3>{label}</h3>
              <button className="outline-action" onClick={() => open(section)}>
                Open {section.toLowerCase()}
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/** How customers see the restaurant: name, contacts, cuisines and pictures. */
export function RestaurantSettings({ id }: { id: number }) {
  const path = `restaurants/${id}`;
  const restaurant = useApi<Restaurant>(path);
  const cuisines = useApi<Cuisine[]>("catalog/cuisines");
  const session = useSession();
  const toast = useToast();
  const saved = (message: string) => {
    toast(message);
    restaurant.reload();
    void session.refresh();
  };
  return (
    <Loaded from={restaurant}>
      {(data) => {
        const edits = can(data, "profile");
        if (!edits)
          return (
            <p className="live-empty">
              Only the owner can change {data.name}’s profile
              {data.status !== "active" && `. The restaurant is ${data.status}`}.
            </p>
          );
        return (
          <div className="ops-stack live-account">
            <section className="ops-panel">
              <Picture path={`${path}/logo`} label="Logo" url={data.logo_url} note="Square, at least 200 × 200" saved={saved} />
              <Picture path={`${path}/cover`} label="Cover photo" url={data.cover_url} note="Wide, shown at the top of your page" saved={saved} />
            </section>
            <ApiForm
              className="form-panel"
              submit="Save profile"
              send={async (values) => {
                await api("PATCH", path, {
                  name: values.text("name"),
                  phone: values.orNull("phone"),
                  email: values.orNull("email"),
                  description: values.orNull("description"),
                });
                saved("Profile saved");
              }}
            >
              <h2>Profile</h2>
              <Field label="Name" name="name" defaultValue={data.name} maxLength={150} />
              <div className="form-two">
                <Field label="Phone" name="phone" type="tel" optional defaultValue={data.phone ?? ""} placeholder="+265" />
                <Field label="Email" name="email" type="email" optional defaultValue={data.email ?? ""} />
              </div>
              <Area label="About (optional)" name="description" defaultValue={data.description ?? ""} maxLength={2000} />
            </ApiForm>
            <Loaded from={cuisines}>
              {(all) => <Cuisines path={path} restaurant={data} all={all} saved={saved} />}
            </Loaded>
          </div>
        );
      }}
    </Loaded>
  );
}

function Cuisines({
  path,
  restaurant,
  all,
  saved,
}: {
  path: string;
  restaurant: Restaurant;
  all: Cuisine[];
  saved: (message: string) => void;
}) {
  const current = restaurant.cuisines ?? [];
  // The public list names cuisines without the ids that saving needs. Only those
  // already on the restaurant come with one, so others can't be added from here yet.
  const missing = all.filter((cuisine) => !current.some((item) => item.slug === cuisine.slug));
  return (
    <ApiForm
      className="form-panel"
      submit="Save cuisines"
      send={async (values) => {
        await api("PUT", `${path}/cuisines`, { cuisine_ids: values.ids("cuisine") });
        saved("Cuisines saved");
      }}
    >
      <h2>Cuisines</h2>
      {current.map((cuisine: Named) => (
        <Tick key={cuisine.id} label={cuisine.name} name="cuisine" value={cuisine.id} defaultChecked />
      ))}
      {missing.length > 0 && (
        <p>Untick one to remove it. To add another cuisine, ask DumaBuy.</p>
      )}
    </ApiForm>
  );
}

function Picture({
  path,
  label,
  url,
  note,
  saved,
}: {
  path: string;
  label: string;
  url: string | null;
  note: string;
  saved: (message: string) => void;
}) {
  const change = useChange();
  return (
    <div className="live-row">
      <div className="live-person">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img className="live-thumb" src={url} alt="" /> : <span className="live-thumb" />}
        <div>
          <h3>{label}</h3>
          <p>{note}. JPG, PNG or WebP, up to 5 MB.</p>
        </div>
      </div>
      <div className="live-actions">
        <button
          className="outline-action"
          disabled={change.busy}
          onClick={() =>
            pickFile(IMAGES, async (file) => {
              if (await change.run(() => upload(path, "image", file), `${label} saved`)) saved(`${label} saved`);
            })
          }
        >
          {url ? "Replace" : "Add"}
        </button>
        {url && (
          <ActionButton run={() => api("DELETE", path)} done={`${label} removed`} then={() => saved(`${label} removed`)}>
            Remove
          </ActionButton>
        )}
      </div>
    </div>
  );
}

export function InstitutionSettings({ institution }: { institution: Institution }) {
  const session = useSession();
  const toast = useToast();
  if (institution.my_membership?.role !== "manager" || institution.status !== "active")
    return (
      <section className="ops-panel">
        <div className="live-row">
          <h3>{institution.name}</h3>
          <Status value={institution.status} good={institution.status === "active"} />
        </div>
      </section>
    );
  return (
    <ApiForm
      className="form-panel"
      submit="Save organisation"
      send={async (values) => {
        await api("PATCH", `institutions/${institution.id}`, {
          name: values.text("name"),
          type: values.orNull("type"),
        });
        await session.refresh();
        toast("Organisation saved");
      }}
    >
      <h2>Organisation</h2>
      <Field label="Name" name="name" defaultValue={institution.name} maxLength={150} />
      <Field label="Type" name="type" optional defaultValue={institution.type ?? ""} maxLength={50} placeholder="Company, school, hospital" />
    </ApiForm>
  );
}
