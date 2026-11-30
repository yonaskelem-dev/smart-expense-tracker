import React from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";

const features = [
  {
    number: "01",
    title: "Keep every group organized",
    description:
      "Create a group for a trip, home, or shared plan and invite everyone who needs to be in the loop.",
  },
  {
    number: "02",
    title: "Know who paid what",
    description:
      "Record shared expenses once, split costs between group members, and keep the details easy to find.",
  },
  {
    number: "03",
    title: "Settle up with clarity",
    description:
      "See balances at a glance and understand who owes whom, without the awkward guesswork.",
  },
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f5]">
        <Loading message="Getting things ready..." size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f8f5] text-slate-950">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link to="/" className="flex items-center gap-2.5" aria-label="SmartExpense home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-950 text-lg font-bold text-white">
            $
          </span>
          <span className="text-lg font-bold tracking-tight">
            Smart<span className="text-emerald-700">Expense</span>
          </span>
        </Link>
        <nav className="flex items-center gap-3 sm:gap-6" aria-label="Main navigation">
          <Link
            to="/login"
            className="text-sm font-semibold text-slate-700 transition hover:text-emerald-800"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="rounded-full bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 sm:px-5"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:pb-28 lg:pt-20">
          <div className="relative z-10">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-900">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Shared spending, made simple
            </p>
            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
              Good times.
              <br />
              <span className="font-serif font-medium italic text-emerald-800">
                Clear
              </span>{" "}
              expenses.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Keep shared costs fair and friendships uncomplicated. Track group
              expenses, split bills, and settle up with everyone on the same page.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-950 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/10 transition hover:-translate-y-0.5 hover:bg-emerald-800"
              >
                Start tracking together
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white/60 px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-white"
              >
                See how it works
              </a>
            </div>
            <div className="mt-8 flex items-center gap-3 text-sm text-slate-500">
              <div className="flex -space-x-2" aria-hidden="true">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f8f5] bg-amber-200 text-xs font-bold text-amber-900">J</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f8f5] bg-sky-200 text-xs font-bold text-sky-900">M</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f8f5] bg-rose-200 text-xs font-bold text-rose-900">A</span>
              </div>
              <span>Better shared plans start with a clearer picture.</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-lime-200/70 blur-3xl" />
            <div className="absolute -bottom-12 -left-8 h-48 w-48 rounded-full bg-emerald-200/70 blur-3xl" />
            <div className="relative rotate-1 rounded-[2rem] border border-white/80 bg-white/75 p-3 shadow-[0_35px_100px_-45px_rgba(15,55,42,0.38)] backdrop-blur sm:p-5">
              <div className="rounded-[1.5rem] bg-[#f3f5ef] p-5 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Your group</p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight">Weekend in the city</h2>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    4 members
                  </span>
                </div>

                <div className="mt-7 rounded-2xl bg-emerald-950 p-5 text-white sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-emerald-100/75">Your group spending</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-emerald-100">This month</span>
                  </div>
                  <p className="mt-3 text-4xl font-semibold tracking-tight">$486.50</p>
                  <div className="mt-6 flex h-16 items-end gap-2" aria-label="Example spending chart">
                    {[38, 55, 43, 76, 52, 92, 67, 83, 58, 72, 48, 100].map((height, index) => (
                      <span
                        key={index}
                        className={`flex-1 rounded-t-sm ${index === 11 ? "bg-lime-300" : "bg-white/25"}`}
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">Recent expenses</h3>
                  <span className="text-xs font-medium text-slate-500">View all</span>
                </div>
                <div className="mt-3 divide-y divide-slate-200/80">
                  <div className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-lg">🍜</span>
                      <div>
                        <p className="text-sm font-semibold">Dinner together</p>
                        <p className="text-xs text-slate-500">Paid by Maya · Today</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold">$84.00</span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-lg">🚕</span>
                      <div>
                        <p className="text-sm font-semibold">Ride across town</p>
                        <p className="text-xs text-slate-500">Paid by Jordan · Yesterday</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold">$32.50</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-900/10 bg-white px-4 py-3">
                  <div>
                    <p className="text-xs text-slate-500">Your current balance</p>
                    <p className="mt-0.5 text-sm font-bold text-emerald-800">You are owed $18.25</p>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-800" aria-hidden="true">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m5 12 4 4L19 6" />
                    </svg>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-slate-200/80 bg-white/60">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Less figuring it out</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                The group money stuff, handled.
              </h2>
            </div>
            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
              {features.map((feature) => (
                <article key={feature.number} className="border-t border-slate-300 pt-5">
                  <span className="text-xs font-bold tracking-widest text-emerald-800">{feature.number}</span>
                  <h3 className="mt-4 text-lg font-bold tracking-tight">{feature.title}</h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-slate-600">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row lg:px-12">
          <p className="text-sm text-slate-500">Make the next shared plan feel easy.</p>
          <Link
            to="/register"
            className="rounded-full bg-emerald-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Create your free account
          </Link>
        </section>
      </main>

      <footer className="border-t border-slate-200/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <span>© {new Date().getFullYear()} SmartExpense</span>
          <span>Shared expenses, without the awkward math.</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
