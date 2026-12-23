import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { Flight, FlightStatus } from '../types';

interface SimulateModalProps {
  flights: Flight[];
  onClose: () => void;
  onSimulate: (flightId: string, status: FlightStatus.Delayed | FlightStatus.Cancelled, delayMinutes: number, reason: string) => void;
}

const DISRUPTION_REASONS = [
  'Severe crosswind gusts at departure runway',
  'Air traffic flow control slot hold',
  'Unscheduled avionics inspection',
  'Inbound crew duty rest extension',
];

export function SimulateModal({ flights, onClose, onSimulate }: SimulateModalProps) {
  const eligible = flights.filter((f) => f.status !== FlightStatus.Cancelled);
  const [flightId, setFlightId] = useState(
    eligible.find((f) => f.status === FlightStatus.OnTime)?.id ?? eligible[0]?.id ?? ''
  );
  const [status, setStatus] = useState<FlightStatus.Delayed | FlightStatus.Cancelled>(
    FlightStatus.Delayed
  );
  const [delayMinutes, setDelayMinutes] = useState('120');
  const [reason, setReason] = useState(DISRUPTION_REASONS[0]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!flightId) return;
    const mins = status === FlightStatus.Cancelled ? 0 : Math.max(30, Number(delayMinutes) || 90);
    onSimulate(flightId, status, mins, reason);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1320]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sim-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xl animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id="sim-modal-title" className="font-display text-lg font-semibold text-[#0B1320]">
            Trigger Flight Disruption
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0B1320] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="sim-flight" className="block text-sm font-medium text-[#0B1320] mb-1">
              Target flight
            </label>
            <select
              id="sim-flight"
              value={flightId}
              onChange={(e) => setFlightId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white text-[#0B1320]"
            >
              {eligible.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.flightNumber} · {f.origin} → {f.destination} ({f.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#0B1320] mb-1.5">Event type</span>
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              <button
                type="button"
                onClick={() => setStatus(FlightStatus.Delayed)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  status === FlightStatus.Delayed
                    ? 'bg-white text-[#0B1320] shadow-xs'
                    : 'text-[#475569] hover:text-[#0B1320]'
                }`}
              >
                Delay Flight
              </button>
              <button
                type="button"
                onClick={() => setStatus(FlightStatus.Cancelled)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  status === FlightStatus.Cancelled
                    ? 'bg-white text-[#0B1320] shadow-xs'
                    : 'text-[#475569] hover:text-[#0B1320]'
                }`}
              >
                Cancel Flight
              </button>
            </div>
          </div>

          {status === FlightStatus.Delayed && (
            <div>
              <label htmlFor="sim-delay" className="block text-sm font-medium text-[#0B1320] mb-1">
                Delay duration (minutes)
              </label>
              <input
                id="sim-delay"
                type="number"
                min={30}
                max={720}
                step={15}
                value={delayMinutes}
                onChange={(e) => setDelayMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-lg"
              />
            </div>
          )}

          <div>
            <label htmlFor="sim-reason" className="block text-sm font-medium text-[#0B1320] mb-1">
              Operational cause
            </label>
            <select
              id="sim-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white text-[#0B1320]"
            >
              {DISRUPTION_REASONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0B1320] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              Apply Event
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
