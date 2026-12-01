// Pure helpers for the dynamic content example: when to load the next batch, and a deterministic sightings feed.

/**
 * Should the feed load another batch now? Only near the end (progressY >= threshold), never while a load is in
 * flight (the guard against double loads), and never past the cap.
 */
export function shouldLoadMore({ progressY, loading, count, max, threshold = 0.95 } = {}) {
    if (loading) return false;
    if (![progressY, count, max, threshold].every(Number.isFinite)) return false;
    return count < max && progressY >= threshold;
}

const BIRDS = [
    ['Eurasian oystercatcher', 'Haematopus ostralegus', 'shore'],
    ['Common eider', 'Somateria mollissima', 'sea'],
    ['White-tailed eagle', 'Haliaeetus albicilla', 'cliff'],
    ['Black guillemot', 'Cepphus grylle', 'sea'],
    ['Purple sandpiper', 'Calidris maritima', 'shore'],
    ['Common redshank', 'Tringa totanus', 'marsh'],
    ['Northern wheatear', 'Oenanthe oenanthe', 'heath'],
    ['Atlantic puffin', 'Fratercula arctica', 'cliff'],
    ['Eurasian curlew', 'Numenius arquata', 'marsh'],
    ['Rock pipit', 'Anthus petrosus', 'shore'],
    ['Great cormorant', 'Phalacrocorax carbo', 'sea'],
    ['Meadow pipit', 'Anthus pratensis', 'heath'],
    ['Common ringed plover', 'Charadrius hiaticula', 'shore'],
    ['Black-legged kittiwake', 'Rissa tridactyla', 'cliff'],
];

const PLACES = ['Skagen point', 'Grey Ness', 'Saltholm flats', 'Kirkvik harbour', 'Hestur cliffs', 'Mossa marsh', 'Lundey stack'];
const OBSERVERS = ['AK', 'BL', 'RO', 'TM', 'SV', 'JN'];

/** `n` sightings starting at index `start`. Same index, same record; minutesAgo grows down the feed. */
export function sightings(start, n) {
    const out = [];
    for (let i = start; i < start + n; i++) {
        const [species, latin, habitat] = BIRDS[(i * 5) % BIRDS.length];
        out.push({
            id: i,
            species,
            latin,
            habitat,
            place: PLACES[(i * 3) % PLACES.length],
            observer: OBSERVERS[(i * 7) % OBSERVERS.length],
            count: 1 + ((i * 13) % 9),
            minutesAgo: 4 + i * 11 + (i % 3) * 2,
        });
    }
    return out;
}
