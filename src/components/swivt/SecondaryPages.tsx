"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCommerce } from "./Commerce";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CreditCard,
  Gift,
  Home,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  TrendingUp,
  UsersRound,
  WalletCards,
  X,
} from "lucide-react";

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
        ) || [],
      );
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key === "Tab") {
        const elements = focusable();
        const first = elements[0],
          last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <div className="detail-overlay" onClick={close}>
      <section
        className="detail-dialog"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <div>
            <small>SWIVT WORKSPACE</small>
            <h2>{title}</h2>
          </div>
          <button aria-label="Close dialog" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function AccountPage({ section, back }: { section: string; back: () => void }) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const { addresses, setAddresses, location, setLocation } = useCommerce();
  const [addressLabel, setAddressLabel] = useState("Home");
  const [address, setAddress] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [payments, setPayments] = useState(["Airtel Money · ending 2841", "Visa · ending 4820"]);
  const [paymentType, setPaymentType] = useState("TNM Mpamba");
  const [phone, setPhone] = useState("");
  const [preferences, setPreferences] = useState([true, true, false, true]);
  const [name, setName] = useState("Thandi Moyo");
  const [email, setEmail] = useState("thandi@example.com");
  const [ticket, setTicket] = useState(false);
  const [reward, setReward] = useState(false);
  return (
    <main className="subpage account-page">
      <button className="back-link" onClick={back}>
        <ArrowLeft size={16} /> Back to profile
      </button>
      <div className="page-intro">
        <span className="section-kicker">YOUR SWIVT</span>
        <h1>{section}</h1>
        <p>Make every delivery feel a little more you.</p>
      </div>
      {section === "Addresses" && (
        <>
          <div className="account-cards">
            {addresses.map((item, i) => (
              <article key={`${item.label}-${i}`}>
                <span className="account-symbol">
                  {i === 0 ? <Home size={22} /> : <MapPin size={22} />}
                </span>
                <div>
                  <h3>{item.label}</h3>
                  <p>{item.address}</p>
                  {i === 0 && <small className="status-pill">DEFAULT DELIVERY ADDRESS</small>}
                </div>
                <button
                  onClick={() => {
                    setEditIndex(i);
                    setAddress(item.address);
                    setAddressLabel(item.label);
                    setEditing(true);
                  }}
                >
                  Edit
                </button>
              </article>
            ))}
          </div>
          <button
            className="secondary-add"
            onClick={() => {
              setEditIndex(null);
              setAddress("");
              setAddressLabel("Other");
              setEditing(true);
            }}
          >
            <Plus size={17} /> Add new address
          </button>
        </>
      )}
      {section === "Payment methods" && (
        <>
          <div className="account-cards">
            {payments.map((item, i) => (
              <article key={item}>
                <span className="account-symbol">
                  <CreditCard size={22} />
                </span>
                <div>
                  <h3>{item.split(" · ")[0]}</h3>
                  <p>{item.split(" · ")[1]}</p>
                  {i === 0 && <small className="status-pill">PREFERRED PAYMENT</small>}
                </div>
                <button onClick={() => setPayments(payments.filter((_, index) => index !== i))}>
                  Remove
                </button>
              </article>
            ))}
          </div>
          <button className="secondary-add" onClick={() => setEditing(true)}>
            <Plus size={17} /> Add mobile money
          </button>
          <p className="demo-caption">Demo payment preferences only. No payments are processed.</p>
        </>
      )}
      {section === "SWIVT rewards" && (
        <>
          <section className="rewards-hero">
            <div>
              <span>YOUR REWARDS BALANCE</span>
              <h2>
                {reward ? "340" : "2,840"} <small>points</small>
              </h2>
              <p>Good food deserves a little something extra.</p>
            </div>
            <Gift size={64} strokeWidth={1} />
          </section>
          <h2 className="secondary-title">A little treat, on us</h2>
          <div className="reward-options">
            <article>
              <span>
                <Gift size={23} />
              </span>
              <h3>MWK 2,500 meal voucher</h3>
              <p>2,500 points · Valid on your next food order</p>
              <button disabled={reward} onClick={() => setReward(true)}>
                {reward ? "Redeemed · REWARD2500" : "Redeem reward"}
                <ArrowRight size={16} />
              </button>
            </article>
            <article>
              <span>
                <Star size={23} />
              </span>
              <h3>Free delivery</h3>
              <p>3,500 points · You’re almost there</p>
              <button disabled>660 more points needed</button>
            </article>
          </div>
          <p className="demo-caption">Demo reward redemption applies to this session only.</p>
        </>
      )}
      {section === "Notifications" && (
        <section className="preference-card">
          {[
            "Order & delivery updates",
            "Messages from your rider",
            "Offers & restaurant discoveries",
            "Rewards & referral updates",
          ].map((label, i) => (
            <div className="preference-row" key={label}>
              <span>
                <b>{label}</b>
                <small>
                  {
                    [
                      "Stay informed from kitchen to doorstep.",
                      "Never miss a pickup or delivery message.",
                      "Be first to hear about something delicious.",
                      "See your points and milestone rewards.",
                    ][i]
                  }
                </small>
              </span>
              <button
                role="switch"
                aria-label={label}
                aria-checked={preferences[i]}
                className={`preference-switch ${preferences[i] ? "enabled" : ""}`}
                onClick={() =>
                  setPreferences(preferences.map((v, index) => (i === index ? !v : v)))
                }
              >
                <span />
              </button>
            </div>
          ))}
        </section>
      )}
      {section === "Account settings" && (
        <form
          className="product-form form-panel"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
        >
          <h2>Personal details</h2>
          <label>
            Full name
            <input
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <label>
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <label>
            Phone number
            <input required type="tel" defaultValue="+265 991 234 567" />
          </label>
          <div className="form-two">
            <label>
              Language
              <select>
                <option>English</option>
                <option>Chichewa</option>
              </select>
            </label>
            <label>
              Currency
              <select>
                <option>Malawi Kwacha (MWK)</option>
              </select>
            </label>
          </div>
          <button className="form-submit">
            Save changes <Check size={17} />
          </button>
          {saved && (
            <p className="inline-success">
              <Check size={16} /> Profile updated for this demo session.
            </p>
          )}
        </form>
      )}
      {section === "Help & support" && (
        <>
          <div className="support-heading">
            <span className="account-symbol">
              <ShieldCheck size={27} />
            </span>
            <h2>We’re here to help.</h2>
            <p>Tell us what happened and we’ll help you find the next step.</p>
          </div>
          <div className="support-faq">
            {[
              [
                "Where is my order?",
                "Open Orders and select Track order to view the delivery stage, arrival time and rider details.",
              ],
              [
                "Something missing or incorrect?",
                "Keep your order number handy. Use the issue form below to describe what was missing and the outcome you would like.",
              ],
              [
                "Payments and refunds",
                "Refund eligibility depends on the issue and payment method. Contact support with your order reference for a review.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronRight size={16} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          <form
            className="product-form form-panel"
            onSubmit={(e) => {
              e.preventDefault();
              setTicket(true);
            }}
          >
            <h2>Report an issue</h2>
            <label>
              Order number
              <input required placeholder="e.g. SW-2841" />
            </label>
            <label>
              Issue type
              <select>
                <option>Missing or incorrect item</option>
                <option>Delivery issue</option>
                <option>Payment or refund</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              What happened?
              <textarea required minLength={10} placeholder="Please include a few details..." />
            </label>
            <button className="form-submit">
              {ticket ? "Update demo request" : "Preview support request"}
              <ArrowRight size={16} />
            </button>
            {ticket && (
              <p className="inline-success">
                <Check size={16} /> Demo request prepared. No message has been sent to support.
              </p>
            )}
          </form>
        </>
      )}
      {editing && (
        <Dialog
          title={section === "Addresses" ? "Delivery address" : "Add mobile money"}
          close={() => setEditing(false)}
        >
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (section === "Addresses") {
                const item = { label: addressLabel, address };
                if (editIndex !== null && addresses[editIndex].address === location)
                  setLocation(address);
                setAddresses(
                  editIndex === null
                    ? [...addresses, item]
                    : addresses.map((v, i) => (i === editIndex ? item : v)),
                );
              } else {
                setPayments([...payments, `${paymentType} · ending ${phone.slice(-4)}`]);
              }
              setEditing(false);
            }}
          >
            <p>Details are used in this prototype session only.</p>
            {section === "Addresses" ? (
              <>
                <label>
                  Address label
                  <input
                    required
                    value={addressLabel}
                    onChange={(e) => setAddressLabel(e.target.value)}
                  />
                </label>
                <label>
                  Street, area and city
                  <textarea required value={address} onChange={(e) => setAddress(e.target.value)} />
                </label>
                <label>
                  Delivery instructions
                  <input placeholder="Landmark, gate colour or entrance" />
                </label>
              </>
            ) : (
              <>
                <label>
                  Provider
                  <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
                    <option>TNM Mpamba</option>
                    <option>Airtel Money</option>
                  </select>
                </label>
                <label>
                  Mobile number
                  <input
                    required
                    type="tel"
                    pattern="[+0-9 ]{9,16}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+265"
                  />
                </label>
              </>
            )}
            <button className="form-submit">
              Save {section === "Addresses" ? "address" : "method"}
              <Check size={17} />
            </button>
          </form>
        </Dialog>
      )}
    </main>
  );
}

export function QuoteDialog({
  caterer,
  close,
  initialDate = "",
  initialGuests = "80",
}: {
  caterer: string;
  close: () => void;
  initialDate?: string;
  initialGuests?: string;
}) {
  const [sent, setSent] = useState(false);
  return (
    <Dialog title={sent ? "Your event brief is ready" : `Plan with ${caterer}`} close={close}>
      {sent ? (
        <div className="quote-success">
          <span>
            <Check size={32} />
          </span>
          <h3>A beautiful gathering starts here.</h3>
          <p>
            Your event brief has been prepared in this demo. No quote request has been sent or
            booking made.
          </p>
          <button className="form-submit" onClick={close}>
            Back to caterers
            <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <form
          className="product-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <p>Share a few details to preview your personalised event brief.</p>
          <div className="form-two">
            <label>
              Event date
              <input
                required
                type="date"
                defaultValue={initialDate}
                min={new Date().toISOString().slice(0, 10)}
              />
            </label>
            <label>
              Number of guests
              <input required type="number" min="10" max="1000" defaultValue={initialGuests} />
            </label>
          </div>
          <label>
            Event type
            <select>
              <option>Corporate event</option>
              <option>Wedding</option>
              <option>Birthday celebration</option>
              <option>Private dinner</option>
            </select>
          </label>
          <label>
            Venue / delivery location
            <input required placeholder="Venue name, area and city" />
          </label>
          <div className="form-two">
            <label>
              Budget per guest (MWK)
              <input required type="number" min="5000" step="500" defaultValue="18500" />
            </label>
            <label>
              Food preference
              <select>
                <option>Mixed menu</option>
                <option>Vegetarian</option>
                <option>Halal</option>
                <option>Vegan</option>
              </select>
            </label>
          </div>
          <label>
            Anything else?
            <textarea placeholder="Allergies, service style or special requirements" />
          </label>
          <button className="form-submit">
            Prepare event brief
            <ArrowRight size={16} />
          </button>
        </form>
      )}
    </Dialog>
  );
}

export function RiderSecondary({ page }: { page: string }) {
  const [report, setReport] = useState(false);
  if (page === "Earnings")
    return (
      <div className="rider-secondary">
        <span className="section-kicker">EVERY KILOMETRE COUNTS</span>
        <h1>Your earnings</h1>
        <section className="rider-balance">
          <WalletCards size={26} />
          <small>AVAILABLE BALANCE</small>
          <strong>MWK 84,600</strong>
          <p>Next scheduled payout · Friday</p>
        </section>
        <div className="mini-stat-grid">
          <article>
            <small>This week</small>
            <b>MWK 142,800</b>
          </article>
          <article>
            <small>Bonuses earned</small>
            <b>MWK 12,000</b>
          </article>
        </div>
        <h3 className="secondary-title">Recent deliveries</h3>
        {["Kaya Kitchen", "Basil & Bloom", "Copper Pot", "The Grain Table"].map((name, i) => (
          <div className="earning-row" key={name}>
            <span>
              <b>{name}</b>
              <small>
                Today · {12 - i}:24 · {3 + i}.2 km
              </small>
            </span>
            <strong>MWK {(4200 + i * 300).toLocaleString()}</strong>
          </div>
        ))}
      </div>
    );
  if (page === "Performance")
    return (
      <div className="rider-secondary">
        <span className="section-kicker">YOUR IMPACT</span>
        <h1>A great week, Chikondi.</h1>
        <div className="performance-score">
          <Star size={30} fill="currentColor" />
          <strong>4.9</strong>
          <p>Customer rating · 128 reviews</p>
        </div>
        <div className="mini-stat-grid">
          {[
            ["Acceptance rate", "96%"],
            ["On-time delivery", "98%"],
            ["Completed trips", "284"],
            ["Avg. delivery", "22 min"],
          ].map(([k, v]) => (
            <article key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </article>
          ))}
        </div>
        <section className="weekly-goal">
          <TrendingUp size={23} />
          <h3>Almost at your weekly goal</h3>
          <p>42 of 50 deliveries completed</p>
          <progress value={42} max={50} />
          <small>8 more deliveries to reach your target.</small>
        </section>
      </div>
    );
  return (
    <div className="rider-secondary">
      <span className="section-kicker">RIDE WITH CONFIDENCE</span>
      <h1>Your safety comes first.</h1>
      <section className="safety-card">
        <ShieldCheck size={35} />
        <h2>Need immediate help?</h2>
        <p>
          If you or someone else is in danger, stop somewhere safe and contact local emergency
          services directly.
        </p>
        <strong>This demo cannot contact emergency services.</strong>
      </section>
      <form
        className="product-form form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          setReport(true);
        }}
      >
        <h3>Report a safety issue</h3>
        <label>
          What happened?
          <select>
            <option>Unsafe delivery location</option>
            <option>Road accident</option>
            <option>Customer misconduct</option>
            <option>Restaurant concern</option>
          </select>
        </label>
        <label>
          Details
          <textarea required minLength={10} placeholder="Describe the issue and your location" />
        </label>
        <button className="form-submit">
          Prepare safety report
          <ArrowRight size={16} />
        </button>
        {report && (
          <p className="inline-success">
            Demo report prepared. No emergency or support service has been notified.
          </p>
        )}
      </form>
    </div>
  );
}

export function WorkspaceSecondary({ page, type }: { page: string; type: string }) {
  const [creating, setCreating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [plans, setPlans] = useState([
    {
      title: "Team lunch",
      when: "Monday – Friday · 12:30 PM",
      guests: "42 meals",
      place: "City Centre office",
    },
    {
      title: "Leadership meeting",
      when: "Every Wednesday · 1:00 PM",
      guests: "12 meals",
      place: "Area 10 office",
    },
    {
      title: "Friday social",
      when: "Every Friday · 5:30 PM",
      guests: "68 meals",
      place: "City Centre office",
    },
  ]);
  const [planName, setPlanName] = useState("");
  const [guests, setGuests] = useState("20");
  const [location, setLocation] = useState("City Centre office");
  const [time, setTime] = useState("12:30");
  if (page === "Meal plans")
    return (
      <>
        <div className="schedule-toolbar">
          <div>
            <h2>A well-fed team, on repeat.</h2>
            <p>Plan ahead. Keep lunch effortless.</p>
          </div>
          <button className="primary-action" onClick={() => setCreating(true)}>
            <Plus size={16} /> New meal plan
          </button>
        </div>
        <div className="schedule-grid">
          {plans.map((plan, i) => (
            <article key={`${plan.title}-${i}`}>
              <header>
                <span>RECURRING PLAN</span>
                <small>Active</small>
              </header>
              <h3>{plan.title}</h3>
              <p>{plan.when}</p>
              <div>
                <UsersIcon />
                {plan.guests}
              </div>
              <div>
                <MapPin size={15} />
                {plan.place}
              </div>
              <footer>
                <span>Centralised billing</span>
                <button onClick={() => setPlans(plans.filter((_, index) => i !== index))}>
                  Cancel plan
                </button>
              </footer>
            </article>
          ))}
        </div>
        {creating && (
          <Dialog title="Create a meal plan" close={() => setCreating(false)}>
            <form
              className="product-form"
              onSubmit={(e) => {
                e.preventDefault();
                setPlans([
                  ...plans,
                  {
                    title: planName,
                    when: `Every weekday · ${time}`,
                    guests: `${guests} meals`,
                    place: location,
                  },
                ]);
                setCreating(false);
              }}
            >
              <p>Create a recurring schedule for your team in this demo workspace.</p>
              <label>
                Plan name
                <input
                  required
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="e.g. Engineering team lunch"
                />
              </label>
              <div className="form-two">
                <label>
                  People
                  <input
                    required
                    type="number"
                    min="1"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                  />
                </label>
                <label>
                  Delivery time
                  <input
                    required
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
              </div>
              <label>
                Office location
                <select value={location} onChange={(e) => setLocation(e.target.value)}>
                  <option>City Centre office</option>
                  <option>Area 10 office</option>
                </select>
              </label>
              <label>
                Dietary requirements
                <textarea placeholder="Vegetarian, allergies or other requirements" />
              </label>
              <button className="form-submit">
                Create demo plan
                <Check size={16} />
              </button>
            </form>
          </Dialog>
        )}
      </>
    );
  if (page === "Analytics")
    return (
      <>
        <div className="analytics-summary">
          <span className="section-kicker">THIS MONTH</span>
          <h2>Know what’s working.</h2>
          <p>Your customers love fresh flavours and fast preparation.</p>
          <div className="mini-stat-grid">
            <article>
              <small>Repeat customers</small>
              <b>64.2%</b>
              <span>+8.4% vs last month</span>
            </article>
            <article>
              <small>Average order value</small>
              <b>MWK 17,540</b>
              <span>+5.2% vs last month</span>
            </article>
            <article>
              <small>Orders completed</small>
              <b>1,284</b>
              <span>+18.6% vs last month</span>
            </article>
          </div>
        </div>
        <div className="analytics-grid">
          <section>
            <h3>Your most-loved dishes</h3>
            {[
              ["Harvest bowl", 86],
              ["Flame-grilled chicken", 72],
              ["Mushroom flatbread", 54],
              ["Butter masala", 38],
            ].map(([label, value], i) => (
              <div className="ranking-row" key={label}>
                <span>0{i + 1}</span>
                <div>
                  <b>{label}</b>
                  <progress max={100} value={value as number} />
                </div>
                <strong>{value} orders</strong>
              </div>
            ))}
          </section>
          <section>
            <h3>When your kitchen is busiest</h3>
            {[
              ["Lunch · 12–2 PM", 78],
              ["Dinner · 6–8 PM", 94],
              ["Afternoon · 2–5 PM", 35],
              ["Morning · 8–11 AM", 26],
            ].map(([label, value]) => (
              <div className="peak-row" key={label}>
                <span>{label}</span>
                <progress value={value as number} max={100} />
              </div>
            ))}
            <p className="demo-caption">Illustrative analytics for the SWIVT demo.</p>
          </section>
        </div>
      </>
    );
  return (
    <div className="workspace-settings">
      <form
        className="product-form form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
      >
        <h2>Workspace details</h2>
        <p>Your public information and operational preferences.</p>
        <label>
          Workspace name
          <input
            required
            defaultValue={
              type === "restaurant"
                ? "Basil & Bloom"
                : type === "institution"
                  ? "Acme Malawi"
                  : "SWIVT Operations"
            }
          />
        </label>
        <label>
          Contact email
          <input required type="email" defaultValue="hello@example.com" />
        </label>
        <label>
          Address
          <input required defaultValue="Area 10, Lilongwe, Malawi" />
        </label>
        <div className="form-two">
          <label>
            Opening time
            <input type="time" defaultValue="08:00" required />
          </label>
          <label>
            Closing time
            <input type="time" defaultValue="21:00" required />
          </label>
        </div>
        <label>
          Timezone
          <select>
            <option>Africa/Blantyre (CAT)</option>
          </select>
        </label>
        <button className="form-submit">
          Save demo preferences
          <Check size={16} />
        </button>
        {saved && (
          <p className="inline-success">
            <Check size={16} /> Workspace preferences updated for this session.
          </p>
        )}
      </form>
      <aside className="workspace-info">
        <ShieldCheck size={28} />
        <h3>One workspace. Clear permissions.</h3>
        <p>
          Keep billing and account administration restricted to authorised team members. Role
          assignments in this prototype do not grant real access.
        </p>
        <span>DEMO WORKSPACE</span>
      </aside>
    </div>
  );
}

function UsersIcon() {
  return <UsersRound size={15} />;
}

export function RiderDelivery({ finish }: { finish: () => void }) {
  const [stage, setStage] = useState(0);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const stages = [
    "Head to pickup",
    "Verify collection",
    "Deliver to Thandi",
    "Confirm delivery",
    "Delivery complete",
  ];
  return (
    <div className="rider-secondary delivery-workflow">
      <span className="section-kicker">ACTIVE DELIVERY · SW-2841</span>
      <h1>{stages[stage]}</h1>
      <div className="delivery-stage-bar">
        {stages.slice(0, 4).map((step, i) => (
          <span key={step} className={stage >= i ? "filled" : ""} />
        ))}
      </div>
      {stage === 4 ? (
        <div className="quote-success">
          <span>
            <Check size={32} />
          </span>
          <h3>Nicely delivered.</h3>
          <p>This demo delivery is complete. Estimated earnings: MWK 4,200.</p>
          <button className="form-submit" onClick={finish}>
            Find next delivery
            <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <>
          <article className="delivery-destination">
            <small>{stage < 2 ? "PICKUP LOCATION" : "DROP-OFF LOCATION"}</small>
            <h2>{stage < 2 ? "Kaya Kitchen" : "Thandi Moyo"}</h2>
            <p>
              {stage < 2 ? "Chilambula Road, Area 3, Lilongwe" : "Mwayi Avenue, Area 10, Lilongwe"}
            </p>
            <div>
              <MapPin size={17} />
              {stage < 2 ? "1.4 km to pickup" : "3.4 km to destination"}
            </div>
          </article>
          <div className="delivery-directions">
            <h3>{stage < 2 ? "Pickup instructions" : "Delivery instructions"}</h3>
            <p>
              {stage < 2
                ? "Use the side entrance beside the courtyard. Ask the counter team for order SW-2841. Check the order number before collecting."
                : "Green gate, second house on the left. Please ring the bell and ask for Thandi. Keep the order upright."}
            </p>
            <small>Illustrative route only. This prototype does not provide GPS navigation.</small>
          </div>
          {stage === 1 && (
            <div className="pickup-checklist">
              <p>Before leaving, confirm:</p>
              {[
                "Order number matches SW-2841",
                "1 meal and cutlery packed",
                "Bag is sealed and secure",
              ].map((item) => (
                <label key={item}>
                  <input type="checkbox" form="rider-step" required />
                  {item}
                </label>
              ))}
            </div>
          )}
          {stage === 3 && (
            <label className="otp-field">
              Customer delivery code
              <input
                form="rider-step"
                required
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError("");
                }}
                placeholder="0000"
              />
              <small>For this demo, enter 8416.</small>
              {error && <span role="alert">{error}</span>}
            </label>
          )}
          <form
            id="rider-step"
            onSubmit={(e) => {
              e.preventDefault();
              if (stage === 3 && code !== "8416") {
                setError("That code doesn’t match. Try the demo code 8416.");
                return;
              }
              setStage(stage + 1);
            }}
          >
            <button className="form-submit">
              {
                [
                  "I’ve arrived at pickup",
                  "Confirm pickup",
                  "I’ve arrived at customer",
                  "Confirm delivery",
                ][stage]
              }
              <ArrowRight size={16} />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
