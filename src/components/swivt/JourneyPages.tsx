"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  CreditCard,
  Gift,
  Heart,
  MapPin,
  MessageCircle,
  PackageCheck,
  Search,
  ShieldCheck,
  Star,
  Store,
  Zap,
} from "lucide-react";
import { Dialog } from "./SecondaryPages";

export function OnboardingPreview({ close }: { close: () => void }) {
  const [screen, setScreen] = useState("welcome");
  const [slide, setSlide] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const slides = [
    {
      icon: Search,
      title: "Discover your next favourite.",
      copy: "The neighbourhood spots you love. The hidden gems you haven’t met yet.",
    },
    {
      icon: Heart,
      title: "Made for your appetite.",
      copy: "Explore menus, make it yours and build the perfect order.",
    },
    {
      icon: Zap,
      title: "Good food. Right on time.",
      copy: "Follow your delivery from the kitchen to your doorstep.",
    },
  ];
  const SlideIcon = slides[slide].icon;
  return (
    <Dialog title="Welcome to SWIVT" close={close}>
      <div className="onboarding-preview">
        <div className="demo-ribbon">
          <ShieldCheck size={14} /> Interface preview · No real account is created
        </div>
        {screen === "welcome" ? (
          <>
            <div className="onboarding-art">
              <SlideIcon size={62} strokeWidth={1.3} />
              <span>SWIVT DELIVERIES</span>
            </div>
            <div className="onboarding-copy">
              <span className="section-kicker">GOOD FOOD. GOOD DAYS.</span>
              <h2>{slides[slide].title}</h2>
              <p>{slides[slide].copy}</p>
              <div className="slide-dots">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    aria-label={`Onboarding slide ${i + 1}`}
                    className={slide === i ? "active" : ""}
                    onClick={() => setSlide(i)}
                  />
                ))}
              </div>
              <button
                className="form-submit"
                onClick={() => (slide < 2 ? setSlide(slide + 1) : setScreen("signup"))}
              >
                {slide < 2 ? "Next" : "Get started"}
                <ArrowRight size={17} />
              </button>
              <button className="text-action" onClick={() => setScreen("login")}>
                Already have an account? Sign in
              </button>
            </div>
          </>
        ) : screen === "complete" ? (
          <div className="quote-success">
            <span>
              <Check size={32} />
            </span>
            <h3>You’re ready to explore.</h3>
            <p>
              The onboarding preview is complete. No account, authentication session or verification
              has been created.
            </p>
            <button className="form-submit" onClick={close}>
              Back to SWIVT
              <ArrowRight size={17} />
            </button>
          </div>
        ) : screen === "reset-complete" ? (
          <div className="quote-success">
            <span>
              <MessageCircle size={30} />
            </span>
            <h3>Reset preview ready.</h3>
            <p>
              In a connected product, a password-reset link would be sent to your registered email.
              This demo hasn’t sent an email.
            </p>
            <button className="form-submit" onClick={() => setScreen("login")}>
              Back to sign in
            </button>
          </div>
        ) : (
          <form
            className="product-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (screen === "verify") {
                if (otp !== "123456") {
                  setError("Use the demo verification code 123456.");
                  return;
                }
                setScreen("setup");
              } else if (screen === "reset") {
                setScreen("reset-complete");
              } else if (screen === "setup") {
                setScreen("complete");
              } else setScreen("verify");
            }}
          >
            <button
              className="back-link"
              type="button"
              onClick={() => {
                setScreen("welcome");
                setError("");
              }}
            >
              <ArrowLeft size={15} /> Back
            </button>
            <div>
              <span className="section-kicker">
                {screen === "verify"
                  ? "ONE SMALL STEP"
                  : screen === "setup"
                    ? "MAKE YOURSELF AT HOME"
                    : "WELCOME TO THE TABLE"}
              </span>
              <h2>
                {screen === "login"
                  ? "Sign in to your good days."
                  : screen === "verify"
                    ? "Verify your number."
                    : screen === "reset"
                      ? "Let’s get you back in."
                      : screen === "setup"
                        ? "Your delivery details."
                        : "A fresh start, with SWIVT."}
              </h2>
            </div>
            {["signup", "login"].includes(screen) && (
              <>
                {screen === "signup" && (
                  <label>
                    Full name
                    <input
                      required
                      autoComplete="off"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Use a sample name"
                    />
                  </label>
                )}
                <label>
                  Email address
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
                <label>
                  Phone number
                  <input
                    required
                    type="tel"
                    pattern="[+0-9 ]{9,16}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+265"
                  />
                </label>
                <p className="demo-caption">
                  This is a password-free screen preview. Use sample contact details only.
                </p>
              </>
            )}
            {screen === "reset" && (
              <label>
                Email address
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>
            )}
            {screen === "verify" && (
              <>
                <p>
                  Preview verification for {phone || "your mobile number"}. No SMS has been sent.
                </p>
                <label>
                  Demo code
                  <input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value);
                      setError("");
                    }}
                    placeholder="123456"
                  />
                </label>
                <small className="demo-caption">Enter 123456 to continue.</small>
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
              </>
            )}
            {screen === "setup" && (
              <>
                <label>
                  Preferred name
                  <input required defaultValue={name || "Thandi"} />
                </label>
                <label>
                  Delivery address
                  <input required placeholder="Street, area and city" />
                </label>
                <label>
                  Delivery notes
                  <textarea placeholder="A landmark or entrance description" />
                </label>
              </>
            )}
            <button className="form-submit">
              {screen === "verify"
                ? "Verify demo code"
                : screen === "reset"
                  ? "Preview reset"
                  : screen === "setup"
                    ? "Finish preview"
                    : "Continue"}
              <ArrowRight size={17} />
            </button>
            {["login", "signup"].includes(screen) && (
              <>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => setScreen(screen === "login" ? "signup" : "login")}
                >
                  {screen === "login" ? "New here? Create an account" : "Already a member? Sign in"}
                </button>
                <button type="button" className="text-action" onClick={() => setScreen("reset")}>
                  Forgot your password?
                </button>
                <button disabled type="button" className="google-preview">
                  Google sign-in · requires live authentication
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </Dialog>
  );
}

export function OrderDetails({ restaurant, close }: { restaurant: string; close: () => void }) {
  const [tab, setTab] = useState("Receipt");
  const [rating, setRating] = useState(5);
  const [saved, setSaved] = useState(false);
  return (
    <Dialog title={restaurant} close={close}>
      <div className="order-detail-banner">
        <PackageCheck size={26} />
        <div>
          <span>DELIVERED</span>
          <h3>A good meal, delivered.</h3>
          <p>Order SW-2820 · 12 June 2025</p>
        </div>
      </div>
      <div className="detail-tabs">
        {["Receipt", "Review", "Report an issue"].map((item) => (
          <button
            className={tab === item ? "active" : ""}
            onClick={() => {
              setTab(item);
              setSaved(false);
            }}
            key={item}
          >
            {item}
          </button>
        ))}
      </div>
      {tab === "Receipt" ? (
        <div className="statement-detail">
          <dl>
            <div>
              <dt>Garden harvest plate × 1</dt>
              <dd>MWK 9,800</dd>
            </div>
            <div>
              <dt>Delivery fee</dt>
              <dd>MWK 1,500</dd>
            </div>
            <div>
              <dt>Service fee</dt>
              <dd>MWK 500</dd>
            </div>
            <div>
              <dt>Total paid</dt>
              <dd>MWK 11,800</dd>
            </div>
          </dl>
          <div className="receipt-meta">
            <span>
              <MapPin size={16} /> Area 10, Lilongwe
            </span>
            <span>
              <CreditCard size={16} /> Airtel Money · ••2841
            </span>
            <span>
              <Clock3 size={16} /> Delivered 12:42 PM
            </span>
          </div>
          <p className="demo-caption">Illustrative order receipt. Not proof of a real payment.</p>
        </div>
      ) : (
        <form
          className="product-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
        >
          {tab === "Review" ? (
            <>
              <h3>How was your meal?</h3>
              <div className="rating-picker">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    type="button"
                    key={value}
                    aria-label={`${value} stars`}
                    onClick={() => setRating(value)}
                  >
                    <Star size={32} fill={value <= rating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
              <label>
                Your review
                <textarea
                  required
                  minLength={5}
                  placeholder="What did you love? What could be better?"
                />
              </label>
            </>
          ) : (
            <>
              <h3>Let’s make this right.</h3>
              <label>
                Issue type
                <select>
                  <option>Missing item</option>
                  <option>Incorrect meal</option>
                  <option>Food quality</option>
                  <option>Delivery problem</option>
                  <option>Payment / refund</option>
                </select>
              </label>
              <label>
                What happened?
                <textarea
                  required
                  minLength={10}
                  placeholder="Describe the issue so we can understand it."
                />
              </label>
              <label>
                Preferred outcome
                <select>
                  <option>Refund review</option>
                  <option>Restaurant follow-up</option>
                  <option>Contact support</option>
                </select>
              </label>
            </>
          )}
          <button className="form-submit">
            {tab === "Review" ? "Save demo review" : "Prepare issue report"}
            <Check size={17} />
          </button>
          {saved && (
            <p className="inline-success">
              <Check size={17} />
              {tab === "Review"
                ? "Your sample review is saved in this dialog."
                : "Your report is prepared. No support message or refund has been sent."}
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}

export function ReferralPage({ back }: { back: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <main className="subpage referral-page">
      <button className="back-link" onClick={back}>
        <ArrowLeft size={16} /> Back to profile
      </button>
      <section>
        <span className="referral-symbol">
          <Gift size={55} strokeWidth={1.2} />
        </span>
        <span className="section-kicker">GOOD THINGS ARE BETTER SHARED</span>
        <h1>
          Bring a friend.
          <br />
          Share the good food.
        </h1>
        <p>
          Preview SWIVT’s referral experience. A little thank-you for you, a warm welcome for them.
        </p>
        <div className="referral-code">
          <span>THANDI5</span>
          <button
            onClick={() => {
              navigator.clipboard
                ?.writeText("THANDI5")
                .then(() => setCopied(true))
                .catch(() => setCopied(false));
            }}
          >
            {copied ? "Copied" : "Copy code"}
          </button>
        </div>
        <div className="referral-steps">
          {[
            ["01", "Share your code", "Send your personal code to a friend."],
            ["02", "They discover SWIVT", "Your friend explores their first order."],
            [
              "03",
              "Everyone enjoys a treat",
              "Referral credits would appear in a connected account.",
            ],
          ].map(([n, title, body]) => (
            <article key={n}>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <small className="demo-caption">
          Sample referral programme only. No credits or invitations are issued.
        </small>
      </section>
    </main>
  );
}

export function BookingCentre() {
  const [selected, setSelected] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  return (
    <div className="booking-centre">
      <div className="section-heading">
        <div>
          <span className="section-kicker">YOUR GATHERINGS</span>
          <h2>Plans worth looking forward to.</h2>
        </div>
      </div>
      <div className="booking-summary">
        <span>
          <Store size={28} />
        </span>
        <div>
          <small>DEMO BOOKING · EVT-0142</small>
          <h3>Acme team celebration</h3>
          <p>Basil & Bloom Events · 80 guests · City Centre</p>
        </div>
        <i className={`status-label ${confirmed ? "good" : "waiting"}`}>
          {cancelled ? "Cancelled" : confirmed ? "Demo confirmed" : "Quotation ready"}
        </i>
        <button className="outline-action" onClick={() => setSelected(true)}>
          View booking
          <ChevronIcon />
        </button>
      </div>
      <div className="booking-note">
        <ShieldCheck size={19} />
        <p>
          Sample booking only. Confirming here does not reserve a venue, notify a caterer or take a
          payment.
        </p>
      </div>
      {selected && (
        <Dialog title="Acme team celebration" close={() => setSelected(false)}>
          <div className="statement-detail">
            <span className="section-kicker">BASIL & BLOOM EVENTS</span>
            <h3>A table for 80.</h3>
            <p>Buffet menu · Full service · City Centre</p>
            <dl>
              <div>
                <dt>Food · 80 × MWK 18,500</dt>
                <dd>MWK 1,480,000</dd>
              </div>
              <div>
                <dt>Service & setup</dt>
                <dd>MWK 120,000</dd>
              </div>
              <div>
                <dt>Total quotation</dt>
                <dd>MWK 1,600,000</dd>
              </div>
              <div>
                <dt>Deposit (30%)</dt>
                <dd>MWK 480,000</dd>
              </div>
            </dl>
            <div className="quote-inclusions">
              <h4>Included in your package</h4>
              <p>
                Three mains, two sides, fresh salads, table service, serving equipment and setup.
              </p>
            </div>
            {cancelled ? (
              <p className="inline-success">This demo booking has been cancelled.</p>
            ) : confirmed ? (
              <p className="inline-success">
                <Check size={16} /> Demo booking confirmed. No payment has been charged.
              </p>
            ) : (
              <>
                <button className="form-submit" onClick={() => setConfirmed(true)}>
                  Confirm demo booking
                  <Check size={17} />
                </button>
                <button className="text-action" onClick={() => setCancelled(true)}>
                  Decline quotation
                </button>
              </>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
function ChevronIcon() {
  return <ArrowRight size={15} />;
}

export function DeliveryContact({ mode, close }: { mode: string; close: () => void }) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([
    "Hi Thandi, I’m on my way. I’ll ring the bell when I arrive.",
  ]);
  return (
    <Dialog title={mode === "message" ? "Message Chikondi" : "Delivery route"} close={close}>
      {mode === "message" ? (
        <div className="delivery-chat">
          <div className="chat-person">
            <span>CM</span>
            <div>
              <b>Chikondi M.</b>
              <small>Your delivery partner · Demo chat</small>
            </div>
          </div>
          <div className="chat-bubbles">
            {messages.map((message, i) => (
              <p key={i} className={i ? "outgoing" : ""}>
                {message}
                <small>{i ? "Saved locally · not sent" : "Sample message"}</small>
              </p>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) {
                setMessages([...messages, draft.trim()]);
                setDraft("");
              }
            }}
          >
            <input
              required
              maxLength={500}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a demo message"
              aria-label="Message text"
            />
            <button aria-label="Add demo message">
              <ArrowRight size={20} />
            </button>
          </form>
        </div>
      ) : (
        <div className="product-form">
          <div className="route-summary">
            <span>
              <Store size={20} />
            </span>
            <div>
              <small>PICKUP</small>
              <h3>Basil & Bloom</h3>
              <p>Area 10, Lilongwe</p>
            </div>
          </div>
          <div className="route-summary">
            <span>
              <MapPin size={20} />
            </span>
            <div>
              <small>DELIVERY</small>
              <h3>Mwayi Avenue</h3>
              <p>Area 10, Lilongwe · 4.8 km route</p>
            </div>
          </div>
          <div className="case-detail">
            <h3>About this route</h3>
            <p>
              The map is an illustration and locations do not update. Live rider coordinates and
              turn-by-turn directions require a connected mapping service.
            </p>
          </div>
          <button className="form-submit" onClick={close}>
            Return to tracking
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </Dialog>
  );
}

export function PartnerSetup({ close }: { close: () => void }) {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    phone: "",
    vehicle: "Motorcycle",
    registration: "",
    emergency: "",
  });
  const [documents, setDocuments] = useState<Record<string, string>>({});
  return (
    <Dialog title="Become a delivery partner" close={close}>
      {submitted ? (
        <div className="quote-success">
          <span>
            <ShieldCheck size={32} />
          </span>
          <h3>Your application preview is ready.</h3>
          <p>
            {draft.name}, your sample application is prepared for review. No documents have been
            uploaded or submitted, and no rider account has been created.
          </p>
          <button className="form-submit" onClick={close}>
            Back to workspace
            <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <form
          className="product-form"
          onSubmit={(e) => {
            e.preventDefault();
            setStep(step + 1);
            if (step === 3) setSubmitted(true);
          }}
        >
          <div className="application-steps">
            {["Personal", "Vehicle", "Documents", "Review"].map((label, i) => (
              <span className={i <= step ? "active" : ""} key={label}>
                <b>{i + 1}</b>
                {label}
              </span>
            ))}
          </div>
          <p>
            Rider onboarding interface preview. Use sample information only; selected files stay on
            your device.
          </p>
          {step === 0 && (
            <>
              <label>
                Full name
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </label>
              <label>
                Phone number
                <input
                  required
                  type="tel"
                  pattern="[+0-9 ]{9,16}"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                />
              </label>
              <label>
                Emergency contact
                <input
                  required
                  value={draft.emergency}
                  onChange={(e) => setDraft({ ...draft, emergency: e.target.value })}
                  placeholder="Name and contact number"
                />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <label>
                Vehicle type
                <select
                  value={draft.vehicle}
                  onChange={(e) => setDraft({ ...draft, vehicle: e.target.value })}
                >
                  <option>Motorcycle</option>
                  <option>Bicycle</option>
                  <option>Car</option>
                </select>
              </label>
              <label>
                Vehicle registration / identification
                <input
                  required
                  value={draft.registration}
                  onChange={(e) => setDraft({ ...draft, registration: e.target.value })}
                />
              </label>
              <label>
                Primary delivery city
                <select>
                  <option>Lilongwe</option>
                  <option>Blantyre</option>
                  <option>Mzuzu</option>
                </select>
              </label>
            </>
          )}
          {step === 2 && (
            <div className="document-upload-list">
              {[
                "Identity document",
                ...(draft.vehicle === "Bicycle" ? [] : ["Driving licence"]),
                "Vehicle identification",
              ].map((label) => (
                <label key={label}>
                  <span>{label}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    required={!documents[label]}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setDocuments({ ...documents, [label]: file.name });
                    }}
                  />
                  {documents[label] && (
                    <small>
                      <Check size={14} />
                      {documents[label]} · local file only
                    </small>
                  )}
                </label>
              ))}
            </div>
          )}
          {step === 3 && (
            <div className="application-review">
              <h3>Review your details</h3>
              <dl>
                {[
                  ["Name", draft.name],
                  ["Phone", draft.phone],
                  ["Vehicle", draft.vehicle],
                  ["Registration", draft.registration],
                  ["Emergency contact", draft.emergency],
                  ["Document files", `${Object.keys(documents).length} selected locally`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <label className="review-consent">
                <input type="checkbox" required />I understand this is a UI preview, not a real
                application.
              </label>
            </div>
          )}
          <div className="form-button-row">
            {step > 0 && (
              <button type="button" className="outline-action" onClick={() => setStep(step - 1)}>
                <ArrowLeft size={16} /> Back
              </button>
            )}
            <button className="form-submit">
              {step === 3 ? "Finish application preview" : "Continue"}
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

export function CateringPackages({ requestQuote }: { requestQuote: (provider: string) => void }) {
  const [guests, setGuests] = useState(80);
  const providers = [
    {
      name: "Basil & Bloom Events",
      price: 18500,
      title: "The modern African table",
      features: ["3 mains & 2 sides", "Seasonal salads", "Buffet service", "Serving equipment"],
      rating: "4.9",
    },
    {
      name: "Kaya Gatherings",
      price: 15500,
      title: "The generous grill",
      features: [
        "Live grill station",
        "2 mains & 3 sides",
        "Fresh bread & sauces",
        "Setup included",
      ],
      rating: "4.8",
    },
    {
      name: "Copper Pot Celebrations",
      price: 17000,
      title: "A feast to remember",
      features: [
        "3 curries & fresh naan",
        "Vegetarian choices",
        "Rice & dessert",
        "Buffet service",
      ],
      rating: "4.7",
    },
  ];
  return (
    <section className="packages-page">
      <div className="ops-toolbar">
        <div>
          <span className="section-kicker">COMPARE YOUR OPTIONS</span>
          <h2>Find your kind of gathering.</h2>
          <p>Sample packages to help you plan. Final prices would be confirmed by the caterer.</p>
        </div>
        <label className="guest-calculator">
          Your guest count
          <input
            type="number"
            min={10}
            max={1000}
            value={guests}
            onChange={(e) => setGuests(Math.max(10, Math.min(1000, Number(e.target.value))))}
          />
        </label>
      </div>
      <div className="package-grid">
        {providers.map((provider, i) => (
          <article className={i === 0 ? "featured" : ""} key={provider.name}>
            <header>
              <span>{i === 0 ? "HOST FAVOURITE" : "CURATED CATERER"}</span>
              <small>
                <Star size={13} fill="currentColor" />
                {provider.rating}
              </small>
            </header>
            <h3>{provider.title}</h3>
            <p>{provider.name}</p>
            <div className="package-price">
              <strong>MWK {provider.price.toLocaleString()}</strong>
              <span>per guest</span>
            </div>
            <ul>
              {provider.features.map((feature) => (
                <li key={feature}>
                  <Check size={16} />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="package-total">
              <small>Estimate for {guests} guests</small>
              <b>MWK {(provider.price * guests).toLocaleString()}</b>
            </div>
            <button className="form-submit" onClick={() => requestQuote(provider.name)}>
              Request a quote
              <ArrowRight size={17} />
            </button>
            <small className="demo-caption">Service fees may vary · Sample pricing</small>
          </article>
        ))}
      </div>
    </section>
  );
}
