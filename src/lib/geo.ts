/**
 * Geografijos skaičiavimo funkcijos
 */

/**
 * Haversine formulė - apskaičiuoja atstumą tarp dviejų taškų Žemės paviršiuje
 * @param lat1 Pirmojo taško platuma
 * @param lon1 Pirmojo taško ilguma
 * @param lat2 Antrojo taško platuma
 * @param lon2 Antrojo taško ilguma
 * @returns Atstumas kilometrais
 */
export function distanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Žemės spindulys kilometrais
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Konvertuoja laipsnius į radianus
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Ray-casting algoritmas - patikrina ar taškas yra poligono viduje
 * @param point [lat, lng] taškas
 * @param polygon Poligono koordinatės [[lat, lng], ...]
 * @returns true jei taškas yra poligono viduje
 */
export function pointInPolygon(
  point: [number, number],
  polygon: [number, number][]
): boolean {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

/**
 * Apskaičiuoja poligono ribas (bounding box)
 * @param polygon Poligono koordinatės
 * @returns [minLat, minLng, maxLat, maxLng]
 */
export function polygonBounds(
  polygon: [number, number][]
): [number, number, number, number] {
  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;

  for (const [lat, lng] of polygon) {
    minLat = Math.min(minLat, lat);
    minLng = Math.min(minLng, lng);
    maxLat = Math.max(maxLat, lat);
    maxLng = Math.max(maxLng, lng);
  }

  return [minLat, minLng, maxLat, maxLng];
}

/**
 * Apskaičiuoja poligono centroidą (svorio centrą)
 * @param polygon Poligono koordinatės
 * @returns [lat, lng] centroido koordinatės
 */
export function centroid(polygon: [number, number][]): [number, number] {
  let sumLat = 0;
  let sumLng = 0;

  for (const [lat, lng] of polygon) {
    sumLat += lat;
    sumLng += lng;
  }

  return [sumLat / polygon.length, sumLng / polygon.length];
}
