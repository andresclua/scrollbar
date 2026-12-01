// Static content for the drawer example: one ferry booking on the (fictional) Nordlys Line. Plain data, no DOM.

export const BOOKING = {
    ref: 'NL-48K2Q',
    from: 'Bodø',
    to: 'Moskenes',
    date: 'Thu 14 Jan',
    depart: '15:15',
    arrive: '18:45',
    vessel: 'MS Værøy Light',
    total: 'NOK 1 284',
};

export const STOPS = [
    { time: '14:30', place: 'Bodø, ferry quay 3', note: 'Vehicle check-in closes' },
    { time: '15:15', place: 'Bodø', note: 'Departure' },
    { time: '16:05', place: 'Landegode lighthouse', note: 'Open sea, about 40 minutes' },
    { time: '17:20', place: 'Værøy', note: 'Call, 15 minutes, no disembarking' },
    { time: '18:00', place: 'Moskenesstraumen', note: 'Tidal current, calm today' },
    { time: '18:45', place: 'Moskenes', note: 'Arrival, vehicles first' },
];

export const TRAVELLERS = [
    ['Ingrid Halvorsen', 'Adult', 'Seat 14A'],
    ['Joon Halvorsen', 'Adult', 'Seat 14B'],
    ['Mira Halvorsen', 'Child, 9', 'Seat 14C'],
];

export const SECTIONS = [
    {
        title: 'Vehicle',
        rows: [
            ['Car, under 6 m', 'Electric'],
            ['Plate', 'EL 48 213'],
            ['Deck', 'Lower, lane 4'],
            ['Charging', 'Not on board'],
        ],
    },
    {
        title: 'On board',
        rows: [
            ['Café, deck 5', '15:30 to 18:15'],
            ['Fish soup', 'NOK 189'],
            ['Cinnamon bun', 'NOK 48'],
            ['Quiet lounge', 'Deck 6, aft'],
            ['Outside deck', 'Closed in wind over 15 m/s'],
        ],
    },
    {
        title: 'Weather at sea',
        rows: [
            ['Wind', '6 m/s from the north-west'],
            ['Waves', 'Up to 1.5 m'],
            ['Air', '-2 °C, feels like -7 °C'],
            ['Sunset', 'No sunset: polar night'],
        ],
    },
];

export const NOTES = [
    ['Check-in', 'Vehicles queue in lane order from 14:00. Foot passengers board through the terminal from 14:45; have the booking reference ready.'],
    ['Luggage', 'Take what you need for the crossing up from the car deck. The vehicle deck is closed while at sea.'],
    ['Pets', 'Dogs travel in the car or in the pet area on deck 5. They are not allowed in the café or the quiet lounge.'],
    ['Accessibility', 'Lifts run from the car deck to decks 5 and 6. Ask the crew at the gangway for help boarding; no advance notice needed.'],
    ['Changes', 'Free until 24 hours before departure if a seat is available on the new sailing. Later changes cost NOK 150 per booking.'],
    ['Cancellation', 'Refunded in full until 24 hours before departure. After that the ticket is refunded minus NOK 150, the vehicle fare is not.'],
    ['Delays', 'Sailings can be held for weather on this crossing. We text the number on the booking at least two hours before departure.'],
];
