import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { VENDOR_DEFAULTS } from '../data/seedData';
import { Passenger, VoucherType } from '../types';

interface VoucherModalProps {
  passengers: Passenger[];
  onClose: () => void;
  onIssue: (passengerId: string, type: VoucherType, amount: number, vendor: string) => void;
}

export function VoucherModal({ passengers, onClose, onIssue }: VoucherModalProps) {
  const [passengerId, setPassengerId] = useState(passengers[0]?.id ?? '');
  const [type, setType] = useState<VoucherType>(VoucherType.Meal);
  const [amount, setAmount] = useState(String(VENDOR_DEFAULTS[VoucherType.Meal].defaultAmount));
  const [vendor, setVendor] = useState(VENDOR_DEFAULTS[VoucherType.Meal].vendor);
  const [error, setError] = useState('');

  const handleTypeChange = (next: VoucherType) => {
    setType(next);
    setAmount(String(VENDOR_DEFAULTS[next].defaultAmount));
    setVendor(VENDOR_DEFAULTS[next].vendor);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!passengerId) {
      setError('Select a passenger.');
      return;
    }
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (!vendor.trim()) {
      setError('Enter a partner vendor name.');
      return;
    }
    onIssue(passengerId, type, Math.round(parsed), vendor.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1320]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voucher-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xl animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id="voucher-modal-title" className="font-display text-lg font-semibold text-[#0B1320]">
            Issue New Voucher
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
            <label htmlFor="vch-pax" className="block text-sm font-medium text-[#0B1320] mb-1">
              Passenger
            </label>
            <select
              id="vch-pax"
              value={passengerId}
              onChange={(e) => setPassengerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white text-[#0B1320]"
            >
              {passengers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} · {p.pnr} ({p.cabin})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#0B1320] mb-1.5">Voucher Type</span>
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              {Object.values(VoucherType).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleTypeChange(item)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    type === item
                      ? 'bg-white text-[#0B1320] shadow-xs'
                      : 'text-[#475569] hover:text-[#0B1320]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label htmlFor="vch-amt" className="block text-sm font-medium text-[#0B1320] mb-1">
                USD
              </label>
              <input
                id="vch-amt"
                type="number"
                min={5}
                max={2000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div className="col-span-2">
              <label htmlFor="vch-vendor" className="block text-sm font-medium text-[#0B1320] mb-1">
                Vendor
              </label>
              <input
                id="vch-vendor"
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
          </div>

          {error && <p className="text-xs text-[#B91C1C]">{error}</p>}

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
              Issue Voucher
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
