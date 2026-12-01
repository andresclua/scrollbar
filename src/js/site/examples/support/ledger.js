// The table example's dataset: a fictional port's container ledger, generated from a seed. No DOM access.
import { mulberry32 } from './terrain.js';

export const COLUMNS = [
    { key: 'container', label: 'Container' },
    { key: 'vessel', label: 'Vessel' },
    { key: 'origin', label: 'Origin' },
    { key: 'destination', label: 'Destination' },
    { key: 'commodity', label: 'Commodity' },
    { key: 'teu', label: 'TEU', numeric: true },
    { key: 'weight', label: 'Gross t', numeric: true },
    { key: 'value', label: 'Value €', numeric: true },
    { key: 'duty', label: 'Duty %', numeric: true },
    { key: 'eta', label: 'ETA' },
    { key: 'berth', label: 'Berth' },
    { key: 'status', label: 'Status' },
];

const OWNERS = ['CAL', 'MRS', 'TGH', 'NWF', 'OLB', 'SEG', 'HLX', 'BRV'];
const VESSELS = ['Nordic Wren', 'Atlas Meridian', 'Santa Lucía', 'Kestrel Bay', 'Hanse Vigor', 'Pacific Loom', 'Ostrava Star', 'Marin Corbel'];
const PORTS = ['Santos', 'Shanghai', 'Valencia', 'Rotterdam', 'Tema', 'Callao', 'Busan', 'Algeciras', 'Halifax', 'Durban', 'Colombo', 'Antwerp'];
const GOODS = [
    ['Green coffee', 0], ['Machine parts', 2.7], ['Frozen fish', 8], ['Cotton yarn', 4], ['Wine, bottled', 0],
    ['Solar panels', 0], ['Ceramic tiles', 5], ['Cocoa beans', 0], ['Bicycles', 6.7], ['Paper pulp', 0],
];
const STATUS = ['Cleared', 'Cleared', 'Cleared', 'In transit', 'In transit', 'Inspection', 'Held'];

// ISO 6346 check digit for owner code + category + serial, e.g. 'CSQU305438' -> 3.
export function checkDigit(code) {
    let sum = 0;
    [...code].forEach((ch, i) => {
        let v;
        if (/\d/.test(ch)) v = Number(ch);
        else {
            v = ch.charCodeAt(0) - 55; // A = 10
            v += Math.floor((v - 1) / 10); // skip 11, 22, 33
        }
        sum += v * 2 ** i;
    });
    return (sum % 11) % 10;
}

export function ledgerRows(seed = 48, count = 60) {
    const rnd = mulberry32(seed);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const rows = [];
    for (let i = 0; i < count; i++) {
        const owner = `${pick(OWNERS)}U`;
        const serial = String(Math.floor(rnd() * 1e6)).padStart(6, '0');
        const [commodity, duty] = pick(GOODS);
        const teu = rnd() < 0.62 ? 2 : 1;
        const weight = Math.round((teu * 9 + rnd() * teu * 12) * 10) / 10;
        const origin = pick(PORTS);
        const day = 25 + Math.floor(rnd() * 9); // Nov 25 to Dec 3
        rows.push({
            container: `${owner} ${serial} ${checkDigit(owner + serial)}`,
            vessel: pick(VESSELS),
            origin,
            destination: pick(PORTS.filter((p) => p !== origin)),
            commodity,
            teu,
            weight,
            value: Math.round((18000 + rnd() * 240000) * teu),
            duty,
            eta: day <= 30 ? `Nov ${day}` : `Dec ${String(day - 30).padStart(2, '0')}`,
            berth: `${pick(['K', 'L', 'M'])}${1 + Math.floor(rnd() * 14)}`,
            status: pick(STATUS),
        });
    }
    return rows;
}

const group = new Intl.NumberFormat('en-US');
export function formatCell(key, v) {
    if (key === 'value') return group.format(v);
    if (key === 'weight' || key === 'duty') return v.toFixed(1);
    return String(v);
}
