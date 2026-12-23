export type AppMode = 'landing' | 'console';

export type ConsoleSection = 'overview' | 'passengers' | 'flights' | 'vouchers' | 'log';

export enum FlightStatus {
  OnTime = 'On Time',
  Delayed = 'Delayed',
  Cancelled = 'Cancelled',
  Boarding = 'Boarding',
}

export enum PassengerStatus {
  NeedsAction = 'Needs Action',
  Rebooked = 'Rebooked',
  AwaitingVoucher = 'Awaiting Voucher',
  Resolved = 'Resolved',
}

export enum CabinClass {
  First = 'First',
  Business = 'Business',
  Premium = 'Premium',
  Economy = 'Economy',
}

export enum LoyaltyTier {
  Executive = 'Executive',
  Gold = 'Gold',
  Silver = 'Silver',
  Member = 'Member',
}

export enum VoucherType {
  Meal = 'Meal',
  Hotel = 'Hotel',
  Transport = 'Transport',
}

export interface HubAirport {
  code: string;
  city: string;
  country: string;
  x: number;
  y: number;
  terminalNote: string;
}

export interface Flight {
  id: string;
  flightNumber: string;
  origin: string;
  destination: string;
  scheduledDep: string;
  estimatedDep: string;
  scheduledArr: string;
  gate: string;
  aircraft: string;
  status: FlightStatus;
  delayMinutes: number;
  reason?: string;
  capacity: number;
  booked: number;
  availableSeats: Record<CabinClass, number>;
}

export interface Passenger {
  id: string;
  pnr: string;
  fullName: string;
  email: string;
  phone: string;
  cabin: CabinClass;
  tier: LoyaltyTier;
  originalFlightId: string;
  rebookedFlightId?: string;
  seat: string;
  connectingFlight?: string;
  connectionRisk?: string;
  specialNeed?: string;
  status: PassengerStatus;
  priorityRank: number;
  baggageTag: string;
  lastNotified?: string;
}

export interface Voucher {
  id: string;
  code: string;
  passengerId: string;
  passengerName: string;
  pnr: string;
  type: VoucherType;
  amount: number;
  vendor: string;
  issuedAt: string;
  status: 'Active' | 'Redeemed' | 'Voided';
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
  category: 'Rebooking' | 'Voucher' | 'Notice' | 'Disruption';
}

export interface OperationalState {
  flights: Flight[];
  passengers: Passenger[];
  vouchers: Voucher[];
  auditLog: AuditEntry[];
}
