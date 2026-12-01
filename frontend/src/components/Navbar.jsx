"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import ReminderBell from "./ReminderBell";
import PaymentConfirmModal from "./PaymentConfirmModal";
import CancellationGuideModal from "./CancellationGuideModal";
import RadialFillButton from "./RadialFillButton";
import { api } from "../api/client";

const CURRENCIES = [
  { code: "INR", label: "₹ INR" },
  { code: "USD", label: "$ USD" },
  { code: "EUR", label: "€ EUR" },
  { code: "CAD", label: "CA$ CAD" },
  { code: "AED", label: "AED AED" },
  { code: "JPY", label: "¥ JPY" },
  { code: "SGD", label: "SG$ SGD" },
  { code: "AUD", label: "A$ AUD" },
];

const NAV_LINKS = [
  { href: "/", label: "Home", exact: true },
  { href: "/subscriptions", label: "Subscriptions", exact: false },
  { href: "/dashboard", label: "Overview", exact: false },
];

const NAV_UNDERLINE_VARIANTS = {
  initial: ({ dir }) => ({
    scaleX: 0,
    transformOrigin: dir >= 0 ? "left center" : "right center",
  }),
  animate: ({ dir, hasPrev }) => ({
    scaleX: 1,
    transformOrigin: dir >= 0 ? "left center" : "right center",
    transition: {
      duration: 0.35,
      delay: hasPrev ? 0.26 : 0,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
  exit: ({ dir }) => ({
    scaleX: 0,
    transformOrigin: dir >= 0 ? "right center" : "left center",
    transition: {
      duration: 0.28,
      ease: [0.4, 0, 1, 1],
    },
  }),
};

export default function Navbar() {
  const {
    user,
    baseCurrency,
    setBaseCurrency,
    logout,
    openLogin,
    openRegister,
    openSettings,
  } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [payingSub, setPayingSub] = useState(null);
  const [guideSub, setGuideSub] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const accountMenuRef = useRef(null);

  const isNavActive = (path, exact = false) =>
    exact
      ? pathname === path
      : pathname === path || (pathname && pathname.startsWith(path + "/"));

  const activeNavIndex = NAV_LINKS.findIndex(({ href, exact }) =>
    isNavActive(href, exact)
  );
  const prevActiveIndexRef = useRef(activeNavIndex);
  const navDirectionRef = useRef(1);

  const prevNavIndex = prevActiveIndexRef.current;
  const hasPrevNav = prevNavIndex !== -1 && prevNavIndex !== activeNavIndex;
  if (
    activeNavIndex !== -1 &&
    prevNavIndex !== -1 &&
    activeNavIndex !== prevNavIndex
  ) {
    navDirectionRef.current = activeNavIndex > prevNavIndex ? 1 : -1;
  }
  const navDirection = navDirectionRef.current;

  useEffect(() => {
    prevActiveIndexRef.current = activeNavIndex;
  }, [activeNavIndex]);

  const getMobileLinkClass = (path, exact = false) => {
    const isActive = isNavActive(path, exact);
    return `block w-full py-3 text-base font-medium border-b border-line/30 transition-colors ${
      isActive ? "text-ledger" : "text-ink/70 hover:text-ink"
    }`;
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menus when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  // Close mobile menu on outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClickOutside = (e) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mobileMenuOpen]);

  // Close desktop account dropdown on outside click or escape
  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  const isLandingPage = pathname === "/";

  async function handleConfirmPayment(paymentData) {
    if (!payingSub) return;
    try {
      await api.confirmPayment(payingSub.id, paymentData);
      toast.success(`Payment logged for ${payingSub.name}!`);
      setPayingSub(null);
      window.dispatchEvent(new CustomEvent("subspens:refresh"));
      window.dispatchEvent(new CustomEvent("subtrack:refresh"));
      window.dispatchEvent(new CustomEvent("subspens:reminders-refresh"));
    } catch (err) {
      toast.error(err.message || "Could not confirm payment");
      throw err;
    }
  }

  async function handleConvertTrial(sub) {
    try {
      await api.convertTrial(sub.id);
      toast.success(`${sub.name} converted to subscription!`);
      window.dispatchEvent(new CustomEvent("subspens:refresh"));
      window.dispatchEvent(new CustomEvent("subtrack:refresh"));
      window.dispatchEvent(new CustomEvent("subspens:reminders-refresh"));
    } catch (err) {
      toast.error(err.message || "Could not convert trial");
    }
  }

  async function handleStatusChange(subscription, newStatus) {
    try {
      await api.updateSubscription(subscription.id, {
        name: subscription.name,
        category: subscription.category || "other",
        amount: Number(subscription.amount),
        currency: subscription.currency || "INR",
        billingCycle: subscription.billingCycle || "monthly",
        nextRenewalDate: String(subscription.nextRenewalDate).slice(0, 10),
        status: newStatus,
        notes: subscription.notes || "",
      });
      toast.success(newStatus === "cancelled" ? `${subscription.name} cancelled` : `${subscription.name} updated!`);
      window.dispatchEvent(new CustomEvent("subspens:refresh"));
      window.dispatchEvent(new CustomEvent("subtrack:refresh"));
      window.dispatchEvent(new CustomEvent("subspens:reminders-refresh"));
    } catch (err) {
      toast.error(err.message || "Could not update subscription");
    }
  }

  return (
    <>
      <header
        ref={mobileMenuRef}
        className={`${
          isLandingPage
            ? "fixed top-0 left-0 right-0 z-50"
            : "sticky top-0 z-40"
        } transition-all duration-300 ${
          mobileMenuOpen
            ? "bg-paper border-b border-line/50 shadow-md"
            : isScrolled
              ? "bg-paper/90 backdrop-blur-md border-b border-line/70 shadow-xs"
              : isLandingPage
                ? "bg-transparent border-b border-transparent"
                : "bg-paper/90 backdrop-blur-md border-b border-transparent"
        }`}
      >
        <div className={`relative mx-auto flex items-center justify-between px-6 sm:px-10 lg:px-14 transition-all duration-300 ${
          isScrolled ? "py-4 sm:py-4.5" : "py-5 sm:py-6"
        } max-w-[1440px] w-full`}>
          {/* Logo */}
          <div className="flex items-center">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 sm:gap-2.5 transition-opacity hover:opacity-90"
              title="Subspens - Track subscriptions for free online"
            >
              <img
                src="/logo/logo.svg"
                alt="Subspens - Free Online Subscription Tracker"
                className="h-8 w-auto object-contain shrink-0 -translate-y-0.5"
                style={{ display: 'block' }}
              />
              <img
                src="/logo/logo-t.svg"
                alt="Subspens"
                className="h-9 w-auto object-contain shrink-0"
                style={{ display: 'block' }}
              />
            </Link>
          </div>

          {/* Centered Navigation - desktop only */}
          <nav className="hidden md:flex items-center gap-6 sm:gap-8 absolute left-1/2 -translate-x-1/2">
            {NAV_LINKS.map(({ href, label, exact }) => {
              const active = isNavActive(href, exact);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`group relative px-1 pb-0.5 text-[15px] transition-colors duration-200 ${
                    active
                      ? "text-ink font-medium"
                      : "text-ink/50 hover:text-ink"
                  }`}
                >
                  {label}
                  <AnimatePresence
                    initial={false}
                    custom={{ dir: navDirection, hasPrev: hasPrevNav }}
                  >
                    {active && (
                      <motion.span
                        key="active-underline"
                        custom={{ dir: navDirection, hasPrev: hasPrevNav }}
                        variants={NAV_UNDERLINE_VARIANTS}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="absolute left-0 right-0 bottom-0 z-10 h-[2px] rounded-full bg-ledger"
                      />
                    )}
                  </AnimatePresence>
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 z-0 h-[2px] rounded-full bg-ledger/40 scale-x-0 origin-center transition-transform duration-300 ease-out group-hover:scale-x-100"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right side - desktop only */}
          <div className="hidden md:flex items-center">
            {user ? (
              /* When Logged In: [Currency Option] [Bell Icon] [Profile Picture] */
              <div className="flex items-center gap-3 sm:gap-4">
                {/* 1. Currency Option */}
                <div className="relative flex items-center">
                  <select
                    value={user.baseCurrency || baseCurrency || "INR"}
                    onChange={(e) => setBaseCurrency(e.target.value)}
                    className="appearance-none rounded-xl squircle border border-line/80 bg-paper/50 pl-2.5 pr-6 py-1 text-xs font-medium text-ink/80 outline-none hover:border-ink/20 focus:border-ink/25 text-center [text-align-last:center] cursor-pointer transition-colors"
                    title="Change default display currency for totals and analytics"
                  >
                    {CURRENCIES.map((c) => (
                      <option
                        key={c.code}
                        value={c.code}
                        className="text-left bg-white text-ink"
                      >
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <svg
                    className="pointer-events-none absolute right-1.5 h-3 w-3 text-ink/40"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>

                {/* 2. Bell Icon */}
                <ReminderBell
                  onConfirmPayment={(sub) => setPayingSub(sub)}
                  onCancelGuide={(sub) => setGuideSub(sub)}
                  onConvertTrial={(sub) => handleConvertTrial(sub)}
                />

                {/* 3. Profile Picture of the User (neat circle matching other icons) */}
                <div className="relative" ref={accountMenuRef}>
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-95 cursor-pointer select-none focus:outline-none shrink-0"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="true"
                    aria-label="User account menu"
                    title={user.name || user.email}
                  >
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name || "User profile"}
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-line/80 hover:ring-ledger/50 transition-all shrink-0 block"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-ledger/10 text-ledger text-xs font-semibold flex items-center justify-center ring-1 ring-line/80 hover:ring-ledger/50 transition-all shrink-0">
                        {(user.name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                      </div>
                    )}
                  </button>

                  {/* Dropdown Card */}
                  {accountMenuOpen && (
                    <div className="absolute right-0 top-full mt-2.5 w-72 sm:w-80 rounded-2xl sm:rounded-3xl squircle border border-line bg-paper shadow-2xl p-5 z-50 animate-in fade-in zoom-in-95 duration-150">
                      {/* Profile Picture of user, Name, Email */}
                      <div className="flex items-center gap-3.5">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.name || "User profile"}
                            className="h-14 w-14 rounded-full object-cover shrink-0 ring-2 ring-line"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-full bg-ledger/10 text-ledger font-display font-semibold text-xl flex items-center justify-center shrink-0 ring-2 ring-line/60">
                            {(user.name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display font-semibold text-base text-ink truncate leading-tight">
                            {user.name || user.email.split('@')[0]}
                          </h3>
                          <p className="text-xs text-ink/55 truncate mt-0.5" title={user.email}>
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-line/70 my-3.5" />

                      {/* 2 Options: Settings and Log out */}
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            openSettings();
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl squircle text-sm font-medium text-ink hover:bg-line/40 flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span>Settings</span>
                          <svg className="w-4 h-4 text-ink/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                          </svg>
                        </button>

                        <div className="border-t border-line/60 my-1" />

                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            logout();
                            router.push("/");
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl squircle text-sm font-medium text-ink/80 hover:text-rust hover:bg-rust/10 flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span>Log out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* When Logged Out: Keep the Log In and Sign Up buttons (no currency, no account icon) */
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={openLogin}
                  className="text-xs font-semibold text-ink/70 hover:text-ink transition-colors cursor-pointer"
                >
                  Log In
                </button>
                <RadialFillButton
                  onClick={openRegister}
                  fillClassName="bg-ledger-dark"
                  className="rounded-xl squircle bg-ledger px-4 py-2 text-xs font-semibold text-white shadow-2xs cursor-pointer"
                >
                  Sign Up
                </RadialFillButton>
              </div>
            )}
          </div>

          {/* Hamburger button - mobile only */}
          <button
            type="button"
            className="md:hidden flex items-center justify-center h-7 w-7 -mr-0.5 text-ink/80 hover:text-ink transition-colors cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent focus:outline-none [-webkit-tap-highlight-color:transparent]"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              /* X icon */
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              /* Hamburger icon */
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 w-full bg-paper border-b border-line/70 shadow-xl px-6 py-5 flex flex-col gap-1 max-h-[calc(100vh-80px)] overflow-y-auto">
            {/* Nav links */}
            <Link href="/" className={getMobileLinkClass("/", true)}>
              Home
            </Link>
            <Link
              href="/subscriptions"
              className={getMobileLinkClass("/subscriptions")}
            >
              Subscriptions
            </Link>
            <Link
              href="/dashboard"
              className={getMobileLinkClass("/dashboard")}
            >
              Overview
            </Link>

            {/* Currency Selector ONLY displayed when logged in */}
            {user && (
              <div className="flex items-center justify-between py-3 border-b border-line/30">
                <span className="text-xs font-medium text-ink/50 uppercase tracking-wider">
                  Currency
                </span>
                <div className="relative flex items-center">
                  <select
                    value={user?.baseCurrency || baseCurrency || "INR"}
                    onChange={(e) => setBaseCurrency(e.target.value)}
                    className="appearance-none rounded border border-line/80 bg-paper/60 pl-2.5 pr-6 py-1 text-xs font-medium text-ink/80 outline-none hover:border-ink/20 focus:border-ink/25 cursor-pointer transition-colors"
                    title="Change default display currency for totals and analytics"
                  >
                    {CURRENCIES.map((c) => (
                      <option
                        key={c.code}
                        value={c.code}
                        className="bg-white text-ink"
                      >
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <svg
                    className="pointer-events-none absolute right-1.5 h-3 w-3 text-ink/40"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            )}

            {/* Auth section at the bottom */}
            <div className="pt-4 mt-1 flex flex-col gap-2.5">
              {user ? (
                <>
                  <div className="flex items-center gap-2.5 px-1 py-1 mb-1">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name || "Account"}
                        className="h-8 w-8 rounded-full object-cover shrink-0 ring-1 ring-line/80"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ledger/10 text-ledger text-xs font-semibold shrink-0">
                        {(user.name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{user.name || 'Account'}</p>
                      <p className="text-[11px] text-ink/50 truncate">{user.email}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openSettings();
                    }}
                    className="w-full rounded-xl squircle border border-line/60 px-4 py-2.5 text-sm font-semibold text-ink/80 hover:text-ink hover:bg-line/20 transition-colors cursor-pointer text-left flex items-center justify-between"
                  >
                    <span>Settings</span>
                    <svg className="w-4 h-4 text-ink/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>

                  <button
                    onClick={() => {
                      logout();
                      router.push("/");
                      setMobileMenuOpen(false);
                    }}
                    className="w-full rounded-xl squircle border border-line/60 px-4 py-2.5 text-sm font-semibold text-ink/70 hover:text-rust hover:border-rust/40 transition-colors cursor-pointer text-left flex items-center justify-between"
                  >
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <>
                  <RadialFillButton
                    onClick={() => {
                      openLogin();
                      setMobileMenuOpen(false);
                    }}
                    fillClassName="bg-ledger-light"
                    className="w-full rounded-xl squircle border border-line/60 px-4 py-2.5 text-sm font-semibold text-ink/70 transition-colors duration-300 hover:text-ledger-dark hover:border-ledger/40 cursor-pointer"
                  >
                    Log In
                  </RadialFillButton>
                  <RadialFillButton
                    onClick={() => {
                      openRegister();
                      setMobileMenuOpen(false);
                    }}
                    fillClassName="bg-ledger-dark"
                    className="w-full rounded-xl squircle bg-ledger px-4 py-2.5 text-sm font-semibold text-white shadow-2xs cursor-pointer"
                  >
                    Sign Up
                  </RadialFillButton>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile background blur backdrop covering the rest of the website */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/20 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {payingSub && (
        <PaymentConfirmModal
          subscription={payingSub}
          onConfirm={handleConfirmPayment}
          onCancel={() => setPayingSub(null)}
        />
      )}

      {guideSub && (
        <CancellationGuideModal
          subscription={guideSub}
          onClose={() => setGuideSub(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </>
  );
}
