// Client-safe pure adapter helpers shared between the server function
// implementation and unit tests.

export function toPartnerHotelPayload(data: {
  destination: string;
  check_in: string;
  check_out: string;
  guests?: number;
  rooms?: number;
}) {
  const rooms = Math.max(1, data.rooms ?? 1);
  const guests = Math.max(1, data.guests ?? 2);
  const adultsPerRoom = Math.max(1, Math.floor(guests / rooms));
  return {
    destination: data.destination,
    checkIn: data.check_in,
    checkOut: data.check_out,
    rooms: Array.from({ length: rooms }, () => ({ adults: adultsPerRoom })),
  };
}
