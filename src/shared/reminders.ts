// Reminder window: bookings starting in 23 to 25 hours.
export function reminderWindow(nowMs: number): { fromSec: number; toSec: number } {
  return {
    fromSec: Math.floor((nowMs + 23 * 3600 * 1000) / 1000),
    toSec: Math.floor((nowMs + 25 * 3600 * 1000) / 1000),
  };
}
