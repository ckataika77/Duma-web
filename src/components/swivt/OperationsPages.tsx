"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Clock3,
  CreditCard,
  FileText,
  MapPin,
  Megaphone,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Store,
  UsersRound,
  UtensilsCrossed,
  WalletCards,
} from "lucide-react";
import { Dialog } from "./SecondaryPages";

type Mode = "restaurant" | "admin" | "institution";
const money = (amount: number) => `MWK ${amount.toLocaleString()}`;

function ExportButton({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <button
      className="outline-action"
      onClick={() => {
        const csv = rows
          .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
          .join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `${title.toLowerCase().replace(/ /g, "-")}-demo.csv`;
        link.click();
        URL.revokeObjectURL(url);
      }}
    >
      <ArrowDownToLine size={16} /> Export CSV
    </button>
  );
}

function Finance({ mode }: { mode: Mode }) {
  const [period, setPeriod] = useState("This month");
  const [selected, setSelected] = useState<string[] | null>(null);
  const [request, setRequest] = useState(false);
  const [requested, setRequested] = useState(false);
  const transactions =
    mode === "institution"
      ? [
          ["INV-0624", "June team meals", "18 Jun 2025", "1,280,000", "Open"],
          ["INV-0524", "May team meals", "31 May 2025", "1,842,000", "Paid"],
          ["INV-0424", "April team meals", "30 Apr 2025", "1,612,000", "Paid"],
        ]
      : [
          ["PAY-2841", "Weekly settlement", "18 Jun 2025", "842,000", "Pending"],
          ["PAY-2830", "Weekly settlement", "11 Jun 2025", "928,400", "Paid"],
          ["PAY-2810", "Weekly settlement", "4 Jun 2025", "784,600", "Paid"],
          ["PAY-2790", "Monthly adjustment", "31 May 2025", "24,000", "Paid"],
        ];
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">CLEAR. TRANSPARENT. ON TIME.</span>
          <h2>
            {mode === "institution" ? "One bill. A well-fed team." : "Your money, at a glance."}
          </h2>
        </div>
        <div>
          <select
            aria-label="Reporting period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option>This month</option>
            <option>Last month</option>
          </select>
          <ExportButton
            title="Financial statement"
            rows={[["Reference", "Description", "Date", "MWK", "Status"], ...transactions]}
          />
        </div>
      </div>
      <div className="finance-summary">
        <article className="balance-dark">
          <WalletCards size={24} />
          <small>{mode === "institution" ? "CURRENT MONTH SPEND" : "AVAILABLE FOR PAYOUT"}</small>
          <strong>
            {money(period === "This month" ? (mode === "institution" ? 1280000 : 842000) : 784600)}
          </strong>
          <span>
            {mode === "institution"
              ? "June budget · MWK 2,000,000"
              : "Bank settlement · National Bank ••2841"}
          </span>
          <button onClick={() => setRequest(true)}>
            {mode === "institution" ? "View billing details" : "Request demo payout"}
            <ArrowRight size={16} />
          </button>
        </article>
        <article>
          <span className="finance-icon">
            <BarChart3 size={22} />
          </span>
          <small>{mode === "institution" ? "MEALS ORDERED" : "GROSS SALES"}</small>
          <strong>{mode === "institution" ? "84 meals" : money(924000)}</strong>
          <p>Across all locations this period</p>
        </article>
        <article>
          <span className="finance-icon">
            <CreditCard size={22} />
          </span>
          <small>{mode === "institution" ? "BUDGET REMAINING" : "PLATFORM COMMISSION"}</small>
          <strong>{money(mode === "institution" ? 720000 : 82000)}</strong>
          <p>
            {mode === "institution"
              ? "36% of monthly allowance"
              : "Clearly itemised in your statement"}
          </p>
        </article>
      </div>
      <section className="ops-panel">
        <div className="ops-panel-heading">
          <div>
            <h3>{mode === "institution" ? "Invoices" : "Settlement history"}</h3>
            <p>{period} · Sample financial activity</p>
          </div>
          <span className="soft-label">{transactions.length} records</span>
        </div>
        <div className="ops-table">
          <div className="ops-table-head">
            <span>Reference</span>
            <span>Description</span>
            <span>Date</span>
            <span>Amount</span>
            <span>Status</span>
          </div>
          {transactions.map((row) => (
            <button key={row[0]} className="ops-table-row" onClick={() => setSelected(row)}>
              <b>{row[0]}</b>
              <span>{row[1]}</span>
              <span>{row[2]}</span>
              <strong>MWK {row[3]}</strong>
              <i className={row[4] === "Paid" ? "good" : "waiting"}>{row[4]}</i>
            </button>
          ))}
        </div>
      </section>
      {selected && (
        <Dialog title={selected[0]} close={() => setSelected(null)}>
          <div className="statement-detail">
            <div className="statement-brand">
              <FileText size={29} />
              <span>
                SWIVT<small>DEMO STATEMENT</small>
              </span>
            </div>
            <h3>{selected[1]}</h3>
            <p>Issued {selected[2]}</p>
            <dl>
              <div>
                <dt>Account</dt>
                <dd>{mode === "institution" ? "Acme Malawi" : "Basil & Bloom"}</dd>
              </div>
              <div>
                <dt>Reference</dt>
                <dd>{selected[0]}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{selected[4]}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>MWK {selected[3]}</dd>
              </div>
            </dl>
            <ExportButton
              title={selected[0]}
              rows={[["Reference", "Description", "Date", "Amount", "Status"], selected]}
            />
            <p className="demo-caption">Illustrative financial document. Not a tax invoice.</p>
          </div>
        </Dialog>
      )}
      {request && (
        <Dialog
          title={mode === "institution" ? "Billing details" : "Request payout"}
          close={() => setRequest(false)}
        >
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              setRequested(true);
            }}
          >
            <p>
              {mode === "institution"
                ? "Review the details on your organisation’s demo invoice."
                : "Preview a payout to your nominated settlement account. No transfer will be made."}
            </p>
            <label>
              Account name
              <input
                required
                defaultValue={
                  mode === "institution" ? "Acme Malawi Limited" : "Basil & Bloom Limited"
                }
              />
            </label>
            <label>
              {mode === "institution" ? "Billing email" : "Settlement account"}
              <input
                required
                defaultValue={
                  mode === "institution" ? "accounts@example.com" : "National Bank · ending 2841"
                }
              />
            </label>
            {mode !== "institution" && (
              <label>
                Amount (MWK)
                <input required type="number" min={1000} max={842000} defaultValue={842000} />
              </label>
            )}
            <button className="form-submit">
              {mode === "institution" ? "Update demo billing" : "Prepare payout request"}
              <Check size={16} />
            </button>
            {requested && (
              <p className="inline-success">
                Demo {mode === "institution" ? "billing updated" : "payout request prepared"}. No
                funds have moved.
              </p>
            )}
          </form>
        </Dialog>
      )}
    </div>
  );
}

function Promotions() {
  const [campaigns, setCampaigns] = useState([
    { name: "Lunch worth looking forward to", code: "BLOOM20", discount: "20", paused: false },
    { name: "Friday feast", code: "FRIDAY15", discount: "15", paused: true },
  ]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState("10");
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">GIVE THEM A REASON TO RETURN</span>
          <h2>A little offer. A lot of love.</h2>
        </div>
        <button className="primary-action" onClick={() => setCreating(true)}>
          <Plus size={17} /> Create promotion
        </button>
      </div>
      <div className="campaign-metrics">
        <article>
          <small>Redemptions</small>
          <b>186</b>
          <span>+24 this week</span>
        </article>
        <article>
          <small>Attributed sales</small>
          <b>{money(2840000)}</b>
          <span>From active campaigns</span>
        </article>
        <article>
          <small>Repeat customers</small>
          <b>42%</b>
          <span>Ordered again within 30 days</span>
        </article>
      </div>
      <div className="campaign-grid">
        {campaigns.map((item, i) => (
          <article key={`${item.code}-${i}`}>
            <header>
              <Megaphone size={25} />
              <span className={`status-label ${item.paused ? "waiting" : "good"}`}>
                {item.paused ? "Paused" : "Active"}
              </span>
            </header>
            <strong>
              {item.discount}
              <small>% OFF</small>
            </strong>
            <h3>{item.name}</h3>
            <p>
              Code <b>{item.code}</b> · Selected menu items
            </p>
            <footer>
              <span>{i === 0 ? "186" : "0"} uses</span>
              <button
                onClick={() =>
                  setCampaigns(
                    campaigns.map((c, index) => (index === i ? { ...c, paused: !c.paused } : c)),
                  )
                }
              >
                {item.paused ? "Resume campaign" : "Pause campaign"}
              </button>
            </footer>
          </article>
        ))}
      </div>
      {creating && (
        <Dialog title="Create a promotion" close={() => setCreating(false)}>
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              setCampaigns([
                ...campaigns,
                { name, code: code.toUpperCase(), discount, paused: false },
              ]);
              setCreating(false);
            }}
          >
            <p>
              Build a sample campaign for your restaurant. Offers do not go live outside this demo.
            </p>
            <label>
              Campaign name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. A fresh start to the week"
              />
            </label>
            <div className="form-two">
              <label>
                Promo code
                <input
                  required
                  pattern="[A-Za-z0-9]{3,20}"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="BLOOM10"
                />
              </label>
              <label>
                Discount (%)
                <input
                  required
                  min={1}
                  max={80}
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </label>
            </div>
            <div className="form-two">
              <label>
                Starts
                <input type="date" required />
              </label>
              <label>
                Ends
                <input type="date" required />
              </label>
            </div>
            <button className="form-submit">
              Create demo promotion
              <ArrowRight size={16} />
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function Locations({ mode }: { mode: Mode }) {
  const [locations, setLocations] = useState([
    {
      name: mode === "institution" ? "City Centre office" : "Area 10 flagship",
      address: "Mwayi Avenue, Area 10",
      radius: "5",
      open: true,
    },
    {
      name: mode === "institution" ? "Area 10 office" : "City Centre kitchen",
      address: "Presidential Way, City Centre",
      radius: "8",
      open: true,
    },
  ]);
  const [edit, setEdit] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [radius, setRadius] = useState("5");
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">EVERY NEIGHBOURHOOD. ONE WORKSPACE.</span>
          <h2>{mode === "institution" ? "Your team’s places." : "Make yourself local."}</h2>
        </div>
        <button
          className="primary-action"
          onClick={() => {
            setName("");
            setAddress("");
            setRadius("5");
            setEdit(-1);
          }}
        >
          <Plus size={16} /> Add location
        </button>
      </div>
      <div className="location-grid">
        {locations.map((location, i) => (
          <article key={`${location.name}-${i}`}>
            <div className="location-mini-map">
              <span>
                <MapPin size={23} fill="currentColor" />
              </span>
              <small>LILONGWE</small>
            </div>
            <div className="location-content">
              <span className={`status-label ${location.open ? "good" : "waiting"}`}>
                {location.open ? "Accepting orders" : "Paused"}
              </span>
              <h3>{location.name}</h3>
              <p>{location.address}</p>
              <div className="location-facts">
                <span>
                  <Clock3 size={14} /> 08:00–21:00
                </span>
                <span>
                  <MapPin size={14} /> {location.radius} km radius
                </span>
              </div>
              <footer>
                <button
                  onClick={() => {
                    setName(location.name);
                    setAddress(location.address);
                    setRadius(location.radius);
                    setEdit(i);
                  }}
                >
                  Edit details
                  <ChevronRight size={15} />
                </button>
                <button
                  onClick={() =>
                    setLocations(
                      locations.map((v, index) => (i === index ? { ...v, open: !v.open } : v)),
                    )
                  }
                >
                  {location.open ? "Pause" : "Reopen"}
                </button>
              </footer>
            </div>
          </article>
        ))}
      </div>
      {edit !== null && (
        <Dialog
          title={edit === -1 ? "Add a location" : "Location details"}
          close={() => setEdit(null)}
        >
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              const item = { name, address, radius, open: true };
              setLocations(
                edit === -1
                  ? [...locations, item]
                  : locations.map((v, i) => (i === edit ? { ...v, ...item } : v)),
              );
              setEdit(null);
            }}
          >
            <label>
              Location name
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              Street address
              <input required value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
            <label>
              Delivery radius (km)
              <input
                required
                min={1}
                max={30}
                type="number"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
              />
            </label>
            <button className="form-submit">
              Save demo location
              <Check size={17} />
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function People({ mode }: { mode: Mode }) {
  const [people, setPeople] = useState([
    { name: "Thandi Moyo", email: "thandi@example.com", role: "Owner", status: "Active" },
    { name: "James Phiri", email: "james@example.com", role: "Branch manager", status: "Active" },
    { name: "Linda Zulu", email: "linda@example.com", role: "Finance officer", status: "Invited" },
  ]);
  const [editing, setEditing] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Member");
  const roles =
    mode === "admin"
      ? [
          "Super administrator",
          "Customer support",
          "Finance administrator",
          "Operations administrator",
          "Marketing administrator",
          "Verification administrator",
        ]
      : mode === "institution"
        ? ["Owner", "Billing administrator", "Team coordinator", "Member"]
        : [
            "Owner",
            "General manager",
            "Branch manager",
            "Order manager",
            "Kitchen staff",
            "Finance officer",
            "Menu manager",
          ];
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">GREAT TEAMS. CLEAR RESPONSIBILITIES.</span>
          <h2>The right access for every role.</h2>
        </div>
        <button
          className="primary-action"
          onClick={() => {
            setName("");
            setEmail("");
            setRole(roles[roles.length - 1]);
            setEditing(-1);
          }}
        >
          <Plus size={16} /> Invite member
        </button>
      </div>
      <div className="permission-banner">
        <ShieldCheck size={25} />
        <div>
          <h3>Permissions follow the role</h3>
          <p>
            Owners manage the workspace. Finance roles see billing. Operational roles focus on
            orders and menus. Permissions here are illustrative, not security enforcement.
          </p>
        </div>
      </div>
      <section className="ops-panel">
        {people.map((person, i) => (
          <div className="person-row" key={person.email}>
            <span className="person-avatar">
              {person.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </span>
            <div>
              <h3>{person.name}</h3>
              <p>{person.email}</p>
            </div>
            <span className="person-role">{person.role}</span>
            <span className={`status-label ${person.status === "Active" ? "good" : "waiting"}`}>
              {person.status}
            </span>
            <button
              className="outline-action"
              onClick={() => {
                setName(person.name);
                setEmail(person.email);
                setRole(person.role);
                setEditing(i);
              }}
            >
              Manage
            </button>
          </div>
        ))}
      </section>
      {editing !== null && (
        <Dialog
          title={editing === -1 ? "Invite a team member" : "Manage team access"}
          close={() => setEditing(null)}
        >
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              const person = {
                name,
                email,
                role,
                status: editing === -1 ? "Invited" : people[editing].status,
              };
              setPeople(
                editing === -1
                  ? [...people, person]
                  : people.map((v, i) => (i === editing ? person : v)),
              );
              setEditing(null);
            }}
          >
            <p>Invitations and permissions are simulated; no email is sent.</p>
            <label>
              Full name
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Workspace role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {Array.from(new Set([role, ...roles])).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <button className="form-submit">
              {editing === -1 ? "Prepare demo invitation" : "Save role"}
              <Check size={16} />
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

const queueConfig: Record<
  string,
  { intro: string; description: string; action: string; rows: string[][] }
> = {
  Verification: {
    intro: "Trust starts here.",
    description: "Review partner details and document checklists before approval.",
    action: "Approve demo application",
    rows: [
      [
        "VR-0142",
        "Mzuzu Harvest Kitchen",
        "Restaurant · Lilongwe",
        "Identity, registration, food licence",
        "Pending",
      ],
      [
        "VR-0141",
        "Tapiwa Nyirenda",
        "Rider · Blantyre",
        "Identity, vehicle registration, licence",
        "Pending",
      ],
      [
        "VR-0140",
        "Lakeside Catering",
        "Catering · Salima",
        "Business registration, food licence",
        "Approved",
      ],
    ],
  },
  Refunds: {
    intro: "Make things right.",
    description: "Review order issues, supporting notes and proposed refund amounts.",
    action: "Approve demo refund",
    rows: [
      [
        "RF-0284",
        "Tadala Banda",
        "SW-2841 · MWK 9,800",
        "Missing main dish · Customer requests a refund",
        "Pending",
      ],
      [
        "RF-0283",
        "James Phiri",
        "SW-2820 · MWK 3,500",
        "Incorrect beverage · Partial refund requested",
        "Pending",
      ],
      ["RF-0280", "Linda Zulu", "SW-2801 · MWK 12,500", "Cancelled before preparation", "Resolved"],
    ],
  },
  Complaints: {
    intro: "Every voice matters.",
    description: "Resolve customer and partner issues with a clear, auditable outcome.",
    action: "Mark resolved",
    rows: [
      [
        "CS-0148",
        "Late delivery",
        "Customer · Area 10",
        "Order arrived 25 minutes after the estimate.",
        "Open",
      ],
      [
        "CS-0147",
        "Missing item",
        "Customer · City Centre",
        "One side dish was not included in the bag.",
        "Open",
      ],
      [
        "CS-0146",
        "Pickup delay",
        "Rider · Area 3",
        "Restaurant requested an additional 15 minutes.",
        "Resolved",
      ],
    ],
  },
  "Audit logs": {
    intro: "A clear trail of every change.",
    description: "Illustrative workspace events, ordered by most recent activity.",
    action: "Acknowledge event",
    rows: [
      [
        "EV-2841",
        "Workspace settings updated",
        "Thandi Moyo · 12:42",
        "Delivery radius changed from 5 km to 8 km.",
        "Recorded",
      ],
      [
        "EV-2840",
        "Partner application reviewed",
        "Operations · 12:30",
        "Restaurant onboarding checklist reviewed.",
        "Recorded",
      ],
      [
        "EV-2839",
        "Settlement exported",
        "Finance · 11:54",
        "June sample statement exported as CSV.",
        "Recorded",
      ],
    ],
  },
  Integrations: {
    intro: "Your platform, connected.",
    description:
      "Review available integration surfaces. Live connections require backend configuration.",
    action: "Save demo configuration",
    rows: [
      [
        "INT-01",
        "Mobile money",
        "Airtel Money / TNM Mpamba",
        "Collections, reconciliation and settlement webhooks.",
        "Not connected",
      ],
      [
        "INT-02",
        "Maps & routing",
        "Geocoding / navigation",
        "Address lookup, route estimation and rider tracking.",
        "Not connected",
      ],
      [
        "INT-03",
        "Email & messaging",
        "Transactional notifications",
        "Order updates, invitations and support notifications.",
        "Not connected",
      ],
    ],
  },
  Institutions: {
    intro: "Feed teams, at scale.",
    description: "Institutional account review, billing contacts and meal programmes.",
    action: "Approve demo account",
    rows: [
      [
        "ORG-01",
        "Acme Malawi",
        "Corporate · Lilongwe",
        "126 members · 2 offices · Centralised billing",
        "Active",
      ],
      [
        "ORG-02",
        "Capital Learning Centre",
        "Education · Lilongwe",
        "240 students · Recurring weekday lunches",
        "Pending",
      ],
      [
        "ORG-03",
        "Lakeshore Foundation",
        "Non-profit · Salima",
        "48 members · Scheduled group orders",
        "Active",
      ],
    ],
  },
  "Catering partners": {
    intro: "Make every gathering count.",
    description: "Manage catering partners, service capacity and verification status.",
    action: "Approve demo partner",
    rows: [
      [
        "CAT-01",
        "Basil & Bloom Events",
        "Lilongwe · 30–250 guests",
        "Modern African menus · Full service catering",
        "Active",
      ],
      [
        "CAT-02",
        "Kaya Gatherings",
        "Lilongwe · 50–400 guests",
        "Grills, buffet service and corporate packages",
        "Active",
      ],
      [
        "CAT-03",
        "Lakeside Catering",
        "Salima · 20–200 guests",
        "Seasonal menus and waterfront celebrations",
        "Pending",
      ],
    ],
  },
  Suppliers: {
    intro: "Better ingredients. Better partners.",
    description: "An overview of sample restaurant supply partners.",
    action: "Approve demo supplier",
    rows: [
      [
        "SUP-01",
        "Green Valley Produce",
        "Lilongwe · Vegetables",
        "Weekly fresh produce supply · 14 restaurants",
        "Active",
      ],
      [
        "SUP-02",
        "Central Farm Collective",
        "Dedza · Dairy & eggs",
        "Cold chain delivery · 8 restaurants",
        "Active",
      ],
      [
        "SUP-03",
        "Lake Harvest Supply",
        "Salima · Fish",
        "Fresh fish distribution · Registration review",
        "Pending",
      ],
    ],
  },
};

function Queue({ page }: { page: string }) {
  const config = queueConfig[page];
  const [rows, setRows] = useState(config.rows);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[] | null>(null);
  const [note, setNote] = useState("");
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">SWIVT OPERATIONS</span>
          <h2>{config.intro}</h2>
          <p>{config.description}</p>
        </div>
        <ExportButton
          title={page}
          rows={[["Reference", "Name", "Details", "Notes", "Status"], ...rows]}
        />
      </div>
      <div className="queue-summary">
        {[
          ["Total records", rows.length],
          [
            "Needs attention",
            rows.filter((row) => ["Pending", "Open", "Not connected"].includes(row[4])).length,
          ],
          [
            "Reviewed",
            rows.filter((row) => ["Approved", "Resolved", "Active"].includes(row[4])).length,
          ],
        ].map(([label, value]) => (
          <article key={label}>
            <small>{label}</small>
            <b>{value}</b>
          </article>
        ))}
      </div>
      <section className="ops-panel">
        <label className="ops-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${page.toLowerCase()}`}
          />
        </label>
        {rows
          .filter((row) => row.join(" ").toLowerCase().includes(query.toLowerCase()))
          .map((row) => (
            <button
              key={row[0]}
              className="queue-row"
              onClick={() => {
                setSelected(row);
                setNote("");
              }}
            >
              <span className="queue-symbol">
                {page === "Verification" ? <ShieldCheck size={22} /> : <FileText size={22} />}
              </span>
              <div>
                <small>{row[0]}</small>
                <h3>{row[1]}</h3>
                <p>{row[2]}</p>
              </div>
              <span
                className={`status-label ${["Active", "Approved", "Resolved"].includes(row[4]) ? "good" : "waiting"}`}
              >
                {row[4]}
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
      </section>
      {selected && (
        <Dialog title={`${selected[0]} · ${selected[1]}`} close={() => setSelected(null)}>
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              setRows(
                rows.map((row) =>
                  row[0] === selected[0]
                    ? [
                        ...row.slice(0, 4),
                        page === "Integrations"
                          ? "Demo configured"
                          : page === "Audit logs"
                            ? "Acknowledged"
                            : page === "Refunds" || page === "Complaints"
                              ? "Resolved"
                              : "Approved",
                      ]
                    : row,
                ),
              );
              setSelected(null);
            }}
          >
            <div className="case-detail">
              <span className="soft-label">{selected[4]}</span>
              <h3>{selected[2]}</h3>
              <p>{selected[3]}</p>
            </div>
            {page === "Verification" && (
              <div className="review-checklist">
                {selected[3].split(", ").map((item) => (
                  <label key={item}>
                    <input required type="checkbox" />
                    {item} reviewed (sample document)
                  </label>
                ))}
              </div>
            )}
            <label>
              Review notes
              <textarea
                required
                minLength={5}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add your review outcome and reasoning"
              />
            </label>
            <p className="demo-caption">
              This is a simulated review. No account access, payment, external connection or live
              verification is changed.
            </p>
            <button className="form-submit">
              {config.action}
              <Check size={17} />
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function Reports() {
  const [report, setReport] = useState("Orders & delivery");
  const [generated, setGenerated] = useState(false);
  const data =
    report === "Financial summary"
      ? [
          ["Gross sales", "MWK 48,200,000"],
          ["Restaurant payouts", "MWK 39,524,000"],
          ["Platform commission", "MWK 6,748,000"],
          ["Rider payouts", "MWK 1,928,000"],
        ]
      : report === "Partner performance"
        ? [
            ["Active restaurants", "128"],
            ["Active riders", "264"],
            ["Average partner rating", "4.8"],
            ["Average preparation", "22 min"],
          ]
        : report === "Customer retention"
          ? [
              ["Active customers", "8,412"],
              ["Repeat order rate", "64.2%"],
              ["New customers", "1,284"],
              ["Average orders per customer", "3.4"],
            ]
          : [
              ["Orders", "2,841"],
              ["Completed deliveries", "2,752"],
              ["Cancellation rate", "3.1%"],
              ["On-time rate", "96.8%"],
            ];
  return (
    <div className="reports-layout">
      <form
        className="product-form form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          setGenerated(true);
        }}
      >
        <span className="section-kicker">MAKE INFORMED DECISIONS</span>
        <h2>Build your report.</h2>
        <p>Choose a dataset and reporting window. Exports contain sample data only.</p>
        <label>
          Report type
          <select
            value={report}
            onChange={(e) => {
              setReport(e.target.value);
              setGenerated(false);
            }}
          >
            <option>Orders & delivery</option>
            <option>Financial summary</option>
            <option>Partner performance</option>
            <option>Customer retention</option>
          </select>
        </label>
        <div className="form-two">
          <label>
            From
            <input required type="date" defaultValue="2025-06-01" />
          </label>
          <label>
            To
            <input required type="date" defaultValue="2025-06-18" />
          </label>
        </div>
        <label>
          Region
          <select>
            <option>All Malawi</option>
            <option>Lilongwe</option>
            <option>Blantyre</option>
            <option>Mzuzu</option>
          </select>
        </label>
        <button className="form-submit">
          Generate demo report
          <BarChart3 size={17} />
        </button>
      </form>
      <section className="report-preview">
        {generated ? (
          <>
            <span className="section-kicker">REPORT READY</span>
            <h2>{report}</h2>
            <p>SWIVT sample dataset · Not live analytics</p>
            <div className="report-numbers">
              {data.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>
            <ExportButton title={report} rows={[["Metric", "Value"], ...data]} />
          </>
        ) : (
          <div className="report-empty">
            <FileText size={45} strokeWidth={1} />
            <h3>A clearer view starts here.</h3>
            <p>Your report preview will appear once you generate it.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function Zones() {
  const [zones, setZones] = useState([
    { name: "Lilongwe Central", radius: "8", fee: "1500", active: true },
    { name: "Area 10 & 12", radius: "5", fee: "1200", active: true },
    { name: "Blantyre CBD", radius: "7", fee: "1800", active: false },
  ]);
  const [edit, setEdit] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [radius, setRadius] = useState("5");
  const [fee, setFee] = useState("1500");
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">REACH THE RIGHT NEIGHBOURHOODS</span>
          <h2>Deliver a little further.</h2>
        </div>
        <button
          className="primary-action"
          onClick={() => {
            setName("");
            setRadius("5");
            setFee("1500");
            setEdit(-1);
          }}
        >
          <Plus size={16} /> New zone
        </button>
      </div>
      <div className="zone-workspace">
        <div className="zone-map">
          <div className="zone-ring one" />
          <div className="zone-ring two" />
          <span className="zone-map-label">LILONGWE</span>
          <div className="zone-marker">
            <MapPin size={24} />
          </div>
          <p>Illustrative coverage · Not a geographic map</p>
        </div>
        <section className="ops-panel">
          {zones.map((zone, i) => (
            <article className="zone-config" key={zone.name}>
              <div>
                <span className={`status-label ${zone.active ? "good" : "waiting"}`}>
                  {zone.active ? "Active" : "Paused"}
                </span>
                <h3>{zone.name}</h3>
                <p>
                  {zone.radius} km radius · MWK {Number(zone.fee).toLocaleString()} base delivery
                </p>
              </div>
              <footer>
                <button
                  onClick={() => {
                    setName(zone.name);
                    setRadius(zone.radius);
                    setFee(zone.fee);
                    setEdit(i);
                  }}
                >
                  Configure
                </button>
                <button
                  onClick={() =>
                    setZones(
                      zones.map((v, index) => (index === i ? { ...v, active: !v.active } : v)),
                    )
                  }
                >
                  {zone.active ? "Pause" : "Activate"}
                </button>
              </footer>
            </article>
          ))}
        </section>
      </div>
      {edit !== null && (
        <Dialog title="Delivery zone" close={() => setEdit(null)}>
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              const zone = { name, radius, fee, active: true };
              setZones(
                edit === -1 ? [...zones, zone] : zones.map((v, i) => (i === edit ? zone : v)),
              );
              setEdit(null);
            }}
          >
            <label>
              Zone name
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="form-two">
              <label>
                Radius (km)
                <input
                  required
                  min={1}
                  max={50}
                  type="number"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                />
              </label>
              <label>
                Base fee (MWK)
                <input
                  required
                  min={0}
                  type="number"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                />
              </label>
            </div>
            <button className="form-submit">
              Save demo zone
              <Check size={16} />
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function Reviews() {
  const [replies, setReplies] = useState<Record<number, string>>({});
  const [reply, setReply] = useState<number | null>(null);
  const [text, setText] = useState("");
  return (
    <div className="ops-stack">
      <div className="review-overview">
        <div>
          <Star size={32} fill="currentColor" />
          <strong>4.9</strong>
          <span>340+ customer reviews</span>
        </div>
        <section>
          <h2>Good food gets people talking.</h2>
          <p>Read feedback, celebrate your team and keep getting better.</p>
        </section>
      </div>
      {[
        [
          "Tadala B.",
          "The harvest bowl was so fresh. Loved the dressing, and it arrived beautifully packed.",
        ],
        ["Mwayi G.", "Great chicken, generous portions. Would love a little more sauce next time."],
        ["Linda Z.", "Our new office lunch favourite. Always reliable!"],
      ].map(([name, body], i) => (
        <article className="review-item" key={name}>
          <header>
            <span className="person-avatar">{name[0]}</span>
            <div>
              <h3>{name}</h3>
              <p>Verified order · {i + 1} days ago</p>
            </div>
            <span className="review-stars">★★★★★</span>
          </header>
          <p>{body}</p>
          {replies[i] ? (
            <blockquote>
              <b>Your response</b>
              <p>{replies[i]}</p>
            </blockquote>
          ) : (
            <button
              onClick={() => {
                setText("");
                setReply(i);
              }}
            >
              Reply to review
              <ArrowRight size={14} />
            </button>
          )}
        </article>
      ))}
      {reply !== null && (
        <Dialog title="Respond to a review" close={() => setReply(null)}>
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              setReplies({ ...replies, [reply]: text });
              setReply(null);
            }}
          >
            <p>Write a thoughtful, professional response. Responses stay within this demo.</p>
            <label>
              Your reply
              <textarea
                required
                minLength={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <button className="form-submit">
              Save demo response
              <Check size={16} />
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function GroupOrder() {
  const [created, setCreated] = useState(false);
  const [name, setName] = useState("Friday team lunch");
  const [count, setCount] = useState("24");
  return (
    <div className="group-order-layout">
      <div className="group-order-intro">
        <UsersRound size={36} />
        <span className="section-kicker">EVERYONE GETS A SEAT</span>
        <h2>
          One order.
          <br />
          Every appetite.
        </h2>
        <p>Set the budget and delivery window. Give your team a clear plan for lunch.</p>
        <div>
          <Check size={17} /> Centralised billing
        </div>
        <div>
          <Check size={17} /> Dietary preferences included
        </div>
        <div>
          <Check size={17} /> A single coordinated delivery
        </div>
      </div>
      <form
        className="product-form form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          setCreated(true);
        }}
      >
        <h2>Create a group order</h2>
        <label>
          Order name
          <input
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setCreated(false);
            }}
          />
        </label>
        <div className="form-two">
          <label>
            Number of people
            <input
              required
              type="number"
              min={2}
              max={500}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
          <label>
            Budget / person (MWK)
            <input required type="number" min={3000} defaultValue={15000} />
          </label>
        </div>
        <label>
          Restaurant
          <select>
            <option>Basil & Bloom</option>
            <option>Kaya Kitchen</option>
            <option>Copper Pot</option>
          </select>
        </label>
        <div className="form-two">
          <label>
            Delivery date
            <input required type="date" min={new Date().toISOString().slice(0, 10)} />
          </label>
          <label>
            Time
            <input required type="time" defaultValue="12:30" />
          </label>
        </div>
        <label>
          Office
          <select>
            <option>City Centre office</option>
            <option>Area 10 office</option>
          </select>
        </label>
        <label>
          Dietary needs
          <textarea placeholder="Allergies, vegetarian portions or special requests" />
        </label>
        <button className="form-submit">
          Prepare group order
          <ArrowRight size={16} />
        </button>
        {created && (
          <div className="inline-success">
            <Check size={20} />
            <span>
              <b>{name}</b>
              <br />
              {count} people · Demo draft ready. No order or invitation has been sent.
            </span>
          </div>
        )}
      </form>
    </div>
  );
}

function OrderBoard({ mode }: { mode: Mode }) {
  const [orders, setOrders] = useState([
    {
      id: "SW-2841",
      name: "Tadala Banda",
      items: "Garden harvest plate × 2",
      total: 21600,
      status: "Incoming",
      time: "2 min ago",
      note: "Dressing on the side. No nuts.",
    },
    {
      id: "SW-2840",
      name: "James Phiri",
      items: "Flame-grilled chicken × 1",
      total: 14500,
      status: "Preparing",
      time: "12 min ago",
      note: "Extra house sauce.",
    },
    {
      id: "SW-2839",
      name: "Acme Malawi",
      items: "Team lunch · 12 meals",
      total: 146000,
      status: "Ready",
      time: "24 min ago",
      note: "Reception desk, City Centre office.",
    },
    {
      id: "SW-2838",
      name: "Linda Zulu",
      items: "Harvest bowl × 1",
      total: 11800,
      status: "Delivered",
      time: "1 hour ago",
      note: "Leave at reception.",
    },
  ]);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState("");
  const [minutes, setMinutes] = useState("20");
  const order = orders.find((item) => item.id === selected);
  const change = (id: string, status: string) =>
    setOrders(orders.map((item) => (item.id === id ? { ...item, status } : item)));
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">EVERY ORDER DESERVES CARE</span>
          <h2>
            {mode === "admin" ? "Keep the marketplace moving." : "Your kitchen’s next great meal."}
          </h2>
        </div>
        <span className="demo-live-label">
          <span /> Sample order feed
        </span>
      </div>
      <div className="order-filter-tabs">
        {["All", "Incoming", "Preparing", "Ready", "Delivered", "Cancelled"].map((tab) => (
          <button
            key={tab}
            className={filter === tab ? "active" : ""}
            onClick={() => setFilter(tab)}
          >
            {tab}
            <span>{orders.filter((item) => tab === "All" || item.status === tab).length}</span>
          </button>
        ))}
      </div>
      <div className="order-board">
        {orders
          .filter((item) => filter === "All" || item.status === filter)
          .map((item) => (
            <article key={item.id} className={item.status === "Incoming" ? "incoming" : ""}>
              <header>
                <b>#{item.id}</b>
                <span
                  className={`status-label ${["Ready", "Delivered"].includes(item.status) ? "good" : "waiting"}`}
                >
                  {item.status}
                </span>
              </header>
              <div className="board-customer">
                <span className="person-avatar">
                  {item.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </span>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.time}</p>
                </div>
              </div>
              <p className="board-items">{item.items}</p>
              <div className="board-note">
                <FileText size={15} />
                <p>{item.note}</p>
              </div>
              <footer>
                <strong>{money(item.total)}</strong>
                <button onClick={() => setSelected(item.id)}>
                  View order
                  <ChevronRight size={16} />
                </button>
              </footer>
              {item.status === "Incoming" && (
                <div className="board-actions">
                  <button onClick={() => change(item.id, "Cancelled")}>Reject</button>
                  <button onClick={() => change(item.id, "Preparing")}>
                    Accept order
                    <Check size={15} />
                  </button>
                </div>
              )}
            </article>
          ))}
      </div>
      {!orders.some((item) => filter === "All" || item.status === filter) && (
        <div className="empty-state">
          <Clock3 size={32} />
          <h2>Nothing here right now.</h2>
          <p>Orders with this status will appear here.</p>
        </div>
      )}
      {order && (
        <Dialog title={`Order #${order.id}`} close={() => setSelected("")}>
          <div className="product-form">
            <span className={`status-label ${order.status === "Ready" ? "good" : "waiting"}`}>
              {order.status}
            </span>
            <h2>{order.name}</h2>
            <div className="order-item-summary">
              <UtensilsCrossed size={23} />
              <span>{order.items}</span>
              <b>{money(order.total)}</b>
            </div>
            <div className="case-detail">
              <h3>Kitchen & delivery notes</h3>
              <p>{order.note}</p>
            </div>
            <p>Delivery to Area 10, Lilongwe · Rider: Chikondi M.</p>
            {["Incoming", "Preparing"].includes(order.status) && (
              <label>
                Estimated preparation (minutes)
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                />
              </label>
            )}
            {!["Delivered", "Cancelled"].includes(order.status) && (
              <button
                className="form-submit"
                onClick={() =>
                  change(
                    order.id,
                    order.status === "Incoming"
                      ? "Preparing"
                      : order.status === "Preparing"
                        ? "Ready"
                        : "Delivered",
                  )
                }
              >
                {order.status === "Incoming"
                  ? "Accept order"
                  : order.status === "Preparing"
                    ? "Mark ready for pickup"
                    : "Complete demo delivery"}
                <Check size={17} />
              </button>
            )}
            <p className="demo-caption">
              Demo status changes only. No restaurant, rider or customer is notified.
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function MenuManager() {
  const [items, setItems] = useState([
    {
      name: "Garden harvest plate",
      category: "Plant-based",
      price: 9800,
      available: true,
      image:
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80",
      description: "Fresh greens, seasonal vegetables and signature dressing.",
      allergens: "Vegetarian · May contain nuts",
    },
    {
      name: "Flame-grilled chicken",
      category: "Grills",
      price: 12500,
      available: true,
      image:
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=500&q=80",
      description: "Flame-grilled chicken with seasonal sides and house sauce.",
      allergens: "Contains dairy",
    },
    {
      name: "Butter masala & naan",
      category: "Mains",
      price: 14000,
      available: false,
      image:
        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=500&q=80",
      description: "Creamy tomato masala served with warm, fresh naan.",
      allergens: "Contains dairy and wheat",
    },
  ]);
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<number | null>(null);
  const [draft, setDraft] = useState({
    name: "",
    category: "Mains",
    price: 10000,
    available: true,
    image: "",
    description: "",
    allergens: "",
  });
  return (
    <div className="ops-stack">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">FRESH FROM YOUR KITCHEN</span>
          <h2>A menu worth coming back for.</h2>
        </div>
        <button
          className="primary-action"
          onClick={() => {
            setDraft({
              name: "",
              category: "Mains",
              price: 10000,
              available: true,
              image: items[0]?.image || "/assets/swivt-feast.png",
              description: "",
              allergens: "",
            });
            setEdit(-1);
          }}
        >
          <Plus size={16} /> Add food item
        </button>
      </div>
      <label className="ops-search">
        <Search size={17} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your menu"
        />
      </label>
      <div className="managed-menu-grid">
        {items
          .map((item, index) => ({ item, index }))
          .filter(({ item }) =>
            `${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase()),
          )
          .map(({ item, index }) => (
            <article key={`${item.name}-${index}`}>
              <div className="managed-menu-image">
                <img src={item.image} alt="" />
                <span className={`status-label ${item.available ? "good" : "waiting"}`}>
                  {item.available ? "Available" : "Unavailable"}
                </span>
              </div>
              <div>
                <small>{item.category}</small>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <strong>{money(item.price)}</strong>
                <footer>
                  <button
                    onClick={() => {
                      setDraft({ ...item });
                      setEdit(index);
                    }}
                  >
                    Edit item
                    <ChevronRight size={15} />
                  </button>
                  <button
                    onClick={() =>
                      setItems(
                        items.map((v, i) => (i === index ? { ...v, available: !v.available } : v)),
                      )
                    }
                  >
                    {item.available ? "Pause item" : "Make available"}
                  </button>
                </footer>
              </div>
            </article>
          ))}
      </div>
      {edit !== null && (
        <Dialog
          title={edit === -1 ? "Add a food item" : "Edit food item"}
          close={() => setEdit(null)}
        >
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              setItems(
                edit === -1 ? [...items, draft] : items.map((v, i) => (i === edit ? draft : v)),
              );
              setEdit(null);
            }}
          >
            <label>
              Food name
              <input
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Description
              <textarea
                required
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </label>
            <div className="form-two">
              <label>
                Category
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                >
                  <option>Mains</option>
                  <option>Grills</option>
                  <option>Plant-based</option>
                  <option>Drinks</option>
                  <option>Desserts</option>
                </select>
              </label>
              <label>
                Price (MWK)
                <input
                  required
                  type="number"
                  min={500}
                  step={100}
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                />
              </label>
            </div>
            <label>
              Dietary & allergen information
              <input
                value={draft.allergens}
                onChange={(event) => setDraft({ ...draft, allergens: event.target.value })}
                placeholder="e.g. Vegetarian · Contains dairy"
              />
            </label>
            <label>
              Photo URL
              <input
                required
                type="text"
                value={draft.image}
                onChange={(e) => setDraft({ ...draft, image: e.target.value })}
              />
            </label>
            <button className="form-submit">
              Save demo item
              <Check size={17} />
            </button>
            {edit !== -1 && (
              <button
                type="button"
                className="text-action danger-action"
                onClick={() => {
                  setItems(items.filter((_, i) => i !== edit));
                  setEdit(null);
                }}
              >
                Delete item from demo menu
              </button>
            )}
          </form>
        </Dialog>
      )}
    </div>
  );
}

export default function OperationsPage({ page, mode }: { page: string; mode: Mode }) {
  if (page === "Settings") return <PlatformSettings />;
  if (["Orders", "Live orders"].includes(page)) return <OrderBoard mode={mode} />;
  if (page === "Menu") return <MenuManager />;
  if (["Finance", "Billing", "Payouts"].includes(page)) return <Finance mode={mode} />;
  if (["Team", "Members", "Permissions"].includes(page)) return <People mode={mode} />;
  if (page === "Promotions") return <Promotions />;
  if (["Branches", "Locations"].includes(page)) return <Locations mode={mode} />;
  if (page === "Reviews") return <Reviews />;
  if (page === "Reports") return <Reports />;
  if (page === "Delivery zones") return <Zones />;
  if (page === "Group orders") return <GroupOrder />;
  if (queueConfig[page]) return <Queue page={page} />;
  return (
    <div className="module-empty">
      <Store size={28} />
      <p>Select a workspace module to get started.</p>
    </div>
  );
}

function PlatformSettings() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="workspace-settings">
      <form
        className="product-form form-panel"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}
      >
        <span className="section-kicker">PLATFORM CONFIGURATION</span>
        <h2>Set the ground rules.</h2>
        <p>
          Preview commission, delivery and service-fee configuration. These settings do not affect
          real orders or payments.
        </p>
        <div className="form-two">
          <label>
            Restaurant commission (%)
            <input required type="number" min={0} max={50} step=".5" defaultValue={12} />
          </label>
          <label>
            Service fee (MWK)
            <input required type="number" min={0} max={5000} step={100} defaultValue={500} />
          </label>
        </div>
        <div className="form-two">
          <label>
            Minimum order (MWK)
            <input required type="number" min={0} step={500} defaultValue={5000} />
          </label>
          <label>
            Default preparation (min)
            <input required type="number" min={5} max={120} defaultValue={20} />
          </label>
        </div>
        <label>
          Settlement cycle
          <select>
            <option>Weekly · Friday</option>
            <option>Fortnightly</option>
            <option>Monthly</option>
          </select>
        </label>
        <label>
          Support email
          <input type="email" required defaultValue="support@example.com" />
        </label>
        <label>
          Default currency
          <select>
            <option>Malawi Kwacha · MWK</option>
          </select>
        </label>
        <button className="form-submit">
          Save demo configuration
          <Check size={17} />
        </button>
        {saved && (
          <p className="inline-success">
            <Check size={16} /> Demo configuration updated. No live fees or settlements were
            changed.
          </p>
        )}
      </form>
      <aside className="workspace-info">
        <ShieldCheck size={30} />
        <h3>Changes with care.</h3>
        <p>
          Commission and settlement settings should be restricted to authorised administrators and
          recorded in audit logs in the connected product.
        </p>
        <span>SIMULATED PLATFORM SETTINGS</span>
      </aside>
    </div>
  );
}
