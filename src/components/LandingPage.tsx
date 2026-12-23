import { FormEvent, useState } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Menu, X } from 'lucide-react';
import { ASSET_IMAGES } from '../data/seedData';
import { ConsoleSection } from '../types';
import { MediaFrame } from './MediaFrame';

interface LandingPageProps {
  onOpenConsole: (section?: ConsoleSection, flightFilter?: string) => void;
  disruptedFlightCount: number;
  pendingPassengerCount: number;
}

interface DemoFormState {
  fullName: string;
  email: string;
  organization: string;
  departures: string;
}

export function LandingPage({
  onOpenConsole,
  disruptedFlightCount,
  pendingPassengerCount,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [form, setForm] = useState<DemoFormState>({
    fullName: '',
    email: '',
    organization: '',
    departures: '150–400 daily departures',
  });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof DemoFormState, string>>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleDemoSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors: Partial<Record<keyof DemoFormState, string>> = {};

    if (form.fullName.trim().length < 2) {
      errors.fullName = 'Enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(form.email.trim())) {
      errors.email = 'Enter a valid work email address.';
    }
    if (form.organization.trim().length < 2) {
      errors.organization = 'Enter your airline or airport hub name.';
    }

    setFormErrors(errors);
    if (Object.keys(errors).length === 0) {
      setSubmitted(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0B1320]">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#F6F8FB]/95 backdrop-blur-sm border-b border-[#E2E8F0]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0B1320] whitespace-nowrap shrink-0"
          >
            AeroNexus
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
          >
            <a
              href="#capabilities"
              className="hover:text-[#0B1320] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <button
              type="button"
              onClick={() => onOpenConsole('overview')}
              className="hover:text-[#0B1320] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Live Recovery
            </button>
            <a
              href="#case-studies"
              className="hover:text-[#0B1320] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Case Studies
            </a>
            <a
              href="#request-demo"
              className="hover:text-[#0B1320] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Request Demo
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenConsole('overview')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Console
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E2E8F0] bg-white text-[#0B1320]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-6 py-4 space-y-3">
            <a
              href="#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0B1320]"
            >
              Capabilities
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenConsole('overview');
              }}
              className="block w-full text-left py-2 text-sm font-medium text-[#0B1320]"
            >
              Live Recovery
            </button>
            <a
              href="#case-studies"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0B1320]"
            >
              Case Studies
            </a>
            <a
              href="#request-demo"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0B1320]"
            >
              Request Demo
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenConsole('overview');
              }}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg"
            >
              Launch Console
            </button>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-12 pb-12 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-1">
              <div>
                <p className="text-xs font-medium text-[#475569] mb-5">
                  Passenger Management &amp; Recovery · Global Hub Operations
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.6rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#0B1320] text-balance">
                  Recover disrupted passengers before gate queues form
                </h1>
                <p className="mt-6 text-base leading-[1.65] text-[#475569] max-w-[46ch]">
                  AeroNexus links flight disruption feeds, seat inventory, special assistance rosters, and voucher
                  issuance into one desk so station teams rebook entire cabins in minutes instead of hours.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenConsole('overview')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Recovery Console
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#capabilities"
                    className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-medium text-[#0B1320] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                  >
                    View capabilities
                  </a>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#475569]">
                <span className="font-mono tabular-nums font-medium text-[#0B1320]">
                  {disruptedFlightCount} disrupted flights
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-medium text-[#0B1320]">
                  {pendingPassengerCount} passengers in queue
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenConsole('passengers')}
                  className="text-[#1D4ED8] font-medium hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Inspect active queue
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 flex">
              <div className="relative w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0B1320] flex flex-col">
                <MediaFrame
                  src={ASSET_IMAGES.heroTerminal}
                  alt="Modern glass international airport terminal concourse at blue-hour twilight with parked aircraft"
                  aspectClassName="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px]"
                  className="flex-1"
                  fallbackTitle="AeroNexus Hub Terminal Operations"
                />
                <div className="bg-gradient-to-t from-[#0B1320]/85 via-[#0B1320]/45 to-transparent absolute inset-x-0 bottom-0 px-6 py-5 flex flex-wrap items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs text-white/80">Active recovery desks · 8 international hubs</p>
                    <p className="text-sm font-medium mt-1">
                      Unified departure monitoring across JFK, LHR, FRA, DXB, SIN, and NRT
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenConsole('flights')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Flight Board
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column KPI Strip */}
        <section aria-label="Platform operational metrics" className="border-y border-[#E2E8F0] bg-white">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0B1320] tracking-tight">
                11 min
              </p>
              <p className="mt-1.5 text-sm text-[#475569]">Median resolution time per disrupted itinerary</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0B1320] tracking-tight">
                94.2%
              </p>
              <p className="mt-1.5 text-sm text-[#475569]">Passenger acceptance on first rebooking offer</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0B1320] tracking-tight">
                $1.8M
              </p>
              <p className="mt-1.5 text-sm text-[#475569]">Estimated cost avoided per major weather event</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0B1320] tracking-tight">
                42 hubs
              </p>
              <p className="mt-1.5 text-sm text-[#475569]">Connected stations with live seat-protection rules</p>
            </div>
          </div>
        </section>

        {/* Capabilities — Asymmetric Bento Layout */}
        <section id="capabilities" className="max-w-[1280px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#1D4ED8] mb-3">Platform Capabilities</p>
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0B1320] text-balance">
              One operational workflow from schedule disruption to passenger boarding
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Marquee Wide Card */}
            <article className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col">
              <MediaFrame
                src={ASSET_IMAGES.opsCenter}
                alt="Airline operations control center coordinators monitoring global routes"
                aspectClassName="aspect-[16/9]"
                fallbackTitle="Disruption Control Center"
              />
              <div className="p-6 lg:p-8 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#0B1320]">
                    01. Automated Disruption Detection &amp; Priority Queuing
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.65] text-[#475569] max-w-[60ch]">
                    When an aircraft swap, weather ground stop, or crew timeout hits a departure, AeroNexus ranks
                    affected passengers by connecting flight risk, medical or mobility assistance needs, cabin class,
                    and loyalty tier so urgent travelers are handled first.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569]">
                  <span>Queue rules · Connection buffer tracking · Audit history</span>
                  <button
                    type="button"
                    onClick={() => onOpenConsole('passengers')}
                    className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Try priority queue
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>

            {/* Tall Companion Visual Card */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col">
              <MediaFrame
                src={ASSET_IMAGES.loungeCare}
                alt="Airline specialist assisting travelers with digital boarding passes at a modern lounge desk"
                aspectClassName="aspect-[4/3]"
                fallbackTitle="Passenger Lounge & Voucher Desk"
              />
              <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0B1320]">
                    02. Instant Voucher &amp; Lounge Care
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.65] text-[#475569]">
                    Issue meal allowances, partner hotel stays, and airport transfers in seconds with digital codes,
                    vendor limits, and redemption tracking—without paper chits or desk bottlenecks.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
                  <span>Meal · Hotel · Transfer</span>
                  <button
                    type="button"
                    onClick={() => onOpenConsole('vouchers')}
                    className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Open Voucher Desk
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* Secondary Hairline Capability Rows (no heavy nested boxes) */}
          <div className="mt-10 border-t border-[#E2E8F0] divide-y divide-[#E2E8F0]">
            <div className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start">
              <h3 className="md:col-span-4 font-display text-lg font-semibold text-[#0B1320]">
                03. Seat-Aware Cabin Rebooking
              </h3>
              <p className="md:col-span-6 text-[15px] leading-[1.65] text-[#475569]">
                Match passengers to alternative flights that preserve original cabin class and realistic minimum
                connection times. Seat counts decrement live across every station desk to prevent double assignments.
              </p>
              <div className="md:col-span-2 md:text-right">
                <button
                  type="button"
                  onClick={() => onOpenConsole('flights')}
                  className="text-sm font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Inspect flights
                </button>
              </div>
            </div>

            <div className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start">
              <h3 className="md:col-span-4 font-display text-lg font-semibold text-[#0B1320]">
                04. Proactive Traveler Notices &amp; Log
              </h3>
              <p className="md:col-span-6 text-[15px] leading-[1.65] text-[#475569]">
                Deliver gate changes, revised boarding times, and voucher codes through SMS, email, or mobile app
                notices. Every action appends to a timestamped recovery log ready for regulatory duty-of-care review.
              </p>
              <div className="md:col-span-2 md:text-right">
                <button
                  type="button"
                  onClick={() => onOpenConsole('log')}
                  className="text-sm font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  View recovery log
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Proof of Impact / Case Studies */}
        <section id="case-studies" className="bg-white border-y border-[#E2E8F0]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
            <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[#1D4ED8] mb-3">Field Results</p>
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0B1320] text-balance">
                  Measured recovery gains during peak irregular operations
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenConsole('overview')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0B1320] border border-[#CBD5E1] hover:bg-[#F6F8FB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore live simulation
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0B1320]">
                <MediaFrame
                  src={ASSET_IMAGES.aircraftGate}
                  alt="Twin-engine commercial passenger jet docked at a glass gate bridge at dusk"
                  aspectClassName="aspect-[4/3] lg:aspect-auto lg:h-full min-h-[280px]"
                  fallbackTitle="FRA–SIN Irregular Ops Turnaround"
                />
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                <article className="py-7">
                  <div className="flex items-center gap-2 text-xs text-[#475569] mb-2">
                    <span>North Atlantic Hub · JFK &amp; LHR</span>
                    <span aria-hidden="true">·</span>
                    <span>Winter Storm Recovery</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0B1320]">
                    Cleared 1,420 missed connections in 48 minutes
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.6] text-[#475569]">
                    Automated seat protection moved connecting long-haul passengers onto partner departures before
                    inbound aircraft reached the terminal apron.
                  </p>
                  <p className="mt-3 font-mono text-sm tabular-nums font-medium text-[#0B1320]">
                    -64% service desk queue time · +29% same-day arrivals
                  </p>
                </article>

                <article className="py-7">
                  <div className="flex items-center gap-2 text-xs text-[#475569] mb-2">
                    <span>Continental Hub · FRA &amp; SIN</span>
                    <span aria-hidden="true">·</span>
                    <span>Hydraulic AOG Cancellation</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0B1320]">
                    Zero overnight hotel overflow during sudden cancellation
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.6] text-[#475569]">
                    Digital meal and partner hotel vouchers were dispatched directly to 268 affected PNRs within 14
                    minutes of cancellation sign-off.
                  </p>
                  <p className="mt-3 font-mono text-sm tabular-nums font-medium text-[#0B1320]">
                    $412k compensation exposure saved · 96% digital redemption
                  </p>
                </article>

                <div className="py-6">
                  <p className="text-[15px] italic text-[#0B1320] leading-[1.6]">
                    “Our agents stopped toggling between four terminal screens during diversions. Every priority
                    traveler and wheelchair transfer stays visible until confirmed.”
                  </p>
                  <p className="mt-2 text-xs text-[#475569]">
                    Martin Keller · Director of Station Recovery, Meridian Atlantic Airways
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Request / Lead Capture */}
        <section id="request-demo" className="max-w-[1280px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#1D4ED8] mb-3">Deployment Briefing</p>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0B1320] text-balance">
                Schedule an operational walkthrough for your hub team
              </h2>
              <p className="mt-4 text-[15px] leading-[1.65] text-[#475569]">
                Share your hub scale and recovery priorities. An aviation operations specialist will walk through
                live disruption scenarios, PSS integration options, and duty-of-care voucher rules.
              </p>
              <div className="mt-8 pt-6 border-t border-[#E2E8F0] space-y-2 text-sm text-[#475569]">
                <p>Typical rollout · 6 to 8 weeks per primary hub</p>
                <p>Standards · IATA NDC, EDIFACT PNR, EU261 &amp; DOT tracking</p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 lg:p-8">
                {submitted ? (
                  <div className="py-8 text-center">
                    <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto mb-4" strokeWidth={1.75} />
                    <h3 className="font-display text-xl font-semibold text-[#0B1320]">
                      Walkthrough request received
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] max-w-md mx-auto">
                      Thank you, {form.fullName}. We sent confirmation details to{' '}
                      <span className="font-medium text-[#0B1320]">{form.email}</span> for{' '}
                      {form.organization}.
                    </p>
                    <div className="mt-6 flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => onOpenConsole('overview')}
                        className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                      >
                        Open Recovery Console
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          setForm({
                            fullName: '',
                            email: '',
                            organization: '',
                            departures: '150–400 daily departures',
                          });
                        }}
                        className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0B1320] cursor-pointer"
                      >
                        Submit another
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleDemoSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="demo-name"
                          className="block text-sm font-medium text-[#0B1320] mb-1.5"
                        >
                          Full name
                        </label>
                        <input
                          id="demo-name"
                          type="text"
                          value={form.fullName}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, fullName: e.target.value }));
                            if (formErrors.fullName) setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                          }}
                          placeholder="e.g. Elena Novak"
                          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-[#0B1320] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] ${
                            formErrors.fullName ? 'border-[#B91C1C]' : 'border-[#CBD5E1]'
                          }`}
                        />
                        {formErrors.fullName && (
                          <p className="mt-1.5 text-xs text-[#B91C1C]">{formErrors.fullName}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="demo-email"
                          className="block text-sm font-medium text-[#0B1320] mb-1.5"
                        >
                          Work email
                        </label>
                        <input
                          id="demo-email"
                          type="email"
                          value={form.email}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, email: e.target.value }));
                            if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: undefined }));
                          }}
                          placeholder="name@airline.com"
                          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-[#0B1320] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] ${
                            formErrors.email ? 'border-[#B91C1C]' : 'border-[#CBD5E1]'
                          }`}
                        />
                        {formErrors.email && (
                          <p className="mt-1.5 text-xs text-[#B91C1C]">{formErrors.email}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="demo-org"
                          className="block text-sm font-medium text-[#0B1320] mb-1.5"
                        >
                          Airline or airport hub
                        </label>
                        <input
                          id="demo-org"
                          type="text"
                          value={form.organization}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, organization: e.target.value }));
                            if (formErrors.organization)
                              setFormErrors((prev) => ({ ...prev, organization: undefined }));
                          }}
                          placeholder="e.g. Nordic Air · CPH"
                          className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-[#0B1320] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] ${
                            formErrors.organization ? 'border-[#B91C1C]' : 'border-[#CBD5E1]'
                          }`}
                        />
                        {formErrors.organization && (
                          <p className="mt-1.5 text-xs text-[#B91C1C]">{formErrors.organization}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="demo-departures"
                          className="block text-sm font-medium text-[#0B1320] mb-1.5"
                        >
                          Operational volume
                        </label>
                        <select
                          id="demo-departures"
                          value={form.departures}
                          onChange={(e) => setForm((prev) => ({ ...prev, departures: e.target.value }))}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0B1320] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                        >
                          <option>Under 150 daily departures</option>
                          <option>150–400 daily departures</option>
                          <option>400–1,000 daily departures</option>
                          <option>Over 1,000 daily departures</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                      <p className="text-xs text-[#64748B]">
                        Response within one business day from our aviation operations team.
                      </p>
                      <button
                        type="submit"
                        className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Request Briefing
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold tracking-tight text-[#0B1320]">AeroNexus</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Smart Passenger Management &amp; Recovery System · Zurich &amp; Singapore Operations Desks
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#475569]">
            <a href="#capabilities" className="hover:text-[#0B1320]">
              Capabilities
            </a>
            <a href="#case-studies" className="hover:text-[#0B1320]">
              Case Studies
            </a>
            <button
              type="button"
              onClick={() => onOpenConsole('overview')}
              className="hover:text-[#0B1320] cursor-pointer"
            >
              Recovery Console
            </button>
            <a href="#request-demo" className="hover:text-[#0B1320]">
              Contact
            </a>
            <span className="text-[#94A3B8]">© 2026 AeroNexus</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
