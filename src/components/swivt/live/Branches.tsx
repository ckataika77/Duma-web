"use client";

import { useState } from "react";
import { ArrowLeft, MapPin, Phone, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type {
  Branch,
  BranchItem,
  BranchState,
  DeliverySettings,
  Period,
  Restaurant,
  Zone,
  ZoneLimits,
} from "@/lib/types";
import { Dialog } from "../Dialog";
import { PointPicker } from "./Addresses";
import {
  ActionButton,
  ApiForm,
  AskButton,
  Choice,
  Field,
  kilometres,
  kwacha,
  Loaded,
  moment,
  Status,
  Tick,
  toMinor,
  useApi,
  useToast,
  words,
} from "./kit";
import { can } from "./Session";
import { Pages } from "./Menu";

export function BranchesPage({ restaurant }: { restaurant: Restaurant }) {
  const base = `restaurants/${restaurant.id}/branches`;
  const branches = useApi<Branch[]>(`${base}?per_page=100`);
  const [open, setOpen] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  if (open !== null)
    return (
      <BranchDetail
        restaurant={restaurant}
        path={`${base}/${open}`}
        back={() => {
          setOpen(null);
          branches.reload();
        }}
      />
    );
  return (
    <div className="ops-stack">
      {can(restaurant, "branches") && (
        <div className="live-actions">
          <button className="primary-action" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add branch
          </button>
        </div>
      )}
      <Loaded from={branches}>
        {(list) =>
          list.length ? (
            <div className="location-grid live-branches">
              {list.map((branch) => (
                <article key={branch.id}>
                  <div className="location-content">
                    <Status value={branch.is_active ? "Active" : "Not active"} good={branch.is_active} />
                    <h3>{branch.name}</h3>
                    <p>{[branch.address, branch.city].filter(Boolean).join(", ")}</p>
                    <div className="location-facts">
                      <span>
                        <MapPin size={14} />
                        {branch.has_coordinates ? "On the map" : "Needs a map position"}
                      </span>
                      {branch.phone && (
                        <span>
                          <Phone size={14} /> {branch.phone}
                        </span>
                      )}
                    </div>
                    <footer>
                      <button onClick={() => setOpen(branch.id)}>Open branch</button>
                    </footer>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="live-empty">No branches yet.</p>
          )
        }
      </Loaded>
      {adding && (
        <Dialog title="Add a branch" close={() => setAdding(false)}>
          <BranchForm
            submit="Add branch"
            send={async (body) => {
              const made = await api<Branch>("POST", base, body);
              setOpen(made.data.id);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}

function BranchForm({
  branch,
  submit,
  send,
  className,
}: {
  branch?: Branch;
  submit: string;
  send: (body: object) => Promise<unknown>;
  className?: string;
}) {
  const [position, setPosition] = useState({
    latitude: branch?.latitude ?? "",
    longitude: branch?.longitude ?? "",
  });
  return (
    <ApiForm
      className={className}
      submit={submit}
      send={(values) =>
        send({
          name: values.text("name"),
          address: values.orNull("address"),
          city: values.orNull("city"),
          phone: values.orNull("phone"),
          latitude: values.orNull("latitude"),
          longitude: values.orNull("longitude"),
          ...(branch && { is_active: values.on("is_active") }),
        })
      }
    >
      <Field label="Branch name" name="name" defaultValue={branch?.name} maxLength={150} />
      <Field label="Street address" name="address" optional defaultValue={branch?.address ?? ""} maxLength={500} />
      <div className="form-two">
        <Field label="City" name="city" optional defaultValue={branch?.city ?? ""} maxLength={100} />
        <Field label="Phone" name="phone" type="tel" optional defaultValue={branch?.phone ?? ""} placeholder="+265" />
      </div>
      <PointPicker
        label="Set the map position from an area"
        hint="Delivery needs a position. Adjust the numbers below if you know the exact spot."
        pick={({ lat, lng }) =>
          setPosition({ latitude: lat.toFixed(6), longitude: lng.toFixed(6) })
        }
      />
      <div className="form-two">
        <Field label="Latitude" name="latitude" type="number" step="any" optional value={position.latitude} onChange={(event) => setPosition({ ...position, latitude: event.target.value })} />
        <Field label="Longitude" name="longitude" type="number" step="any" optional value={position.longitude} onChange={(event) => setPosition({ ...position, longitude: event.target.value })} />
      </div>
      {branch && <Tick label="Active: customers can find this branch" name="is_active" defaultChecked={branch.is_active} />}
    </ApiForm>
  );
}

const TABS = ["Today", "Hours", "Special days", "Delivery", "Sold out", "Details"] as const;

function BranchDetail({
  restaurant,
  path,
  back,
}: {
  restaurant: Restaurant;
  path: string;
  back: () => void;
}) {
  const branch = useApi<Branch>(path);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Today");
  const toast = useToast();
  const edits = can(restaurant, "branches");
  return (
    <div className="ops-stack">
      <button className="back-link" onClick={back}>
        <ArrowLeft size={16} /> All branches
      </button>
      <Loaded from={branch}>
        {(data) => (
          <>
            <div className="ops-toolbar">
              <div>
                <h2>{data.name}</h2>
                <p>{[data.address, data.city].filter(Boolean).join(", ")}</p>
              </div>
            </div>
            <div className="detail-tabs">
              {TABS.map((item) => (
                <button className={tab === item ? "active" : ""} onClick={() => setTab(item)} key={item}>
                  {item}
                </button>
              ))}
            </div>
            {tab === "Today" && <Today path={path} pauses={can(restaurant, "pause")} />}
            {tab === "Hours" && <Hours path={path} edits={edits} />}
            {tab === "Special days" && <SpecialDays path={path} edits={edits} />}
            {tab === "Delivery" && <Delivery path={path} edits={edits} />}
            {tab === "Sold out" && <SoldOut path={path} edits={can(restaurant, "sold_out")} />}
            {tab === "Details" &&
              (edits ? (
                <>
                  <BranchForm
                    className="form-panel"
                    branch={data}
                    submit="Save branch"
                    send={async (body) => {
                      await api("PATCH", path, body);
                      toast("Branch saved");
                      branch.reload();
                    }}
                  />
                  <div>
                    <AskButton
                      className="outline-action danger-action"
                      title={`Remove ${data.name}?`}
                      text="Customers stop seeing this branch. You can’t undo this."
                      action="Remove branch"
                      run={() => api("DELETE", path)}
                      done="Branch removed"
                      then={back}
                    >
                      Remove branch
                    </AskButton>
                  </div>
                </>
              ) : (
                <p className="live-empty">{data.phone ?? "No phone number added."}</p>
              ))}
          </>
        )}
      </Loaded>
    </div>
  );
}

/** Whether the branch takes orders now, and pausing delivery or pickup. */
function Today({ path, pauses }: { path: string; pauses: boolean }) {
  const state = useApi<BranchState>(`${path}/availability`);
  const [pausing, setPausing] = useState<"delivery" | "pickup" | null>(null);
  const toast = useToast();
  return (
    <Loaded from={state}>
      {(data) => (
        <>
          {data.hold && (
            <p className="form-error">
              DumaBuy has put this branch on hold{data.hold.reason && `: ${data.hold.reason}`}
            </p>
          )}
          <section className="ops-panel">
            <div className="live-row">
              <div>
                <h3>{data.open_now ? "Open now" : "Closed now"}</h3>
                <p>
                  {data.open_now
                    ? data.closes_at && `Until ${moment(data.closes_at)}`
                    : data.next_opens_at
                      ? `Opens ${moment(data.next_opens_at)}`
                      : "No opening hours coming up"}
                </p>
              </div>
              <Status value={data.status} good={data.open_now} />
            </div>
            {(["delivery", "pickup"] as const).map((channel) => {
              const { offered, paused, pause } = data.channels[channel];
              return (
                <div className="live-row" key={channel}>
                  <div>
                    <h3>{words(channel)}</h3>
                    <p>
                      {!offered
                        ? "Not offered at this branch"
                        : paused
                          ? [
                              pause?.paused_until
                                ? `Paused until ${moment(pause.paused_until)}`
                                : "Paused until you resume",
                              pause?.reason,
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : data[channel].accepting
                            ? "Taking orders"
                            : `Not taking orders: ${words(data[channel].reason ?? "closed").toLowerCase()}`}
                    </p>
                  </div>
                  {offered &&
                    pauses &&
                    (paused ? (
                      <ActionButton
                        run={() => api("POST", `${path}/resume`, { channels: [channel] })}
                        done={`${words(channel)} resumed`}
                        then={state.reload}
                      >
                        Resume
                      </ActionButton>
                    ) : (
                      <button className="outline-action" onClick={() => setPausing(channel)}>
                        Pause
                      </button>
                    ))}
                </div>
              );
            })}
          </section>
          {pausing && (
            <Dialog title={`Pause ${pausing}`} close={() => setPausing(null)}>
              <ApiForm
                submit={`Pause ${pausing}`}
                send={async (values) => {
                  const minutes = Number(values.text("minutes"));
                  await api("POST", `${path}/pause`, {
                    channels: [pausing],
                    reason: values.orNull("reason"),
                    ...(minutes && {
                      // The API takes whole seconds.
                      until: new Date(Date.now() + minutes * 60_000).toISOString().replace(/\.\d+Z$/, "Z"),
                    }),
                  });
                  setPausing(null);
                  toast(`${words(pausing)} paused`);
                  state.reload();
                }}
              >
                <Choice
                  label="For how long"
                  name="minutes"
                  options={[
                    [30, "30 minutes"],
                    [60, "1 hour"],
                    [120, "2 hours"],
                    [0, "Until I resume it"],
                  ]}
                />
                <Field label="Reason" name="reason" optional maxLength={100} placeholder="Kitchen is full" />
              </ApiForm>
            </Dialog>
          )}
        </>
      )}
    </Loaded>
  );
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
type DayPeriods = { day_of_week: number; periods: Period[] };

function Hours({ path, edits }: { path: string; edits: boolean }) {
  const hours = useApi<{ days: DayPeriods[] }>(`${path}/opening-hours`);
  return (
    <Loaded from={hours}>
      {(data) => (
        <HoursForm key={JSON.stringify(data.days)} days={data.days} path={path} edits={edits} reload={hours.reload} />
      )}
    </Loaded>
  );
}

function HoursForm({
  days,
  path,
  edits,
  reload,
}: {
  days: DayPeriods[];
  path: string;
  edits: boolean;
  reload: () => void;
}) {
  const [week, setWeek] = useState(days);
  const toast = useToast();
  const set = (day: number, periods: Period[]) =>
    setWeek(week.map((item) => (item.day_of_week === day ? { ...item, periods } : item)));
  if (!edits)
    return (
      <section className="ops-panel">
        {week.map((day) => (
          <div className="live-row" key={day.day_of_week}>
            <h3>{DAYS[day.day_of_week - 1]}</h3>
            <p>{day.periods.map((p) => `${p.opens_at}–${p.closes_at}`).join(", ") || "Closed"}</p>
          </div>
        ))}
      </section>
    );
  return (
    <ApiForm
      className="form-panel"
      submit="Save opening hours"
      send={async () => {
        await api("PUT", `${path}/opening-hours`, {
          periods: week.flatMap((day) =>
            day.periods.map(({ opens_at, closes_at }) => ({
              day_of_week: day.day_of_week,
              opens_at,
              closes_at,
            })),
          ),
        });
        toast("Opening hours saved");
        reload();
      }}
    >
      <p>Times go in steps of five minutes. A closing time earlier than opening runs past midnight.</p>
      {week.map((day) => (
        <div className="live-day" key={day.day_of_week}>
          <b>{DAYS[day.day_of_week - 1]}</b>
          <PeriodRows periods={day.periods} set={(periods) => set(day.day_of_week, periods)} />
        </div>
      ))}
    </ApiForm>
  );
}

function PeriodRows({ periods, set }: { periods: Period[]; set: (periods: Period[]) => void }) {
  return (
    <div>
      {!periods.length && <span>Closed</span>}
      {periods.map((period, i) => {
        const change = (with_: Partial<Period>) =>
          set(periods.map((one, index) => (index === i ? { ...one, ...with_ } : one)));
        return (
          <div className="live-period" key={i}>
            <input type="time" step={300} required aria-label="Opens" value={period.opens_at} onChange={(event) => change({ opens_at: event.target.value })} />
            <span>to</span>
            <input
              type="time"
              step={300}
              required
              aria-label="Closes"
              // The API writes midnight at the end of a day as 24:00, which a time field can't show.
              value={period.closes_at === "24:00" ? "00:00" : period.closes_at}
              onChange={(event) =>
                change({ closes_at: event.target.value === "00:00" ? "24:00" : event.target.value })
              }
            />
            <button type="button" className="outline-action" aria-label="Remove these hours" onClick={() => set(periods.filter((_, index) => index !== i))}>
              <Trash2 size={14} />
            </button>
          </div>
        );
      })}
      <button type="button" className="text-action" onClick={() => set([...periods, { opens_at: "08:00", closes_at: "17:00" }])}>
        Add hours
      </button>
    </div>
  );
}

type SpecialDay = { date: string; closed: boolean; reason: string | null; periods: Period[] };

function SpecialDays({ path, edits }: { path: string; edits: boolean }) {
  const days = useApi<{ dates: SpecialDay[] }>(`${path}/special-hours`);
  const [adding, setAdding] = useState(false);
  const [closed, setClosed] = useState(true);
  const [periods, setPeriods] = useState<Period[]>([{ opens_at: "08:00", closes_at: "13:00" }]);
  const toast = useToast();
  return (
    <>
      <div className="ops-toolbar">
        <div>
          <p>Holidays and other days that don’t follow the usual hours.</p>
        </div>
        {edits && (
          <div>
            <button className="primary-action" onClick={() => setAdding(true)}>
              <Plus size={16} /> Add a day
            </button>
          </div>
        )}
      </div>
      <Loaded from={days}>
        {(data) => (
          <section className="ops-panel">
            {!data.dates.length && <p className="live-empty">No special days coming up.</p>}
            {data.dates.map((day) => (
              <div className="live-row" key={day.date}>
                <div>
                  <h3>
                    {new Date(`${day.date}T00:00:00Z`).toLocaleDateString("en-GB", {
                      timeZone: "UTC",
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </h3>
                  <p>
                    {[
                      day.closed
                        ? "Closed all day"
                        : day.periods.map((p) => `${p.opens_at}–${p.closes_at}`).join(", "),
                      day.reason,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {edits && (
                  <ActionButton run={() => api("DELETE", `${path}/special-hours/${day.date}`)} done="Back to the usual hours" then={days.reload}>
                    Remove
                  </ActionButton>
                )}
              </div>
            ))}
          </section>
        )}
      </Loaded>
      {adding && (
        <Dialog title="Add a special day" close={() => setAdding(false)}>
          <ApiForm
            submit="Save day"
            send={async (values) => {
              const date = values.text("date");
              await api("PUT", `${path}/special-hours/${date}`, {
                closed,
                reason: values.orNull("reason"),
                ...(!closed && { periods }),
              });
              setAdding(false);
              toast("Special day saved");
              days.reload();
            }}
          >
            <Field label="Date" name="date" type="date" />
            <label className="live-tick">
              <input type="checkbox" checked={closed} onChange={(event) => setClosed(event.target.checked)} />
              <span>Closed all day</span>
            </label>
            {!closed && <PeriodRows periods={periods} set={setPeriods} />}
            <Field label="Reason" name="reason" optional maxLength={255} placeholder="Christmas Day" />
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

function Delivery({ path, edits }: { path: string; edits: boolean }) {
  const settings = useApi<DeliverySettings>(`${path}/delivery-settings`);
  const zones = useApi<{ limits: ZoneLimits | null; zones: Zone[] }>(`${path}/delivery-zones`);
  const [editing, setEditing] = useState<Zone | "new" | null>(null);
  const toast = useToast();
  const current = editing === "new" ? null : editing;
  return (
    <>
      <Loaded from={settings}>
        {(data) =>
          edits ? (
            <ApiForm
              className="form-panel"
              submit="Save delivery settings"
              send={async (values) => {
                await api("PATCH", `${path}/delivery-settings`, {
                  offers_delivery: values.on("offers_delivery"),
                  offers_pickup: values.on("offers_pickup"),
                  preparation_minutes: Number(values.text("preparation_minutes")),
                  minimum_order_minor: toMinor(values.text("minimum")),
                });
                toast("Delivery settings saved");
                settings.reload();
              }}
            >
              <Tick label="Offer delivery" name="offers_delivery" defaultChecked={data.offers_delivery} />
              <Tick label="Offer pickup" name="offers_pickup" defaultChecked={data.offers_pickup} />
              <div className="form-two">
                <Field label="Preparation time (minutes)" name="preparation_minutes" type="number" min={1} max={240} defaultValue={data.preparation_minutes} />
                <Field label="Minimum order (MWK)" name="minimum" type="number" min={0} step="any" defaultValue={data.minimum_order_minor / 100} />
              </div>
            </ApiForm>
          ) : (
            <p className="live-empty">
              Ready in about {data.preparation_minutes} minutes. Minimum order{" "}
              {kwacha(data.minimum_order_minor)}.
            </p>
          )
        }
      </Loaded>
      <Loaded from={zones}>
        {({ limits, zones: list }) => (
          <section className="ops-panel">
            <div className="ops-panel-heading">
              <div>
                <h3>Delivery zones</h3>
                <p>
                  {limits
                    ? `DumaBuy allows fees from ${kwacha(limits.min_fee_minor)} to ${kwacha(limits.max_fee_minor)}, up to ${kilometres(limits.max_distance_m)} away.`
                    : "DumaBuy hasn’t set delivery limits yet, so zones can’t be used."}
                </p>
              </div>
              {edits && limits && list.length < limits.max_zones_per_branch && (
                <button className="outline-action" onClick={() => setEditing("new")}>
                  <Plus size={14} /> Add zone
                </button>
              )}
            </div>
            {!list.length && <p className="live-empty">No zones yet, so this branch can’t deliver.</p>}
            {list.map((zone) => (
              <div className="live-row" key={zone.id}>
                <div>
                  <h3>{zone.name}</h3>
                  <p>
                    Up to {kilometres(zone.max_distance_m)} · {kwacha(zone.delivery_fee_minor)} · about{" "}
                    {zone.estimated_minutes} min
                    {zone.outside_policy && " · outside DumaBuy’s limits"}
                  </p>
                </div>
                <div className="live-actions">
                  <Status value={zone.is_active ? "On" : "Off"} good={zone.is_active && !zone.outside_policy} />
                  {edits && (
                    <>
                      <button className="outline-action" onClick={() => setEditing(zone)}>
                        Edit
                      </button>
                      <AskButton
                        title={`Remove ${zone.name}?`}
                        text="Customers in this zone can’t order delivery from this branch any more."
                        action="Remove zone"
                        run={() => api("DELETE", `${path}/delivery-zones/${zone.id}`)}
                        done="Zone removed"
                        then={zones.reload}
                      >
                        Remove
                      </AskButton>
                    </>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}
      </Loaded>
      {editing && (
        <Dialog title={current ? `Edit ${current.name}` : "Add a delivery zone"} close={() => setEditing(null)}>
          <ApiForm
            submit="Save zone"
            send={async (values) => {
              const minimum = values.text("minimum");
              const body = {
                name: values.text("name"),
                max_distance_m: Math.round(Number(values.text("distance")) * 1000),
                delivery_fee_minor: toMinor(values.text("fee")),
                minimum_order_minor: minimum ? toMinor(minimum) : null,
                estimated_minutes: Number(values.text("minutes")),
                is_active: values.on("is_active"),
              };
              if (current) await api("PATCH", `${path}/delivery-zones/${current.id}`, body);
              else await api("POST", `${path}/delivery-zones`, body);
              setEditing(null);
              toast("Zone saved");
              zones.reload();
            }}
          >
            <Field label="Name" name="name" defaultValue={current?.name} maxLength={80} placeholder="Nearby" />
            <div className="form-two">
              <Field label="Up to (km)" name="distance" type="number" min={0.1} step="any" defaultValue={current ? current.max_distance_m / 1000 : ""} />
              <Field label="Delivery fee (MWK)" name="fee" type="number" min={0} step="any" defaultValue={current ? current.delivery_fee_minor / 100 : ""} />
            </div>
            <div className="form-two">
              <Field label="Delivery time (minutes)" name="minutes" type="number" min={5} max={240} defaultValue={current?.estimated_minutes} />
              <Field label="Minimum order (MWK)" name="minimum" type="number" min={0} step="any" optional defaultValue={current?.minimum_order_minor != null ? current.minimum_order_minor / 100 : ""} />
            </div>
            <Tick label="Use this zone" name="is_active" defaultChecked={current?.is_active ?? true} />
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

/** Marks dishes sold out at one branch without changing the restaurant's menu. */
function SoldOut({ path, edits }: { path: string; edits: boolean }) {
  const [page, setPage] = useState(1);
  const items = useApi<BranchItem[]>(`${path}/menu/items?per_page=50&page=${page}`);
  return (
    <>
      <Loaded from={items}>
        {(list) => (
          <section className="ops-panel">
            {!list.length && <p className="live-empty">Nothing is on the menu yet.</p>}
            {list.map((item) => {
              const { is_offered: offered, is_available: available } = item.branch;
              return (
                <div className="live-row" key={item.id}>
                  <h3>{item.name}</h3>
                  <div className="live-actions">
                    <Status
                      value={!offered ? "Not offered here" : available ? "Available" : "Sold out"}
                      good={offered && available}
                    />
                    {edits && offered && (
                      <ActionButton
                        run={() => api("PATCH", `${path}/menu/items/${item.id}`, { is_available: !available })}
                        done={`${item.name} is ${available ? "sold out" : "available again"}`}
                        then={items.reload}
                      >
                        {available ? "Mark sold out" : "Back in stock"}
                      </ActionButton>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </Loaded>
      <Pages meta={items.meta} go={setPage} />
    </>
  );
}
