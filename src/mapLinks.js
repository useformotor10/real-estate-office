const INVALID_ADDRESSES = new Set(['', '주소 미입력', '미입력', '없음', '-']);

function coordinate(value, minimum, maximum) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
}

/** Build a keyless Naver Map search URL from a listing address or coordinates. */
export function createNaverMapSearchUrl(listing) {
  if (!listing || typeof listing !== 'object') return null;
  const address = typeof listing.address === 'string' ? listing.address.trim() : '';
  let searchText = INVALID_ADDRESSES.has(address.toLowerCase()) ? '' : address;

  if (!searchText) {
    const latitude = coordinate(listing.latitude ?? listing.lat, -90, 90);
    const longitude = coordinate(listing.longitude ?? listing.lng ?? listing.lon, -180, 180);
    if (latitude !== null && longitude !== null) searchText = String(latitude) + ', ' + String(longitude);
  }

  return searchText ? 'https://map.naver.com/p/search/' + encodeURIComponent(searchText) : null;
}
