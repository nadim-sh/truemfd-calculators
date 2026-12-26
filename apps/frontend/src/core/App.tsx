import { Link } from "react-router-dom";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Calculator, CircleDollarSign, Coins, Goal, Grid3X3, Handshake, Landmark, ShieldCheck, Target, TrendingUp, WalletCards } from "lucide-react";
import { calculators } from "../calculators/definitions";
import { BrandFooter } from "./BrandFooter";
import { MobileNav } from "./MobileNav";
import { BrandHeader } from "./BrandHeader";
import { applySeo } from "./Seo";
import { InstallPrompt } from "./InstallPrompt";

export function App() {
  useEffect(() => {
    applySeo({
      title: "Premium Financial Calculators | calculators@TrueMFD",
      description: "Mutual fund illustration calculators from TrueMFD.",
      canonical: "https://calculators.truemfd.com/"
    });
  }, []);

  return (
    <main>
      <section className="landing-top">
        <BrandHeader />
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="landing-hero">
          <div className="hero-copy">
            <div className="hero-brand-card" aria-label="TrueMFD identity">
              <img src="/assets/truemfd-logo.png" alt="TrueMFD logo" />
              <div>
                <strong>TrueMFD</strong>
                <span>AMFI REGISTERED MUTUAL FUND DISTRIBUTOR &amp; SIF DISTRIBUTOR</span>
              </div>
            </div>
            <div className="hero-founder-line" aria-label="Founder and registration details">
              <span>NADIM SARFRAZ HUSAIN</span>
              <span>ARN-2213</span>
              <span>EUIN-E073190</span>
            </div>
            <p className="eyebrow ornamental">PREMIUM FINANCIAL CALCULATORS</p>
            <h1>Nine calculators. Your own figures.</h1>
            <p className="lede">See how a SIP, lumpsum or withdrawal could work out. Results are illustrations, not assured returns.</p>
            <div className="trust-badges" aria-label="Calculator strengths">
              {["Nine tools", "Your own figures", "Charts and schedules", "Illustration only"].map((item) => <span key={item}><BadgeCheck aria-hidden /> {item}</span>)}
            </div>
            <div className="hero-actions">
              <a className="button-link" href="#calculators">Explore Calculators</a>
              <a className="button-link outline" href="#education">Learn More</a>
            </div>
          </div>

          <div className="hero-insights" aria-label="Premium investment workspace">
            <div className="wealth-card main">
              <span>Illustrated value</span>
              <strong>₹2,27,93,253</strong>
              <small>₹10,000 a month for 30 years at an assumed 10% a year. Not an assured return.</small>
            </div>
            <div className="hero-chart" aria-hidden>
              {Array.from({ length: 12 }, (_, index) => <i key={index} />)}
            </div>
            <div className="wealth-card compact">
              <span>Assumed rate</span>
              <strong>10% a year</strong>
            </div>
            <div className="wealth-card compact second">
              <span>Invested</span>
              <strong>₹36,00,000</strong>
            </div>
          </div>
        </motion.div>
        <div className="brand-strip" aria-label="TrueMFD brand details">
          <img src="/assets/truemfd-logo.png" alt="TrueMFD logo" />
          <div>
            <strong>TrueMFD</strong>
            <span>AMFI Registered Mutual Fund Distributor &amp; SIF Distributor</span>
          </div>
          <p>9822204877 / 9284731200</p>
          <p>nadim@truemfd.com</p>
          <p>www.truemfd.com</p>
          <p>ARN-2213 | EUIN-E073190</p>
        </div>

        <section className="calculator-dashboard" id="calculators" aria-label="Calculator selection dashboard">
          <div className="dashboard-heading">
            <div>
              <p className="eyebrow">OUR CALCULATORS</p>
              <h2>Choose a Planning Tool</h2>
            </div>
            <span>Nine calculators. Every result depends on the figures you enter.</span>
          </div>
          <div className="dashboard-grid">
            {calculators.map((calculator, index) => (
              <Link className="calculator-card" style={{ animationDelay: `${index * 80}ms` }} to={`/calculators/${calculator.slug}`} key={calculator.slug}>
                <span className="calculator-icon">{iconFor(calculator.slug)}</span>
                <span>{calculator.category}</span>
                <h3>{calculator.name}</h3>
                <p>{calculator.summary}</p>
                <b>Calculate -&gt;</b>
              </Link>
            ))}
          </div>
        </section>
      </section>

      <section className="benefits-section" aria-label="Benefits">
        {[
          ["Fast Decisions", "Live calculations update as assumptions change."],
          ["Clear Outputs", "Charts, schedules, copy, PDF, and CSV exports stay consistent."],
          ["Goal Illustrations", "See what SIP a target amount would need, on the figures you enter."]
        ].map(([title, text]) => (
          <article key={title}>
            <ShieldCheck aria-hidden />
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className="why-section" aria-label="Why TrueMFD">
        <div className="why-heading">
          <p className="eyebrow centered">WHY TRUEMFD</p>
          <h2>Mutual fund distribution with clarity and care.</h2>
        </div>
        <div className="brand-principles">
        {[
          { item: "Trust", text: "Clear information.", icon: ShieldCheck },
          { item: "Focus", text: "Goal based investing.", icon: Target },
          { item: "Integrity", text: "Open about risks, costs and commission.", icon: BadgeCheck },
          { item: "Relationships", text: "Long-term service.", icon: Handshake }
        ].map(({ item, text, icon: Icon }) => (
          <div key={item}>
            <Icon aria-hidden />
            <strong>{item}</strong>
            <span>{text}</span>
          </div>
        ))}
        </div>
      </section>

      <section className="section split" id="education">
        <div>
          <p className="eyebrow">Investor education</p>
          <h2>Clear assumptions, no black boxes.</h2>
          <p>Every formula is transparent. Every result is explainable.</p>
        </div>
        <div className="faq-list">
          <details open>
            <summary>Are returns guaranteed?</summary>
            <p>No. Calculations are illustrations based on entered assumptions and do not promise future performance.</p>
          </details>
          <details>
            <summary>Can this integrate with truemfd.com?</summary>
            <p>Yes. The app is static frontend plus versioned REST APIs, ready for website embedding and deployment.</p>
          </details>
        </div>
      </section>
      <BrandFooter />
      <InstallPrompt />
      <MobileNav />
    </main>
  );
}

function iconFor(slug: string) {
  switch (slug) {
    case "standard-sip": return <Target aria-hidden />;
    case "step-up-sip": return <TrendingUp aria-hidden />;
    case "lumpsum": return <Coins aria-hidden />;
    case "goal-sip": return <Goal aria-hidden />;
    case "swp": return <WalletCards aria-hidden />;
    case "ppf": return <Landmark aria-hidden />;
    case "sip-vs-lumpsum": return <CircleDollarSign aria-hidden />;
    case "xirr": return <Calculator aria-hidden />;
    default: return <Grid3X3 aria-hidden />;
  }
}
