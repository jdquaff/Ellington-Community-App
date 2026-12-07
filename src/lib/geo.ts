// Location helpers. Positions are used on the device only: never sent or saved.

export type LatLon = { lat: number; lon: number };

/** Great-circle distance in meters (haversine formula). */
export function metersBetween(a: LatLon, b: LatLon): number {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "450 ft" under 0.2 miles, otherwise "2.3 mi". */
export function describeDistance(m: number): string {
  const miles = m / 1609.34;
  return miles < 0.2 ? `${Math.round(m * 3.281)} ft` : `${miles.toFixed(1)} mi`;
}

/** Asks the browser for the current position. Rejects with a sentence to show the person. */
export function currentPosition(options: PositionOptions = {}): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Your device can’t share its location.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, (err) =>
      reject(
        new Error(
          err.code === err.PERMISSION_DENIED
            ? 'Location is turned off for this site. You can allow it in your browser’s settings.'
            : 'Couldn’t get your location. Try again in a moment.',
        ),
      ),
      { timeout: 15000, maximumAge: 30000, ...options },
    );
  });
}
