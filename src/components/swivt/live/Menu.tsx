"use client";

import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { api, upload } from "@/lib/api";
import type { Category, ExtraGroup, Item, Restaurant } from "@/lib/types";
import { Dialog } from "../Dialog";
import {
  ActionButton,
  ApiForm,
  Area,
  AskButton,
  Choice,
  Field,
  IMAGES,
  kwacha,
  Loaded,
  pickFile,
  Status,
  Tick,
  toMinor,
  useApi,
  useChange,
  useToast,
  words,
} from "./kit";
import { can } from "./Session";

type Tab = "Items" | "Categories" | "Extras";

export function MenuPage({ restaurant }: { restaurant: Restaurant }) {
  const [tab, setTab] = useState<Tab>("Items");
  const [open, setOpen] = useState<number | null>(null);
  const base = `restaurants/${restaurant.id}/menu`;
  const categories = useApi<Category[]>(`${base}/categories`);
  const edits = can(restaurant, "menu");
  if (open !== null)
    return (
      <Loaded from={categories}>
        {(list) => (
          <ItemEditor
            base={base}
            id={open}
            categories={list}
            edits={edits}
            back={() => setOpen(null)}
          />
        )}
      </Loaded>
    );
  return (
    <div className="ops-stack">
      <div className="detail-tabs">
        {(["Items", "Categories", "Extras"] as const).map((item) => (
          <button className={tab === item ? "active" : ""} onClick={() => setTab(item)} key={item}>
            {item}
          </button>
        ))}
      </div>
      {tab === "Extras" ? (
        <Extras base={base} edits={edits} />
      ) : (
        <Loaded from={categories}>
          {(list) =>
            tab === "Items" ? (
              <Items base={base} categories={list} edits={edits} open={setOpen} />
            ) : (
              <Categories base={base} list={list} edits={edits} reload={categories.reload} />
            )
          }
        </Loaded>
      )}
    </div>
  );
}

const itemStatus = { draft: "Draft", published: "On the menu", archived: "Off the menu" };

function Items({
  base,
  categories,
  edits,
  open,
}: {
  base: string;
  categories: Category[];
  edits: boolean;
  open: (id: number) => void;
}) {
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const items = useApi<Item[]>(
    `${base}/items?per_page=24&page=${page}${category && `&category_id=${category}`}${status && `&status=${status}`}`,
  );
  return (
    <>
      <div className="ops-toolbar">
        <div className="live-actions">
          <select
            aria-label="Category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Any status</option>
            {Object.entries(itemStatus).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {edits && (
          <div>
            <button
              className="primary-action"
              disabled={!categories.length}
              onClick={() => setAdding(true)}
            >
              <Plus size={16} /> Add item
            </button>
          </div>
        )}
      </div>
      {!categories.length && (
        <p className="live-empty">Add a category first, then the items that go in it.</p>
      )}
      <Loaded from={items}>
        {(list) =>
          list.length ? (
            <div className="managed-menu-grid">
              {list.map((item) => (
                <article key={item.id}>
                  <div className="managed-menu-image">
                    <Photo item={item} />
                    <Status value={itemStatus[item.status]} good={item.status === "published"} />
                  </div>
                  <div>
                    <small>{categories.find((c) => c.id === item.category_id)?.name}</small>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <strong>
                      {item.variants.map((variant) => kwacha(variant.price_minor)).join(" / ")}
                    </strong>
                    <footer>
                      <button onClick={() => open(item.id)}>
                        {edits ? "Edit item" : "View item"}
                      </button>
                    </footer>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="live-empty">No items here.</p>
          )
        }
      </Loaded>
      <Pages meta={items.meta} go={setPage} />
      {adding && (
        <Dialog title="Add an item" close={() => setAdding(false)}>
          <ApiForm
            submit="Save as draft"
            send={async (values) => {
              const made = await api<Item>("POST", `${base}/items`, {
                category_id: Number(values.text("category_id")),
                name: values.text("name"),
                description: values.orNull("description"),
                variants: [
                  { name: "Standard", price_minor: toMinor(values.text("price")), is_default: true },
                ],
              });
              open(made.data.id);
            }}
          >
            <Field label="Name" name="name" maxLength={120} autoFocus />
            <div className="form-two">
              <Choice
                label="Category"
                name="category_id"
                defaultValue={category || undefined}
                options={categories.map((item) => [item.id, item.name])}
              />
              <Field label="Price (MWK)" name="price" type="number" min={1} step="any" />
            </div>
            <Area label="Description (optional)" name="description" maxLength={1000} />
            <p>Next you can add a photo, sizes and extras, then put it on the menu.</p>
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

export function Pages({
  meta,
  go,
}: {
  meta?: { current_page: number; last_page: number };
  go: (page: number) => void;
}) {
  if (!meta || meta.last_page < 2) return null;
  return (
    <div className="module-footer">
      <span>
        Page {meta.current_page} of {meta.last_page}
      </span>
      <div>
        <button disabled={meta.current_page === 1} onClick={() => go(meta.current_page - 1)}>
          Previous
        </button>
        <button
          disabled={meta.current_page === meta.last_page}
          onClick={() => go(meta.current_page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

function Photo({ item }: { item: Item }) {
  return item.image ? (
    // The address stays the same when the photo changes, so the version keeps it fresh.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${item.image.url}?v=${item.version}`} alt="" loading="lazy" />
  ) : (
    <span className="live-no-photo">
      <UtensilsCrossed size={24} strokeWidth={1.5} />
    </span>
  );
}

function ItemEditor({
  base,
  id,
  categories,
  edits,
  back,
}: {
  base: string;
  id: number;
  categories: Category[];
  edits: boolean;
  back: () => void;
}) {
  const path = `${base}/items/${id}`;
  const item = useApi<Item>(path);
  const groups = useApi<ExtraGroup[]>(`${base}/modifier-groups?per_page=100`);
  const chosen = useApi<{ modifier_groups: ExtraGroup[] }>(`${path}/modifier-groups`);
  const photo = useChange();
  const toast = useToast();
  const saved = (message: string) => {
    toast(message);
    item.reload();
    chosen.reload();
  };
  return (
    <div className="ops-stack">
      <button className="back-link" onClick={back}>
        <ArrowLeft size={16} /> All items
      </button>
      <Loaded from={item}>
        {(data) => {
          const version = data.version;
          return (
            <>
              <div className="ops-toolbar">
                <div>
                  <h2>{data.name}</h2>
                </div>
                <div className="live-actions">
                  <Status value={itemStatus[data.status]} good={data.status === "published"} />
                  {edits && data.status === "draft" && (
                    <AskButton
                      title={`Delete ${data.name}?`}
                      text="This draft will be gone for good."
                      action="Delete item"
                      run={() => api("DELETE", path, { version })}
                      done="Item deleted"
                      then={back}
                    >
                      Delete
                    </AskButton>
                  )}
                  {edits && data.status === "published" && (
                    <ActionButton
                      run={() => api("POST", `${path}/archive`, { version })}
                      done="Taken off the menu"
                      then={item.reload}
                    >
                      Take off the menu
                    </ActionButton>
                  )}
                  {edits && data.status !== "published" && (
                    <ActionButton
                      className="primary-action"
                      run={() => api("POST", `${path}/publish`, { version })}
                      done="Now on the menu"
                      then={item.reload}
                    >
                      Put on the menu
                    </ActionButton>
                  )}
                </div>
              </div>
              <section className="ops-panel live-photo">
                <Photo item={data} />
                <div>
                  <h3>Photo</h3>
                  <p>JPG, PNG or WebP, at least 400 × 300, up to 5 MB.</p>
                  {edits && (
                    <div className="live-actions">
                      <button
                        className="outline-action"
                        disabled={photo.busy}
                        onClick={() =>
                          pickFile(IMAGES, async (file) => {
                            const done = await photo.run(
                              () => upload(`${path}/image`, "image", file, { version: `${version}` }),
                              "Photo saved",
                            );
                            if (done) item.reload();
                          })
                        }
                      >
                        {data.image ? "Replace" : "Add photo"}
                      </button>
                      {data.image && (
                        <ActionButton
                          run={() => api("DELETE", `${path}/image`, { version })}
                          done="Photo removed"
                          then={item.reload}
                        >
                          Remove
                        </ActionButton>
                      )}
                    </div>
                  )}
                </div>
              </section>
              {edits ? (
                // Held until the new version arrives, or the next save would be refused as out of date.
                <fieldset className="live-columns" disabled={item.refreshing}>
                  <ApiForm
                    className="form-panel"
                    submit="Save details"
                    send={async (values) => {
                      const changed = await api<Item>("PATCH", path, {
                        version,
                        name: values.text("name"),
                        description: values.orNull("description"),
                        allergen_info: values.orNull("allergen_info"),
                      });
                      const category = Number(values.text("category_id"));
                      if (category !== data.category_id)
                        await api("POST", `${path}/move`, {
                          version: changed.data.version,
                          category_id: category,
                        });
                      saved("Details saved");
                    }}
                  >
                    <h2>Details</h2>
                    <Field label="Name" name="name" defaultValue={data.name} maxLength={120} />
                    <Choice
                      label="Category"
                      name="category_id"
                      defaultValue={data.category_id}
                      options={categories.map((category) => [category.id, category.name])}
                    />
                    <Area
                      label="Description (optional)"
                      name="description"
                      defaultValue={data.description ?? ""}
                      maxLength={1000}
                    />
                    <Field
                      label="Allergens"
                      name="allergen_info"
                      optional
                      defaultValue={data.allergen_info ?? ""}
                      maxLength={500}
                      placeholder="Contains nuts and milk"
                    />
                  </ApiForm>
                  <div className="ops-stack">
                    <PricedRows
                      // Sizes get their ids from the API once saved.
                      key={data.variants.map((variant) => variant.id).join()}
                      title="Sizes and prices"
                      add="Add a size"
                      rows={data.variants}
                      withDefault
                      save={async (rows) => {
                        await api("PUT", `${path}/variants`, { version, variants: rows });
                        saved("Prices saved");
                      }}
                    />
                    <Loaded from={groups}>
                      {(all) => (
                        <Loaded from={chosen}>
                          {(current) =>
                            all.length ? (
                              <ApiForm
                                className="form-panel"
                                submit="Save extras"
                                send={async (values) => {
                                  await api("PUT", `${path}/modifier-groups`, {
                                    version,
                                    modifier_group_ids: values.ids("group"),
                                  });
                                  saved("Extras saved");
                                }}
                              >
                                <h2>Extras</h2>
                                {all.map((group) => (
                                  <Tick
                                    key={group.id}
                                    label={group.name}
                                    name="group"
                                    value={group.id}
                                    defaultChecked={current.modifier_groups.some(
                                      (one) => one.id === group.id,
                                    )}
                                  />
                                ))}
                              </ApiForm>
                            ) : (
                              <p className="live-empty">
                                To offer extras with this item, add a group under the Extras tab.
                              </p>
                            )
                          }
                        </Loaded>
                      )}
                    </Loaded>
                  </div>
                </fieldset>
              ) : (
                <section className="ops-panel">
                  {data.variants.map((variant) => (
                    <div className="live-row" key={variant.id}>
                      <h3>{variant.name}</h3>
                      <b>{kwacha(variant.price_minor)}</b>
                    </div>
                  ))}
                </section>
              )}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

type Priced = { id?: number; name: string; price_minor: number; is_default?: boolean };

/** Edits a list of names and prices: an item's sizes, or the choices in an extras group. */
function PricedRows({
  title,
  add,
  rows,
  withDefault = false,
  save,
}: {
  title: string;
  add: string;
  rows: Priced[];
  withDefault?: boolean;
  save: (rows: Priced[]) => Promise<unknown>;
}) {
  const [list, setList] = useState(() =>
    rows.map((row, i) => ({ key: i, id: row.id, name: row.name, price: String(row.price_minor / 100), on: row.is_default ?? false })),
  );
  const [next, setNext] = useState(rows.length);
  const change = (key: number, with_: Partial<(typeof list)[number]>) =>
    setList(list.map((row) => (row.key === key ? { ...row, ...with_ } : row)));
  return (
    <ApiForm
      className="form-panel"
      submit="Save prices"
      send={() =>
        save(
          list.map((row, i) => ({
            ...(row.id && { id: row.id }),
            name: row.name.trim(),
            price_minor: toMinor(row.price),
            ...(withDefault && {
              is_default: list.some((one) => one.on) ? row.on : i === 0,
            }),
          })),
        )
      }
    >
      <h2>{title}</h2>
      {list.map((row) => (
        <div className="live-priced" key={row.key}>
          <input
            aria-label="Name"
            required
            maxLength={60}
            placeholder="Name"
            value={row.name}
            onChange={(event) => change(row.key, { name: event.target.value })}
          />
          <input
            aria-label="Price in kwacha"
            required
            type="number"
            min={0}
            step="any"
            placeholder="MWK"
            value={row.price}
            onChange={(event) => change(row.key, { price: event.target.value })}
          />
          {withDefault && (
            <label className="live-tick">
              <input
                type="radio"
                name="default"
                checked={row.on}
                onChange={() => setList(list.map((one) => ({ ...one, on: one.key === row.key })))}
              />
              <span>Usual</span>
            </label>
          )}
          <button
            type="button"
            className="outline-action"
            aria-label={`Remove ${row.name || "row"}`}
            disabled={list.length === 1}
            onClick={() => setList(list.filter((one) => one.key !== row.key))}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="text-action"
        onClick={() => {
          setList([...list, { key: next, id: undefined, name: "", price: "", on: false }]);
          setNext(next + 1);
        }}
      >
        {add}
      </button>
    </ApiForm>
  );
}

function Categories({
  base,
  list,
  edits,
  reload,
}: {
  base: string;
  list: Category[];
  edits: boolean;
  reload: () => void;
}) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const toast = useToast();
  const order = useChange();
  const move = async (index: number, by: number) => {
    const next = [...list];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    const done = await order.run(
      () =>
        api("POST", `${base}/categories/reorder`, {
          categories: next.map(({ id, version }) => ({ id, version })),
        }),
      "Order saved",
    );
    if (done) reload();
  };
  const current = editing === "new" ? null : editing;
  return (
    <>
      {edits && (
        <div className="live-actions">
          <button className="primary-action" onClick={() => setEditing("new")}>
            <Plus size={16} /> Add category
          </button>
        </div>
      )}
      <section className="ops-panel">
        {!list.length && <p className="live-empty">No categories yet.</p>}
        {list.map((category, i) => (
          <div className="live-row" key={category.id}>
            <div>
              <h3>{category.name}</h3>
              <p>{category.description}</p>
            </div>
            <div className="live-actions">
              <Status value={category.is_visible ? "Shown" : "Hidden"} good={category.is_visible} />
              {edits && (
                <>
                  <button
                    className="outline-action"
                    aria-label={`Move ${category.name} up`}
                    disabled={i === 0 || order.busy}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    className="outline-action"
                    aria-label={`Move ${category.name} down`}
                    disabled={i === list.length - 1 || order.busy}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button className="outline-action" onClick={() => setEditing(category)}>
                    Edit
                  </button>
                  <AskButton
                    title={`Delete ${category.name}?`}
                    text="Only an empty category can be deleted."
                    action="Delete category"
                    run={() => api("DELETE", `${base}/categories/${category.id}`, { version: category.version })}
                    done="Category deleted"
                    then={reload}
                  >
                    Delete
                  </AskButton>
                </>
              )}
            </div>
          </div>
        ))}
      </section>
      {editing && (
        <Dialog
          title={current ? `Edit ${current.name}` : "Add a category"}
          close={() => setEditing(null)}
        >
          <ApiForm
            submit="Save"
            send={async (values) => {
              const body = {
                name: values.text("name"),
                description: values.orNull("description"),
                is_visible: values.on("is_visible"),
              };
              if (current)
                await api("PATCH", `${base}/categories/${current.id}`, {
                  ...body,
                  version: current.version,
                });
              else await api("POST", `${base}/categories`, body);
              setEditing(null);
              toast("Category saved");
              reload();
            }}
          >
            <Field label="Name" name="name" defaultValue={current?.name} maxLength={80} autoFocus />
            <Area
              label="Description (optional)"
              name="description"
              defaultValue={current?.description ?? ""}
              maxLength={500}
            />
            <Tick
              label="Show on the menu"
              name="is_visible"
              defaultChecked={current?.is_visible ?? true}
            />
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

function Extras({ base, edits }: { base: string; edits: boolean }) {
  const groups = useApi<ExtraGroup[]>(`${base}/modifier-groups?per_page=100`);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  return (
    <>
      <div className="ops-toolbar">
        <div>
          <p>Choices a customer adds to a dish, like sides or sauces. One group can serve many items.</p>
        </div>
        {edits && (
          <div>
            <button className="primary-action" onClick={() => setEditing("new")}>
              <Plus size={16} /> Add group
            </button>
          </div>
        )}
      </div>
      <Loaded from={groups}>
        {(list) => (
          <section className="ops-panel">
            {!list.length && <p className="live-empty">No extras yet.</p>}
            {list.map((group) => (
              <div className="live-row" key={group.id}>
                <div>
                  <h3>{group.name}</h3>
                  <p>
                    {group.min_selections ? `At least ${group.min_selections}, up` : "Up"} to{" "}
                    {group.max_selections}
                    {group.item_count !== undefined && ` · used by ${group.item_count} items`}
                  </p>
                </div>
                {edits && (
                  <div className="live-actions">
                    <button className="outline-action" onClick={() => setEditing(group.id)}>
                      Edit
                    </button>
                    <AskButton
                      title={`Delete ${group.name}?`}
                      text="Items that use this group stop offering it."
                      action="Delete group"
                      run={() =>
                        api("DELETE", `${base}/modifier-groups/${group.id}`, { version: group.version })
                      }
                      done="Group deleted"
                      then={groups.reload}
                    >
                      Delete
                    </AskButton>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
      </Loaded>
      {editing !== null && (
        <Dialog
          title={editing === "new" ? "Add an extras group" : "Edit extras"}
          close={() => {
            setEditing(null);
            groups.reload();
          }}
        >
          {editing === "new" ? (
            <GroupForm base={base} saved={(id) => setEditing(id)} />
          ) : (
            <GroupEditor base={base} id={editing} />
          )}
        </Dialog>
      )}
    </>
  );
}

function GroupForm({
  base,
  group,
  saved,
}: {
  base: string;
  group?: ExtraGroup;
  saved: (id: number) => void;
}) {
  const toast = useToast();
  return (
    <ApiForm
      submit={group ? "Save group" : "Next: add choices"}
      send={async (values) => {
        const body = {
          name: values.text("name"),
          min_selections: Number(values.text("min_selections")),
          max_selections: Number(values.text("max_selections")),
        };
        const reply = group
          ? await api<ExtraGroup>("PATCH", `${base}/modifier-groups/${group.id}`, {
              ...body,
              version: group.version,
            })
          : await api<ExtraGroup>("POST", `${base}/modifier-groups`, body);
        toast("Group saved");
        saved(reply.data.id);
      }}
    >
      <Field label="Name" name="name" defaultValue={group?.name} maxLength={80} autoFocus={!group} placeholder="Choose a side" />
      <div className="form-two">
        <Field
          label="Customer must pick"
          name="min_selections"
          type="number"
          min={0}
          max={50}
          defaultValue={group?.min_selections ?? 0}
        />
        <Field
          label="Customer may pick up to"
          name="max_selections"
          type="number"
          min={1}
          max={50}
          defaultValue={group?.max_selections ?? 1}
        />
      </div>
    </ApiForm>
  );
}

function GroupEditor({ base, id }: { base: string; id: number }) {
  const path = `${base}/modifier-groups/${id}`;
  const group = useApi<ExtraGroup>(path);
  const toast = useToast();
  return (
    <Loaded from={group}>
      {(data) => {
        const options = data.options ?? [];
        return (
          <>
            <GroupForm base={base} group={data} saved={group.reload} />
            <PricedRows
              key={options.map((option) => option.id).join()}
              title="Choices"
              add="Add a choice"
              rows={options.length ? options : [{ name: "", price_minor: 0 }]}
              save={async (rows) => {
                await api("PUT", `${path}/options`, { version: data.version, options: rows });
                toast(`${words(data.name)} saved`);
                group.reload();
              }}
            />
          </>
        );
      }}
    </Loaded>
  );
}
