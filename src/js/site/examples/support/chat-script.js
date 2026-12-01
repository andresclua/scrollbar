// The chat example's world: Saltmarsh, a small coffee roastery, on its #roast-floor channel. Fictional people and content.

export const PEOPLE = {
    ines: { name: 'Inés Ortega', role: 'Head roaster', initials: 'IO', tone: 'clay' },
    tomas: { name: 'Tomás Reyes', role: 'Dispatch', initials: 'TR', tone: 'moss' },
    mai: { name: 'Mai Lindqvist', role: 'Café lead', initials: 'ML', tone: 'sea' },
    kofi: { name: 'Kofi Mensah', role: 'Green buyer', initials: 'KM', tone: 'plum' },
    you: { name: 'You', role: 'Wholesale', initials: 'YO', tone: 'ink' },
};

// Already in the thread when the demo opens. Minutes after 07:00.
export const HISTORY = [
    ['ines', 2, 'Morning. Probat is warming up, first batch in at 07:30.'],
    ['tomas', 4, 'Van 2 is back from the garage, brakes done. Route north is on.'],
    ['ines', 5, 'Good. Batch list for today is pinned: Huila x3, Guji x2, house blend x6.'],
    ['mai', 9, 'Café is out of the decaf. Can one bag of the Swiss Water go on the 10:00 van?'],
    ['tomas', 10, 'Yes, adding it to the café drop.'],
    ['kofi', 14, 'Heads up: the Guji lot came in at 11.2% moisture. A bit high, worth watching first crack.'],
    ['ines', 15, 'Thanks. I will drop the charge temp 5 degrees and log it.'],
    ['you', 18, 'Harbour Kitchen asked if they can move to fortnightly, 12 kg each drop.'],
    ['tomas', 19, 'Fine by me, they sit on the north route anyway.'],
    ['mai', 22, 'Also, the new grinder burrs arrived. Seasoning them with old stock before service.'],
    ['ines', 31, 'Batch 1 done, Huila. 14:20 total, 19.8% development. Smells like panela.'],
    ['kofi', 33, 'Nice. That lot cupped 86 at origin.'],
    ['you', 36, 'Can I send two 250 g samples of it to Lumen Bakery?'],
    ['ines', 37, 'Take them from the cooling tray once it is under 30 degrees.'],
    ['tomas', 41, 'Labels printer is jammed again. Using the backup, so labels are plain today.'],
    ['mai', 44, 'Customers asked about the Guji yesterday. Is it on the shelf by Thursday?'],
    ['ines', 45, 'Roasting it this afternoon, rest two days, shelf Thursday morning.'],
    ['kofi', 52, 'Shipping update: next container from Santos is held at port until Monday.'],
    ['you', 53, 'Do we have enough Brazil for the house blend until then?'],
    ['ines', 55, 'About 140 kg. Enough for this week if nobody orders big.'],
];

// Arrives on the timer, in order, then loops.
export const INCOMING = [
    ['tomas', 'Leaving with the 10:00 van now. Café drop first, then Harbour Kitchen.'],
    ['ines', 'Batch 4 in. Guji, charge at 195, watching that moisture.'],
    ['mai', 'Grinder is dialled: 18 g in, 38 g out, 29 seconds.'],
    ['kofi', 'Booked the cupping for Friday 15:00. Four new lots from Huehuetenango.'],
    ['ines', 'First crack at 9:40 on the Guji, a little early. Cutting the gas.'],
    ['tomas', 'Harbour Kitchen signed. They want the invoice by email this time.'],
    ['mai', 'Can someone bring 2 kg of the house blend to the café before 13:00?'],
    ['ines', 'On the 12:30 van, along with the Guji retail bags.'],
    ['kofi', 'Santos container released early. Arrives Thursday, 18 bags.'],
    ['ines', 'Batch 5 done. Guji tastes like bergamot and stone fruit. Keeping this profile.'],
    ['tomas', 'Traffic on the coast road, north route is running 20 minutes late.'],
    ['mai', 'Lunch rush done. We sold out of the Huila filter by noon.'],
];
