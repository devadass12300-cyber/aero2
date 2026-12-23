import { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, RotateCcw, Ticket, X } from 'lucide-react';
import { VENDOR_DEFAULTS } from '../data/seedData';
import { Flight, FlightStatus, Passenger, PassengerStatus, VoucherType } from '../types';

interface PassengerDrawerProps {
  passenger: Passenger;
  flights: Flight[];
  onClose: () => void;
  onRebook: (passengerId: string, newFlightId: string) => void;
  onRevertRebooking: (passengerId: string) => void;
  onIssueVoucher: (passengerId: string, type: VoucherType, amount: number, vendor: string) => void;
  onSendNotice: (passengerId: string, channel: 'SMS' | 'Email' | 'App') => void;
}

export function PassengerDrawer({
  passenger,
  flights,
  onClose,
  onRebook,
  onRevertRebooking,
  onIssueVoucher,
  onSendNotice,
}: PassengerDrawerProps) {
  const originalFlight = flights.find((f) => f.id === passenger.originalFlightId);
  const rebookedFlight = passenger.rebookedFlightId
    ? flights.find((f) => f.id === passenger.rebookedFlightId)
    : undefined;

  const [voucherType, setVoucherType] = useState<VoucherType>(VoucherType.Meal);
  const [voucherAmount, setVoucherAmount] = useState<string>(
    String(VENDOR_DEFAULTS[VoucherType.Meal].defaultAmount)
  );
  const [noticeChannel, setNoticeChannel] = useState<'SMS' | 'Email' | 'App'>('SMS');

  const candidateFlights = flights.filter((f) => {
    if (!originalFlight) return false;
    if (f.id === originalFlight.id) return false;
    if (f.status === FlightStatus.Cancelled) return false;
    // Same destination preferred, or same origin hub for onward connection recovery
    return (
      (f.origin === originalFlight.origin && f.destination === originalFlight.destination) ||
      f.origin === originalFlight.origin
    );
  });

  const handleVoucherTypeChange = (nextType: VoucherType) => {
    setVoucherType(nextType);
    setVoucherAmount(String(VENDOR_DEFAULTS[nextType].defaultAmount));
  };

  const handleIssue = () => {
    const numericAmount = Number(voucherAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;
    onIssueVoucher(
      passenger.id,
      voucherType,
      Math.round(numericAmount),
      VENDOR_DEFAULTS[voucherType].vendor
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1320]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-passenger-name"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] bg-white h-full border-l border-[#E2E8F0] shadow-xl flex flex-col animate-drawer-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[#64748B]">
              PNR {passenger.pnr} · {passenger.tier} · {passenger.cabin}
            </p>
            <h2
              id="drawer-passenger-name"
              className="mt-1 font-display text-xl font-bold text-[#0B1320]"
            >
              {passenger.fullName}
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              {passenger.email} · {passenger.phone}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close passenger details"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0B1320] hover:bg-[#F6F8FB] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
          {/* Status & Itinerary Summary */}
          <section className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#475569]">Current Recovery State</span>
              <span
                className={`font-semibold ${
                  passenger.status === PassengerStatus.Rebooked ||
                  passenger.status === PassengerStatus.Resolved
                    ? 'text-[#15803D]'
                    : passenger.status === PassengerStatus.AwaitingVoucher
                    ? 'text-[#B45309]'
                    : 'text-[#B91C1C]'
                }`}
              >
                {passenger.status}
              </span>
            </div>

            {originalFlight && (
              <div className="p-4 rounded-lg bg-[#F6F8FB] border border-[#E2E8F0] space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#0B1320]">
                    {originalFlight.flightNumber} · {originalFlight.origin} →{' '}
                    {originalFlight.destination}
                  </span>
                  <span className="text-xs font-medium text-[#475569]">
                    {originalFlight.status}
                  </span>
                </div>
                <p className="text-xs text-[#475569] tabular-nums">
                  Sched {originalFlight.scheduledDep} · Est {originalFlight.estimatedDep} · Seat{' '}
                  {passenger.seat} · Bag {passenger.baggageTag}
                </p>
                {originalFlight.reason && (
                  <p className="text-xs text-[#B91C1C]">{originalFlight.reason}</p>
                )}
              </div>
            )}

            {(passenger.connectingFlight || passenger.specialNeed) && (
              <div className="space-y-1.5 text-xs text-[#475569]">
                {passenger.connectingFlight && (
                  <p>
                    <strong className="text-[#0B1320]">Connection:</strong>{' '}
                    {passenger.connectingFlight}
                    {passenger.connectionRisk ? ` — ${passenger.connectionRisk}` : ''}
                  </p>
                )}
                {passenger.specialNeed && (
                  <p>
                    <strong className="text-[#0B1320]">Special Assistance:</strong>{' '}
                    {passenger.specialNeed}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Rebooked confirmation OR alternative flights */}
          <section className="pt-5 border-t border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#0B1320]">
                {rebookedFlight ? 'Confirmed Recovery Flight' : 'Available Rebooking Options'}
              </h3>
              {rebookedFlight && (
                <button
                  type="button"
                  onClick={() => onRevertRebooking(passenger.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B1320] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Revert
                </button>
              )}
            </div>

            {rebookedFlight ? (
              <div className="p-4 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-sm space-y-1.5">
                <div className="flex items-center gap-2 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {rebookedFlight.flightNumber} · {rebookedFlight.origin} →{' '}
                    {rebookedFlight.destination}
                  </span>
                </div>
                <p className="text-xs text-[#166534] tabular-nums">
                  Departs {rebookedFlight.estimatedDep} · Gate {rebookedFlight.gate} ·{' '}
                  {rebookedFlight.aircraft} · Cabin {passenger.cabin}
                </p>
              </div>
            ) : candidateFlights.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No alternative departures are currently open from this origin hub. Issue care
                vouchers while operations adds relief capacity.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
                {candidateFlights.map((option) => {
                  const seatsInCabin = option.availableSeats[passenger.cabin];
                  const isExactRoute = option.destination === originalFlight?.destination;
                  return (
                    <div
                      key={option.id}
                      className="p-3.5 bg-white hover:bg-[#F6F8FB] flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-[#0B1320]">
                            {option.flightNumber}
                          </span>
                          <span className="text-xs text-[#475569] tabular-nums">
                            {option.origin} → {option.destination}
                          </span>
                          {!isExactRoute && (
                            <span className="text-[11px] text-[#B45309]">Reroute</span>
                          )}
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                          Dep {option.estimatedDep} · Gate {option.gate} · {seatsInCabin}{' '}
                          {passenger.cabin} seats open
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={seatsInCabin <= 0}
                        onClick={() => onRebook(passenger.id, option.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:bg-[#CBD5E1] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Assign
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Issue Care Voucher */}
          <section className="pt-5 border-t border-[#E2E8F0] space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#0B1320]">
              Issue Duty-of-Care Voucher
            </h3>
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              {Object.values(VoucherType).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleVoucherTypeChange(type)}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    voucherType === type
                      ? 'bg-white text-[#0B1320] shadow-xs'
                      : 'text-[#475569] hover:text-[#0B1320]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label
                  htmlFor="drawer-voucher-amount"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  Allowance (USD)
                </label>
                <input
                  id="drawer-voucher-amount"
                  type="number"
                  min={10}
                  max={1000}
                  value={voucherAmount}
                  onChange={(e) => setVoucherAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                />
              </div>
              <button
                type="button"
                onClick={handleIssue}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#0B1320] text-white hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ticket className="w-4 h-4" />
                Issue Voucher
              </button>
            </div>
          </section>

          {/* Send Proactive Traveler Notice */}
          <section className="pt-5 border-t border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#0B1320]">
                Send Traveler Update
              </h3>
              {passenger.lastNotified && (
                <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
                  Last: {passenger.lastNotified}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <select
                aria-label="Notification channel"
                value={noticeChannel}
                onChange={(e) => setNoticeChannel(e.target.value as 'SMS' | 'Email' | 'App')}
                className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white text-[#0B1320]"
              >
                <option value="SMS">SMS</option>
                <option value="Email">Email</option>
                <option value="App">Mobile App</option>
              </select>
              <button
                type="button"
                onClick={() => onSendNotice(passenger.id, noticeChannel)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium border border-[#CBD5E1] text-[#0B1320] hover:bg-[#F6F8FB] rounded-lg transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                Send Itinerary Notice
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
