// Shared types between the Worker, the mock API, tests and the browser.

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRow {
  id: string;
  slot_start: number;
  slot_end: number;
  status: BookingStatus;
  name: string;
  email: string;
  agency: string;
  agency_size: string;
  ams: string;
  note: string;
  visitor_tz: string;
  manage_token_hash: string;
  ics_sequence: number;
  reminder_sent: number;
  created_at: number;
  updated_at: number;
}

export interface PublicBooking {
  id: string;
  slot_start: number;
  slot_end: number;
  status: BookingStatus;
  name: string;
  email: string;
  agency: string;
  agency_size: string;
  ams: string;
  note: string;
  visitor_tz: string;
  created_at: number;
  updated_at: number;
}

export interface BookingInput {
  slot_start: number;
  name: string;
  email: string;
  agency: string;
  agency_size: string;
  ams: string;
  note: string;
  visitor_tz: string;
  consent: boolean;
}

export interface ContactInput {
  name: string;
  email: string;
  agency: string;
  message: string;
}

export interface ApiError {
  error: string;
  message?: string;
  fields?: Record<string, string>;
}

export function toPublicBooking(row: BookingRow): PublicBooking {
  return {
    id: row.id,
    slot_start: row.slot_start,
    slot_end: row.slot_end,
    status: row.status,
    name: row.name,
    email: row.email,
    agency: row.agency,
    agency_size: row.agency_size,
    ams: row.ams,
    note: row.note,
    visitor_tz: row.visitor_tz,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
