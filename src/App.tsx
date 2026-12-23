import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { LandingPage } from './components/LandingPage';
import { RecoveryConsole } from './components/RecoveryConsole';
import { INITIAL_STATE, VENDOR_DEFAULTS } from './data/seedData';
import {
  AppMode,
  AuditEntry,
  ConsoleSection,
  FlightStatus,
  OperationalState,
  PassengerStatus,
  Voucher,
  VoucherType,
} from './types';

const STORAGE_KEY = 'aeronexus_ops_state_v1';

function utcStamp() {
  const now = new Date();
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} UTC`;
}

function addMinutesToTime(hhmm: string, minsToAdd: number): string {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return hhmm;
  const baseH = Number(parts[0]);
  const baseM = Number(parts[1]);
  if (!Number.isFinite(baseH) || !Number.isFinite(baseM)) return hhmm;
  const total = baseH * 60 + baseM + minsToAdd;
  const nextH = Math.floor((total % 1440) / 60);
  const nextM = total % 60;
  const suffix = total >= 1440 ? '+1' : '';
  return `${String(nextH).padStart(2, '0')}:${String(nextM).padStart(2, '0')}${suffix}`;
}

function loadInitialState(): OperationalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as OperationalState;
    if (
      Array.isArray(parsed.flights) &&
      Array.isArray(parsed.passengers) &&
      Array.isArray(parsed.vouchers) &&
      Array.isArray(parsed.auditLog)
    ) {
      return parsed;
    }
    return INITIAL_STATE;
  } catch {
    return INITIAL_STATE;
  }
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('landing');
  const [consoleSection, setConsoleSection] = useState<ConsoleSection>('overview');
  const [opsState, setOpsState] = useState<OperationalState>(loadInitialState);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(opsState));
    } catch {
      // Ignore storage quota errors
    }
  }, [opsState]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const appendLog = (
    current: AuditEntry[],
    actor: string,
    action: string,
    detail: string,
    category: AuditEntry['category']
  ): AuditEntry[] => [
    {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: utcStamp(),
      actor,
      action,
      detail,
      category,
    },
    ...current,
  ];

  const handleOpenConsole = (section: ConsoleSection = 'overview') => {
    setConsoleSection(section);
    setMode('console');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToSite = () => {
    setMode('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleRebookPassenger = (passengerId: string, newFlightId: string) => {
    setOpsState((prev) => {
      const pax = prev.passengers.find((p) => p.id === passengerId);
      const targetFlight = prev.flights.find((f) => f.id === newFlightId);
      if (!pax || !targetFlight) return prev;
      if (targetFlight.availableSeats[pax.cabin] <= 0) return prev;

      const origFlight = prev.flights.find((f) => f.id === pax.originalFlightId);
      const flights = prev.flights.map((f) => {
        if (f.id === newFlightId) {
          return {
            ...f,
            booked: f.booked + 1,
            availableSeats: {
              ...f.availableSeats,
              [pax.cabin]: Math.max(0, f.availableSeats[pax.cabin] - 1),
            },
          };
        }
        return f;
      });

      const passengers = prev.passengers.map((p) =>
        p.id === passengerId
          ? {
              ...p,
              rebookedFlightId: newFlightId,
              status: PassengerStatus.Rebooked,
              lastNotified: `${utcStamp()} · App & Email`,
            }
          : p
      );

      const auditLog = appendLog(
        prev.auditLog,
        `Recovery Desk · ${origFlight?.origin ?? 'Hub'}`,
        `Rebooked passenger ${pax.pnr}`,
        `Moved ${pax.fullName} from ${origFlight?.flightNumber ?? 'original'} to ${targetFlight.flightNumber} · ${pax.cabin} cabin`,
        'Rebooking'
      );

      showToast(`${pax.fullName} confirmed on ${targetFlight.flightNumber}.`);
      return { ...prev, flights, passengers, auditLog };
    });
  };

  const handleRevertRebooking = (passengerId: string) => {
    setOpsState((prev) => {
      const pax = prev.passengers.find((p) => p.id === passengerId);
      if (!pax || !pax.rebookedFlightId) return prev;

      const revertedFlight = prev.flights.find((f) => f.id === pax.rebookedFlightId);
      const flights = prev.flights.map((f) => {
        if (f.id === pax.rebookedFlightId) {
          return {
            ...f,
            booked: Math.max(0, f.booked - 1),
            availableSeats: {
              ...f.availableSeats,
              [pax.cabin]: f.availableSeats[pax.cabin] + 1,
            },
          };
        }
        return f;
      });

      const passengers = prev.passengers.map((p) =>
        p.id === passengerId
          ? {
              ...p,
              rebookedFlightId: undefined,
              status: PassengerStatus.NeedsAction,
            }
          : p
      );

      const auditLog = appendLog(
        prev.auditLog,
        'Recovery Desk',
        `Reverted rebooking ${pax.pnr}`,
        `Released ${pax.cabin} seat on ${revertedFlight?.flightNumber ?? 'flight'} and returned ${pax.fullName} to queue.`,
        'Rebooking'
      );

      showToast(`Returned ${pax.fullName} to recovery queue.`);
      return { ...prev, flights, passengers, auditLog };
    });
  };

  const handleBatchAutoRebook = (passengerIds: string[]) => {
    let rebookedCount = 0;
    setOpsState((prev) => {
      let flights = [...prev.flights];
      let passengers = [...prev.passengers];
      let auditLog = [...prev.auditLog];

      passengerIds.forEach((id) => {
        const paxIndex = passengers.findIndex((p) => p.id === id);
        if (paxIndex === -1) return;
        const pax = passengers[paxIndex];
        if (pax.rebookedFlightId) return;
        const orig = flights.find((f) => f.id === pax.originalFlightId);
        if (!orig) return;

        const matchIndex = flights.findIndex(
          (f) =>
            f.id !== orig.id &&
            f.status !== FlightStatus.Cancelled &&
            f.origin === orig.origin &&
            f.destination === orig.destination &&
            f.availableSeats[pax.cabin] > 0
        );
        if (matchIndex === -1) return;

        const target = flights[matchIndex];
        flights[matchIndex] = {
          ...target,
          booked: target.booked + 1,
          availableSeats: {
            ...target.availableSeats,
            [pax.cabin]: target.availableSeats[pax.cabin] - 1,
          },
        };
        passengers[paxIndex] = {
          ...pax,
          rebookedFlightId: target.id,
          status: PassengerStatus.Rebooked,
          lastNotified: `${utcStamp()} · App & SMS`,
        };
        auditLog = appendLog(
          auditLog,
          `Batch Desk · ${orig.origin}`,
          `Auto-rebooked ${pax.pnr}`,
          `Assigned ${pax.fullName} to ${target.flightNumber} (${pax.cabin})`,
          'Rebooking'
        );
        rebookedCount += 1;
      });

      showToast(
        rebookedCount > 0
          ? `Auto-rebooked ${rebookedCount} passenger${rebookedCount === 1 ? '' : 's'}.`
          : 'No open same-route seats matched the selected passengers.'
      );
      return { ...prev, flights, passengers, auditLog };
    });
  };

  const handleIssueVoucher = (
    passengerId: string,
    type: VoucherType,
    amount: number,
    vendor: string
  ) => {
    setOpsState((prev) => {
      const pax = prev.passengers.find((p) => p.id === passengerId);
      if (!pax) return prev;
      const orig = prev.flights.find((f) => f.id === pax.originalFlightId);
      const hub = orig?.origin ?? 'HUB';
      const prefix = type === VoucherType.Meal ? 'ANM' : type === VoucherType.Hotel ? 'ANH' : 'ANT';
      const code = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}-${hub}`;

      const newVoucher: Voucher = {
        id: `vch-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        code,
        passengerId: pax.id,
        passengerName: pax.fullName,
        pnr: pax.pnr,
        type,
        amount,
        vendor,
        issuedAt: utcStamp(),
        status: 'Active',
      };

      const passengers = prev.passengers.map((p) =>
        p.id === passengerId && p.status === PassengerStatus.AwaitingVoucher
          ? { ...p, status: PassengerStatus.Resolved }
          : p
      );

      const auditLog = appendLog(
        prev.auditLog,
        `Voucher Desk · ${hub}`,
        `Issued ${type.toLowerCase()} voucher ${code}`,
        `${pax.fullName} (${pax.pnr}) · $${amount} at ${vendor}`,
        'Voucher'
      );

      showToast(`Issued ${type} voucher ${code} ($${amount}) for ${pax.fullName}.`);
      return {
        ...prev,
        passengers,
        vouchers: [newVoucher, ...prev.vouchers],
        auditLog,
      };
    });
  };

  const handleBatchIssueMeals = (passengerIds: string[]) => {
    const mealDefaults = VENDOR_DEFAULTS[VoucherType.Meal];
    passengerIds.forEach((id) => {
      handleIssueVoucher(id, VoucherType.Meal, mealDefaults.defaultAmount, mealDefaults.vendor);
    });
    showToast(`Issued meal vouchers for ${passengerIds.length} passenger${passengerIds.length === 1 ? '' : 's'}.`);
  };

  const handleToggleVoucherStatus = (
    voucherId: string,
    nextStatus: 'Active' | 'Redeemed' | 'Voided'
  ) => {
    setOpsState((prev) => {
      const target = prev.vouchers.find((v) => v.id === voucherId);
      if (!target) return prev;
      const vouchers = prev.vouchers.map((v) =>
        v.id === voucherId ? { ...v, status: nextStatus } : v
      );
      const auditLog = appendLog(
        prev.auditLog,
        'Voucher Desk',
        `Updated voucher ${target.code}`,
        `Status changed from ${target.status} to ${nextStatus}`,
        'Voucher'
      );
      showToast(`Voucher ${target.code} marked ${nextStatus}.`);
      return { ...prev, vouchers, auditLog };
    });
  };

  const handleSendNotice = (passengerId: string, channel: 'SMS' | 'Email' | 'App') => {
    setOpsState((prev) => {
      const pax = prev.passengers.find((p) => p.id === passengerId);
      if (!pax) return prev;
      const stamp = `${utcStamp()} · ${channel}`;
      const passengers = prev.passengers.map((p) =>
        p.id === passengerId ? { ...p, lastNotified: stamp } : p
      );
      const auditLog = appendLog(
        prev.auditLog,
        'Communications Desk',
        `Sent ${channel} notice to ${pax.pnr}`,
        `Itinerary and gate status update delivered to ${pax.fullName}`,
        'Notice'
      );
      showToast(`${channel} notice sent to ${pax.fullName}.`);
      return { ...prev, passengers, auditLog };
    });
  };

  const handleSimulateDisruption = (
    flightId: string,
    status: FlightStatus.Delayed | FlightStatus.Cancelled,
    delayMinutes: number,
    reason: string
  ) => {
    setOpsState((prev) => {
      const flight = prev.flights.find((f) => f.id === flightId);
      if (!flight) return prev;

      const flights = prev.flights.map((f) => {
        if (f.id !== flightId) return f;
        return {
          ...f,
          status,
          delayMinutes: status === FlightStatus.Cancelled ? 0 : delayMinutes,
          estimatedDep:
            status === FlightStatus.Cancelled
              ? 'Cancelled'
              : addMinutesToTime(f.scheduledDep, delayMinutes),
          reason,
        };
      });

      const passengers = prev.passengers.map((p) => {
        if (p.originalFlightId === flightId && !p.rebookedFlightId) {
          return { ...p, status: PassengerStatus.NeedsAction };
        }
        return p;
      });

      const auditLog = appendLog(
        prev.auditLog,
        'Operations Control',
        `Logged ${status.toLowerCase()} ${flight.flightNumber}`,
        `${flight.origin} → ${flight.destination} · ${reason}${
          status === FlightStatus.Delayed ? ` (+${delayMinutes} min)` : ''
        }`,
        'Disruption'
      );

      showToast(`${flight.flightNumber} marked ${status}. Recovery queue updated.`);
      return { ...prev, flights, passengers, auditLog };
    });
  };

  const handleClearFlightDisruption = (flightId: string) => {
    setOpsState((prev) => {
      const flight = prev.flights.find((f) => f.id === flightId);
      if (!flight) return prev;
      const flights = prev.flights.map((f) =>
        f.id === flightId
          ? {
              ...f,
              status: FlightStatus.OnTime,
              delayMinutes: 0,
              estimatedDep: f.scheduledDep,
              reason: undefined,
            }
          : f
      );
      const auditLog = appendLog(
        prev.auditLog,
        'Operations Control',
        `Cleared disruption on ${flight.flightNumber}`,
        `${flight.origin} → ${flight.destination} restored to On Time (${flight.scheduledDep}).`,
        'Disruption'
      );
      showToast(`${flight.flightNumber} restored to On Time.`);
      return { ...prev, flights, auditLog };
    });
  };

  const handleResetState = () => {
    setOpsState(INITIAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Sample operational data restored.');
  };

  const disruptedFlightCount = opsState.flights.filter(
    (f) => f.status === FlightStatus.Delayed || f.status === FlightStatus.Cancelled
  ).length;
  const pendingPassengerCount = opsState.passengers.filter(
    (p) => p.status === PassengerStatus.NeedsAction || p.status === PassengerStatus.AwaitingVoucher
  ).length;

  return (
    <>
      {mode === 'landing' ? (
        <LandingPage
          onOpenConsole={handleOpenConsole}
          disruptedFlightCount={disruptedFlightCount}
          pendingPassengerCount={pendingPassengerCount}
        />
      ) : (
        <RecoveryConsole
          state={opsState}
          activeSection={consoleSection}
          onChangeSection={setConsoleSection}
          onBackToSite={handleBackToSite}
          onRebookPassenger={handleRebookPassenger}
          onRevertRebooking={handleRevertRebooking}
          onBatchAutoRebook={handleBatchAutoRebook}
          onBatchIssueMeals={handleBatchIssueMeals}
          onIssueVoucher={handleIssueVoucher}
          onToggleVoucherStatus={handleToggleVoucherStatus}
          onSendNotice={handleSendNotice}
          onSimulateDisruption={handleSimulateDisruption}
          onClearFlightDisruption={handleClearFlightDisruption}
          onResetState={handleResetState}
        />
      )}

      {/* Inline Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0B1320] text-white px-4 py-3 rounded-lg shadow-lg border border-white/10 flex items-center gap-3 animate-fade-up"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span className="text-xs font-medium">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-white/60 hover:text-white ml-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
