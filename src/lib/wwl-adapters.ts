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

// Upstream partner flight schema expects `segments: [{origin, destination, date, preferredTime}]`
// for every trip type — one-way, round-trip, and multi-city. Map our UI fields to that shape.
export type FlightLeg = { origin: string; destination: string; date: string; preferredTime?: string };
export function toPartnerFlightPayload(data: {
  origin?: string;
  destination?: string;
  depart_date?: string;
  return_date?: string;
  legs?: FlightLeg[];
  passengers?: number;
  cabin?: string;
  trip_type?: "one_way" | "round_trip" | "multi_city";
}) {
  const time = "09:00";
  let segments: FlightLeg[] = [];
  if (data.legs && data.legs.length > 0) {
    segments = data.legs.map((l) => ({
      origin: l.origin,
      destination: l.destination,
      date: l.date,
      preferredTime: l.preferredTime ?? time,
    }));
  } else if (data.origin && data.destination && data.depart_date) {
    segments.push({
      origin: data.origin,
      destination: data.destination,
      date: data.depart_date,
      preferredTime: time,
    });
    if (data.return_date) {
      segments.push({
        origin: data.destination,
        destination: data.origin,
        date: data.return_date,
        preferredTime: time,
      });
    }
  }
  return {
    tripType: data.trip_type ?? (segments.length > 1 ? "round_trip" : "one_way"),
    segments,
    passengers: data.passengers ?? 1,
    cabin: data.cabin ?? "business",
  };
}
