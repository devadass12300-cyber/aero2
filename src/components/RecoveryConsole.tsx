import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
  History,
  LayoutDashboard,
  Menu,
  Plane,
  RotateCcw,
  Search,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import {
  ConsoleSection,
  FlightStatus,
  OperationalState,
  PassengerStatus,
  VoucherType,
} from '../types';
import { NetworkMap } from './NetworkMap';
import { PassengerDrawer } from './PassengerDrawer';
import { SimulateModal } from './SimulateModal';
import { VoucherModal } from './VoucherModal';

interface RecoveryConsoleProps {
  state: OperationalState;
  activeSection: ConsoleSection;
  onChangeSection: (section: ConsoleSection) => void;
  onBackToSite: () => void;
  onRebookPassenger: (passengerId: string, newFlightId: string) => void;
  onRevertRebooking: (passengerId: string) => void;
  onBatchAutoRebook: (passengerIds: string[]) => void;
  onBatchIssueMeals: (passengerIds: string[]) => void;
  onIssueVoucher: (passengerId: string, type: VoucherType, amount: number, vendor: string) => void;
  onToggleVoucherStatus: (voucherId: string, nextStatus: 'Active' | 'Redeemed' | 'Voided') => void;
  onSendNotice: (passengerId: string, channel: 'SMS' | 'Email' | 'App') => void;
  onSimulateDisruption: (
    flightId: string,
    status: FlightStatus.Delayed | FlightStatus.Cancelled,
    delayMinutes: number,
    reason: string
  ) => void;
  onClearFlightDisruption: (flightId: string) => void;
  onResetState: () => void;
}

const SECTION_META: Record<ConsoleSection, { label: string; description: string }> = {
  overview: {
    label: 'Disruption Overview',
    description: 'Live hub status, disrupted departures, and recovery throughput.',
  },
  passengers: {
    label: 'Passenger Queue',
    description: 'Priority-ranked traveler itineraries ready for rebooking and care.',
  },
  flights: {
    label: 'Flight Board',
    description: 'Monitor schedules, gates, cabin seat inventory, and disruption causes.',
  },
  vouchers: {
    label: 'Voucher Desk',
    description: 'Track meal, hotel, and transport allowances issued during disruptions.',
  },
  log: {
    label: 'Recovery Log',
    description: 'Timestamped history of every rebooking, voucher, notice, and event.',
  },
};

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (value: string | number) => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function RecoveryConsole({
  state,
  activeSection,
  onChangeSection,
  onBackToSite,
  onRebookPassenger,
  onRevertRebooking,
  onBatchAutoRebook,
  onBatchIssueMeals,
  onIssueVoucher,
  onToggleVoucherStatus,
  onSendNotice,
  onSimulateDisruption,
  onClearFlightDisruption,
  onResetState,
}: RecoveryConsoleProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedHub, setSelectedHub] = useState<string | null>(null);
  const [flightFilter, setFlightFilter] = useState<string>('all');
  const [paxFilter, setPaxFilter] = useState<'all' | PassengerStatus>('all');
  const [flightStatusFilter, setFlightStatusFilter] = useState<'all' | 'disrupted' | 'operating'>('all');
  const [voucherFilter, setVoucherFilter] = useState<'all' | VoucherType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaxIds, setSelectedPaxIds] = useState<string[]>([]);
  const [drawerPaxId, setDrawerPaxId] = useState<string | null>(null);
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const flightsById = useMemo(
    () => new Map(state.flights.map((f) => [f.id, f])),
    [state.flights]
  );

  const kpis = useMemo(() => {
    const affected = state.passengers.length;
    const recovered = state.passengers.filter(
      (p) => p.status === PassengerStatus.Rebooked || p.status === PassengerStatus.Resolved
    ).length;
    const pending = state.passengers.filter(
      (p) => p.status === PassengerStatus.NeedsAction || p.status === PassengerStatus.AwaitingVoucher
    ).length;
    const activeVouchers = state.vouchers.filter((v) => v.status !== 'Voided');
    const voucherSpend = activeVouchers.reduce((sum, v) => sum + v.amount, 0);
    return {
      affected,
      recovered,
      pending,
      voucherCount: activeVouchers.length,
      voucherSpend,
    };
  }, [state.passengers, state.vouchers]);

  const disruptedFlights = useMemo(
    () =>
      state.flights.filter(
        (f) =>
          (f.status === FlightStatus.Delayed || f.status === FlightStatus.Cancelled) &&
          (!selectedHub || f.origin === selectedHub || f.destination === selectedHub)
      ),
    [state.flights, selectedHub]
  );

  const filteredPassengers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...state.passengers]
      .filter((p) => {
        const flight = flightsById.get(p.originalFlightId);
        if (selectedHub && flight && flight.origin !== selectedHub && flight.destination !== selectedHub) {
          return false;
        }
        if (flightFilter !== 'all' && p.originalFlightId !== flightFilter) {
          return false;
        }
        if (paxFilter !== 'all' && p.status !== paxFilter) {
          return false;
        }
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.pnr.toLowerCase().includes(q) ||
          (flight?.flightNumber.toLowerCase().includes(q) ?? false) ||
          (flight?.destination.toLowerCase().includes(q) ?? false) ||
          (p.specialNeed?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.priorityRank - b.priorityRank);
  }, [state.passengers, flightsById, selectedHub, flightFilter, paxFilter, searchQuery]);

  const filteredFlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.flights.filter((f) => {
      if (selectedHub && f.origin !== selectedHub && f.destination !== selectedHub) {
        return false;
      }
      if (flightStatusFilter === 'disrupted') {
        if (f.status !== FlightStatus.Delayed && f.status !== FlightStatus.Cancelled) return false;
      } else if (flightStatusFilter === 'operating') {
        if (f.status !== FlightStatus.OnTime && f.status !== FlightStatus.Boarding) return false;
      }
      if (!q) return true;
      return (
        f.flightNumber.toLowerCase().includes(q) ||
        f.origin.toLowerCase().includes(q) ||
        f.destination.toLowerCase().includes(q) ||
        (f.reason?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.flights, selectedHub, flightStatusFilter, searchQuery]);

  const filteredVouchers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.vouchers.filter((v) => {
      if (voucherFilter !== 'all' && v.type !== voucherFilter) return false;
      if (!q) return true;
      return (
        v.code.toLowerCase().includes(q) ||
        v.passengerName.toLowerCase().includes(q) ||
        v.pnr.toLowerCase().includes(q) ||
        v.vendor.toLowerCase().includes(q)
      );
    });
  }, [state.vouchers, voucherFilter, searchQuery]);

  const voucherSummary = useMemo(() => {
    const totals = {
      [VoucherType.Meal]: 0,
      [VoucherType.Hotel]: 0,
      [VoucherType.Transport]: 0,
    };
    state.vouchers.forEach((v) => {
      if (v.status !== 'Voided') totals[v.type] += v.amount;
    });
    return totals;
  }, [state.vouchers]);

  const drawerPassenger = drawerPaxId
    ? state.passengers.find((p) => p.id === drawerPaxId) ?? null
    : null;

  const allVisibleSelected =
    filteredPassengers.length > 0 &&
    filteredPassengers.every((p) => selectedPaxIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedPaxIds([]);
    } else {
      setSelectedPaxIds(filteredPassengers.map((p) => p.id));
    }
  };

  const toggleSelectPax = (id: string) => {
    setSelectedPaxIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    if (activeSection === 'log') {
      downloadCsv(
        'aeronexus-recovery-log.csv',
        ['Timestamp', 'Actor', 'Action', 'Category', 'Detail'],
        state.auditLog.map((e) => [e.timestamp, e.actor, e.action, e.category, e.detail])
      );
      return;
    }
    if (activeSection === 'vouchers') {
      downloadCsv(
        'aeronexus-vouchers.csv',
        ['Code', 'Passenger', 'PNR', 'Type', 'Amount USD', 'Vendor', 'Issued At', 'Status'],
        state.vouchers.map((v) => [
          v.code,
          v.passengerName,
          v.pnr,
          v.type,
          v.amount,
          v.vendor,
          v.issuedAt,
          v.status,
        ])
      );
      return;
    }
    downloadCsv(
      'aeronexus-passenger-queue.csv',
      ['PNR', 'Passenger', 'Tier', 'Cabin', 'Original Flight', 'Rebooked Flight', 'Status', 'Special Need'],
      state.passengers.map((p) => [
        p.pnr,
        p.fullName,
        p.tier,
        p.cabin,
        flightsById.get(p.originalFlightId)?.flightNumber ?? '',
        p.rebookedFlightId ? flightsById.get(p.rebookedFlightId)?.flightNumber ?? '' : '',
        p.status,
        p.specialNeed ?? '',
      ])
    );
  };

  const handleSectionSwitch = (section: ConsoleSection) => {
    onChangeSection(section);
    setSearchQuery('');
    setSidebarOpen(false);
  };

  const navItems: Array<{ id: ConsoleSection; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'overview', label: 'Disruption Overview', icon: LayoutDashboard },
    { id: 'passengers', label: 'Passenger Queue', icon: Users, count: kpis.pending },
    { id: 'flights', label: 'Flight Board', icon: Plane, count: disruptedFlights.length },
    { id: 'vouchers', label: 'Voucher Desk', icon: Ticket, count: kpis.voucherCount },
    { id: 'log', label: 'Recovery Log', icon: History },
  ];

  const renderFlightStatusText = (status: FlightStatus) => {
    if (status === FlightStatus.Cancelled) return <span className="font-semibold text-[#B91C1C]">Cancelled</span>;
    if (status === FlightStatus.Delayed) return <span className="font-semibold text-[#B45309]">Delayed</span>;
    if (status === FlightStatus.Boarding) return <span className="font-semibold text-[#1D4ED8]">Boarding</span>;
    return <span className="font-semibold text-[#15803D]">On Time</span>;
  };

  const renderPassengerStatusText = (status: PassengerStatus) => {
    if (status === PassengerStatus.NeedsAction) return <span className="font-semibold text-[#B91C1C]">Needs Action</span>;
    if (status === PassengerStatus.AwaitingVoucher) return <span className="font-semibold text-[#B45309]">Awaiting Voucher</span>;
    return <span className="font-semibold text-[#15803D]">{status}</span>;
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1320] text-[#E2E8F0]">
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToSite}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          AeroNexus
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden text-white/70 hover:text-white p-1"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Console navigation" className="flex-1 px-3 py-5 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSectionSwitch(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-white/12 text-white'
                  : 'text-[#CBD5E1] hover:bg-white/6 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0 truncate">
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-white/10 space-y-1">
        <button
          type="button"
          onClick={() => setShowResetConfirm(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-white hover:bg-white/6 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Sample Data
        </button>
        <button
          type="button"
          onClick={onBackToSite}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:text-white hover:bg-white/6 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Website
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#0B1320]/45"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="w-[260px] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Contextual Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F0] px-5 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open console menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2E8F0] text-[#0B1320]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-[#64748B] truncate whitespace-nowrap">
              <button
                type="button"
                onClick={onBackToSite}
                className="hover:text-[#0B1320] cursor-pointer"
              >
                AeroNexus
              </button>
              <span className="mx-2 text-[#CBD5E1]">/</span>
              <span>Operations</span>
              <span className="mx-2 text-[#CBD5E1]">/</span>
              <span className="font-medium text-[#0B1320]">
                {SECTION_META[activeSection].label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B1320] border border-[#CBD5E1] hover:bg-[#F6F8FB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShowSimulateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Trigger Event
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 px-5 lg:px-8 py-7 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Page Heading */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B1320]">
                {SECTION_META[activeSection].label}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                {SECTION_META[activeSection].description}
              </p>
            </div>
            {selectedHub && (
              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <span>
                  Filtered to hub <strong className="font-mono text-[#0B1320]">{selectedHub}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedHub(null)}
                  className="text-[#1D4ED8] font-medium hover:underline cursor-pointer"
                >
                  Show all hubs
                </button>
              </div>
            )}
          </div>

          {/* OVERVIEW SECTION */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* 4-KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] overflow-hidden">
                <div className="p-5">
                  <p className="text-xs font-medium text-[#64748B]">Affected Passengers</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0B1320]">
                    {kpis.affected}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">Across active flight disruptions</p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-[#64748B]">Pending Recovery</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C]">
                    {kpis.pending}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">Needs rebooking or care voucher</p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-[#64748B]">Recovered &amp; Confirmed</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
                    {kpis.recovered}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {kpis.affected > 0 ? Math.round((kpis.recovered / kpis.affected) * 100) : 0}% of queue resolved
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-[#64748B]">Active Care Vouchers</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0B1320]">
                    ${kpis.voucherSpend.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
                    {kpis.voucherCount} vouchers issued
                  </p>
                </div>
              </div>

              {/* Interactive Route Map */}
              <NetworkMap
                flights={state.flights}
                selectedHub={selectedHub}
                onSelectHub={setSelectedHub}
              />

              {/* Split: Active Disruptions + Recent Log */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
                    <h2 className="font-display text-base font-semibold text-[#0B1320]">
                      Active Disrupted Flights
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSectionSwitch('flights')}
                      className="text-xs font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      View all flights
                    </button>
                  </div>
                  {disruptedFlights.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#64748B]">
                      All flights in this view are operating on schedule.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {disruptedFlights.map((flight) => {
                        const paxCount = state.passengers.filter(
                          (p) => p.originalFlightId === flight.id
                        ).length;
                        return (
                          <div
                            key={flight.id}
                            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F6F8FB] transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-sm">
                                <span className="font-mono font-semibold text-[#0B1320]">
                                  {flight.flightNumber}
                                </span>
                                <span className="text-[#475569] tabular-nums">
                                  {flight.origin} → {flight.destination}
                                </span>
                                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                                <span className="text-xs">{renderFlightStatusText(flight.status)}</span>
                              </div>
                              <p className="text-xs text-[#64748B] mt-0.5 truncate max-w-md">
                                {flight.reason ?? 'Operational delay'}
                              </p>
                            </div>
                            <div className="flex items-center gap-4 text-xs">
                              <span className="font-mono tabular-nums text-[#475569]">
                                {paxCount} pax queued
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setFlightFilter(flight.id);
                                  handleSectionSwitch('passengers');
                                }}
                                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                              >
                                Recover
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
                    <h2 className="font-display text-base font-semibold text-[#0B1320]">
                      Recent Recovery Actions
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSectionSwitch('log')}
                      className="text-xs font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      Full log
                    </button>
                  </div>
                  <div className="divide-y divide-[#E2E8F0]">
                    {state.auditLog.slice(0, 5).map((entry) => (
                      <div key={entry.id} className="px-5 py-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                          <span>{entry.category} · {entry.actor}</span>
                          <span className="font-mono tabular-nums">{entry.timestamp}</span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#0B1320]">{entry.action}</p>
                        <p className="mt-0.5 text-xs text-[#475569]">{entry.detail}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* PASSENGER QUEUE SECTION */}
          {activeSection === 'passengers' && (
            <div className="space-y-4">
              {/* Filter & Search Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg">
                  {(
                    [
                      ['all', 'All'],
                      [PassengerStatus.NeedsAction, 'Needs Action'],
                      [PassengerStatus.AwaitingVoucher, 'Awaiting Voucher'],
                      [PassengerStatus.Rebooked, 'Rebooked'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPaxFilter(value)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        paxFilter === value
                          ? 'bg-white text-[#0B1320] shadow-xs'
                          : 'text-[#475569] hover:text-[#0B1320]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Filter by original flight"
                    value={flightFilter}
                    onChange={(e) => setFlightFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0B1320]"
                  >
                    <option value="all">All flights</option>
                    {state.flights.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.flightNumber} ({f.origin} → {f.destination})
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, PNR, flight..."
                      className="pl-9 pr-3 py-2 text-xs w-56 bg-white border border-[#CBD5E1] rounded-lg text-[#0B1320] placeholder:text-[#94A3B8]"
                    />
                  </div>
                </div>
              </div>

              {/* Batch Action Bar */}
              {selectedPaxIds.length > 0 && (
                <div className="px-4 py-3 bg-[#0B1320] text-white rounded-lg flex flex-wrap items-center justify-between gap-3 animate-fade-up">
                  <span className="text-xs font-medium font-mono tabular-nums">
                    {selectedPaxIds.length} passenger{selectedPaxIds.length === 1 ? '' : 's'} selected
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onBatchAutoRebook(selectedPaxIds);
                        setSelectedPaxIds([]);
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Auto-Rebook Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBatchIssueMeals(selectedPaxIds);
                        setSelectedPaxIds([]);
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-white/15 hover:bg-white/25 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Issue Meal Vouchers
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPaxIds([])}
                      className="px-2 py-1.5 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {/* Data Table */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-medium text-[#475569]">
                        <th className="py-2.5 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAll}
                            aria-label="Select all visible passengers"
                            className="rounded border-[#CBD5E1]"
                          />
                        </th>
                        <th className="py-2.5 px-3">Passenger</th>
                        <th className="py-2.5 px-3">PNR</th>
                        <th className="py-2.5 px-3">Cabin · Tier</th>
                        <th className="py-2.5 px-3">Flight</th>
                        <th className="py-2.5 px-3">Connection / Note</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 pr-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                      {filteredPassengers.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 px-4 text-center">
                            <p className="text-sm font-medium text-[#0B1320]">
                              No matching passengers found
                            </p>
                            <p className="mt-1 text-xs text-[#64748B]">
                              Adjust your flight filter, status tab, or search term.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setPaxFilter('all');
                                setFlightFilter('all');
                                setSelectedHub(null);
                                setSearchQuery('');
                              }}
                              className="mt-4 px-3.5 py-2 text-xs font-medium text-[#1D4ED8] border border-[#CBD5E1] rounded-lg hover:bg-[#F6F8FB] cursor-pointer"
                            >
                              Reset Filters
                            </button>
                          </td>
                        </tr>
                      ) : (
                        filteredPassengers.map((pax) => {
                          const orig = flightsById.get(pax.originalFlightId);
                          const rebooked = pax.rebookedFlightId
                            ? flightsById.get(pax.rebookedFlightId)
                            : undefined;
                          return (
                            <tr
                              key={pax.id}
                              className="hover:bg-[#F6F8FB] transition-colors cursor-pointer"
                              onClick={() => setDrawerPaxId(pax.id)}
                            >
                              <td
                                className="py-2.5 pl-4 pr-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedPaxIds.includes(pax.id)}
                                  onChange={() => toggleSelectPax(pax.id)}
                                  aria-label={`Select ${pax.fullName}`}
                                  className="rounded border-[#CBD5E1]"
                                />
                              </td>
                              <td className="py-2.5 px-3 font-medium text-[#0B1320] whitespace-nowrap">
                                {pax.fullName}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                                {pax.pnr}
                              </td>
                              <td className="py-2.5 px-3 text-xs text-[#475569] whitespace-nowrap">
                                {pax.cabin} · {pax.tier}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-xs tabular-nums whitespace-nowrap">
                                <span className="text-[#0B1320] font-medium">
                                  {rebooked ? rebooked.flightNumber : orig?.flightNumber}
                                </span>
                                <span className="text-[#64748B] ml-1.5">
                                  {orig ? `${orig.origin}→${orig.destination}` : ''}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-xs text-[#475569] max-w-[240px] truncate">
                                {pax.specialNeed ?? pax.connectionRisk ?? pax.connectingFlight ?? 'Standard itinerary'}
                              </td>
                              <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                                {renderPassengerStatusText(pax.status)}
                              </td>
                              <td
                                className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => setDrawerPaxId(pax.id)}
                                  className="text-xs font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* FLIGHT BOARD SECTION */}
          {activeSection === 'flights' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg">
                  {(
                    [
                      ['all', 'All Flights'],
                      ['disrupted', 'Disrupted'],
                      ['operating', 'Operating'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFlightStatusFilter(val)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        flightStatusFilter === val
                          ? 'bg-white text-[#0B1320] shadow-xs'
                          : 'text-[#475569] hover:text-[#0B1320]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter flight or hub..."
                    className="pl-9 pr-3 py-2 text-xs w-56 bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-medium text-[#475569]">
                        <th className="py-2.5 px-4">Flight</th>
                        <th className="py-2.5 px-3">Route</th>
                        <th className="py-2.5 px-3">Sched / Est</th>
                        <th className="py-2.5 px-3">Gate</th>
                        <th className="py-2.5 px-3">Aircraft</th>
                        <th className="py-2.5 px-3 text-right">Open Seats</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                      {filteredFlights.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-sm text-[#64748B]">
                            No flights match your current filters.
                          </td>
                        </tr>
                      ) : (
                        filteredFlights.map((f) => {
                          const totalOpen =
                            f.availableSeats.First +
                            f.availableSeats.Business +
                            f.availableSeats.Premium +
                            f.availableSeats.Economy;
                          const isDisrupted =
                            f.status === FlightStatus.Delayed ||
                            f.status === FlightStatus.Cancelled;
                          return (
                            <tr key={f.id} className="hover:bg-[#F6F8FB] transition-colors">
                              <td className="py-3 px-4 font-mono font-semibold text-[#0B1320] whitespace-nowrap">
                                {f.flightNumber}
                              </td>
                              <td className="py-3 px-3 font-mono text-xs text-[#475569] whitespace-nowrap">
                                {f.origin} → {f.destination}
                              </td>
                              <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#0B1320] whitespace-nowrap">
                                {f.scheduledDep} / {f.estimatedDep}
                              </td>
                              <td className="py-3 px-3 font-mono text-xs text-[#475569] whitespace-nowrap">
                                {f.gate}
                              </td>
                              <td className="py-3 px-3 text-xs text-[#475569] whitespace-nowrap">
                                {f.aircraft}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#0B1320] whitespace-nowrap">
                                {totalOpen}
                              </td>
                              <td className="py-3 px-3 text-xs whitespace-nowrap">
                                {renderFlightStatusText(f.status)}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                                {isDisrupted && (
                                  <button
                                    type="button"
                                    onClick={() => onClearFlightDisruption(f.id)}
                                    className="text-xs font-medium text-[#475569] hover:text-[#0B1320] cursor-pointer"
                                  >
                                    Clear Hold
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFlightFilter(f.id);
                                    handleSectionSwitch('passengers');
                                  }}
                                  className="text-xs font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                                >
                                  Passengers
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VOUCHER DESK SECTION */}
          {activeSection === 'vouchers' && (
            <div className="space-y-5">
              {/* Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-[#E2E8F0] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
                <div className="p-5">
                  <p className="text-xs text-[#64748B]">Meal Allowances</p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0B1320]">
                    ${voucherSummary[VoucherType.Meal].toLocaleString()}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#64748B]">Hotel Partner Stays</p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0B1320]">
                    ${voucherSummary[VoucherType.Hotel].toLocaleString()}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#64748B]">Ground Transfers</p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0B1320]">
                    ${voucherSummary[VoucherType.Transport].toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg">
                  {(['all', VoucherType.Meal, VoucherType.Hotel, VoucherType.Transport] as const).map(
                    (item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setVoucherFilter(item)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          voucherFilter === item
                            ? 'bg-white text-[#0B1320] shadow-xs'
                            : 'text-[#475569] hover:text-[#0B1320]'
                        }`}
                      >
                        {item === 'all' ? 'All Types' : item}
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search code or traveler..."
                      className="pl-9 pr-3 py-2 text-xs w-52 bg-white border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVoucherModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    New Voucher
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-medium text-[#475569]">
                        <th className="py-2.5 px-4">Voucher Code</th>
                        <th className="py-2.5 px-3">Passenger · PNR</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Vendor</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                      {filteredVouchers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-sm text-[#64748B]">
                            No vouchers match your current filter.
                          </td>
                        </tr>
                      ) : (
                        filteredVouchers.map((v) => (
                          <tr key={v.id} className="hover:bg-[#F6F8FB] transition-colors">
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B1320] whitespace-nowrap">
                              {v.code}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="font-medium text-[#0B1320]">{v.passengerName}</span>
                              <span className="font-mono text-xs text-[#64748B] ml-1.5">
                                {v.pnr}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-xs text-[#475569] whitespace-nowrap">
                              {v.type}
                            </td>
                            <td className="py-3 px-3 text-xs text-[#475569] max-w-[240px] truncate">
                              {v.vendor}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-xs tabular-nums font-medium text-[#0B1320] whitespace-nowrap">
                              ${v.amount}
                            </td>
                            <td className="py-3 px-3 text-xs whitespace-nowrap">
                              <span
                                className={`font-semibold ${
                                  v.status === 'Redeemed'
                                    ? 'text-[#15803D]'
                                    : v.status === 'Voided'
                                    ? 'text-[#64748B]'
                                    : 'text-[#1D4ED8]'
                                }`}
                              >
                                {v.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                              {v.status === 'Active' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onToggleVoucherStatus(v.id, 'Redeemed')}
                                    className="text-xs font-medium text-[#15803D] hover:underline underline-offset-4 cursor-pointer"
                                  >
                                    Mark Redeemed
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onToggleVoucherStatus(v.id, 'Voided')}
                                    className="text-xs font-medium text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                                  >
                                    Void
                                  </button>
                                </>
                              )}
                              {v.status !== 'Active' && (
                                <button
                                  type="button"
                                  onClick={() => onToggleVoucherStatus(v.id, 'Active')}
                                  className="text-xs font-medium text-[#475569] hover:text-[#0B1320] cursor-pointer"
                                >
                                  Restore
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* RECOVERY LOG SECTION */}
          {activeSection === 'log' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
                <h2 className="font-display text-base font-semibold text-[#0B1320]">
                  Audit Timeline ({state.auditLog.length} entries)
                </h2>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV
                </button>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {state.auditLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
                  >
                    <span className="md:col-span-2 font-mono text-xs tabular-nums text-[#64748B]">
                      {entry.timestamp}
                    </span>
                    <span className="md:col-span-2 text-xs font-medium text-[#475569]">
                      {entry.category} · {entry.actor.split('·')[0].trim()}
                    </span>
                    <div className="md:col-span-8">
                      <p className="text-sm font-medium text-[#0B1320]">{entry.action}</p>
                      <p className="mt-0.5 text-xs text-[#475569]">{entry.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Passenger Recovery Drawer */}
      {drawerPassenger && (
        <PassengerDrawer
          passenger={drawerPassenger}
          flights={state.flights}
          onClose={() => setDrawerPaxId(null)}
          onRebook={onRebookPassenger}
          onRevertRebooking={onRevertRebooking}
          onIssueVoucher={onIssueVoucher}
          onSendNotice={onSendNotice}
        />
      )}

      {/* Simulate Disruption Modal */}
      {showSimulateModal && (
        <SimulateModal
          flights={state.flights}
          onClose={() => setShowSimulateModal(false)}
          onSimulate={onSimulateDisruption}
        />
      )}

      {/* New Voucher Modal */}
      {showVoucherModal && (
        <VoucherModal
          passengers={state.passengers}
          onClose={() => setShowVoucherModal(false)}
          onIssue={onIssueVoucher}
        />
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1320]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-semibold text-[#0B1320]">
              Reset sample data?
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              This restores all flights, passengers, vouchers, and recovery logs to the default
              AeroNexus scenario.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0B1320] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetState();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors cursor-pointer"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
