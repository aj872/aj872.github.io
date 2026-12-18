
import { StructureParseError } from "../io/types.js";

import { assignSecondaryStructure } from "./ss.js";
const AMINO = new Set('ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL SEC PYL MSE ASX GLX UNK HYP MLY SEP TPO PTR CSO CME KCX LLP'.split(' '));
const NUCLEIC = new Set('A C G U T I N DA DC DG DT DU DI DN'.split(' '));
export const NUCLEIC_LINK = 8.5;
export function buildStructure(raw, opts = {}) {
    const notes = [
        ...raw.notes
    ];
    const chosenAlt = new Map();
    const keep = [];
    let altDropped = 0;
    raw.atoms.forEach((a, i)=>{
        if (!a.altLoc) return keep.push(i);
        const key = `${a.chainId}|${a.resSeq}|${a.iCode}`;
        const ch = chosenAlt.get(key);
        if (ch === undefined) {
            chosenAlt.set(key, a.altLoc);
            keep.push(i);
        } else if (ch === a.altLoc) keep.push(i);
        else altDropped++;
    });
    if (altDropped) notes.push(`Alternate locations: kept the first altLoc per residue, ignored ${altDropped} atoms.`);
    const coords = new Float64Array(keep.length * 3);
    const atomNames = [];
    const atomElements = [];
    const atomAltLocs = [];
    keep.forEach((ai, k)=>{
        const a = raw.atoms[ai];
        coords[3 * k] = a.x;
        coords[3 * k + 1] = a.y;
        coords[3 * k + 2] = a.z;
        atomNames.push(a.name);
        atomElements.push(a.element);
        atomAltLocs.push(a.altLoc);
    });
    const protos = [];
    let cur = null;
    keep.forEach((ai, k)=>{
        const a = raw.atoms[ai];
        if (!cur || cur.chainId !== a.chainId || cur.resSeq !== a.resSeq || cur.iCode !== a.iCode || cur.name !== a.resName) {
            cur = {
                chainId: a.chainId,
                resSeq: a.resSeq,
                iCode: a.iCode,
                name: a.resName,
                n: -1,
                ca: -1,
                c: -1,
                o: -1,
                atom: a.record === 'ATOM',
                first: k,
                last: k,
                p: -1,
                o5: -1,
                c4: -1,
                c1: -1
            };
            protos.push(cur);
        }
        cur.last = k;
        if (a.name === 'N' && cur.n < 0) cur.n = k;
        else if (a.name === 'CA' && cur.ca < 0 && a.element !== 'CA') cur.ca = k;
        else if (a.name === 'C' && cur.c < 0) cur.c = k;
        else if ((a.name === 'O' || a.name === 'OT1') && cur.o < 0) cur.o = k;
        else if (a.name === 'P' && cur.p < 0) cur.p = k;
        else {
            const nm = a.name.replace('*', "'");
            if (nm === "O5'" && cur.o5 < 0) cur.o5 = k;
            else if (nm === "C4'" && cur.c4 < 0) cur.c4 = k;
            else if (nm === "C1'" && cur.c1 < 0) cur.c1 = k;
        }
    });
    const dist = (a, b)=>Math.hypot(coords[3 * a] - coords[3 * b], coords[3 * a + 1] - coords[3 * b + 1], coords[3 * a + 2] - coords[3 * b + 2]);
    for (const p of protos){
        if (p.ca >= 0 && (AMINO.has(p.name) || p.atom && p.n >= 0 && p.c >= 0)) p.kind = 'protein';
        else if (p.ca < 0 && (NUCLEIC.has(p.name) || p.c1 >= 0 && p.c4 >= 0)) {
            const trace = p.p >= 0 ? p.p : p.o5 >= 0 ? p.o5 : p.c4;
            if (trace >= 0) {
                p.kind = 'nucleic';
                p.ca = trace;
            }
        }
    }
    const nucleic = protos.filter((p)=>p.kind === 'nucleic');
    nucleic.forEach((p, i)=>{
        const linked = (q)=>!!q && q.chainId === p.chainId && dist(p.ca, q.ca) < NUCLEIC_LINK;
        if (!linked(nucleic[i - 1]) && !linked(nucleic[i + 1])) p.kind = undefined;
    });
    const protein = protos.filter((p)=>p.kind !== undefined);
    if (protein.length === 0) throw new StructureParseError('No protein or nucleic acid residues found.');
    const chains = [];
    const chainIndexOf = [];
    protein.forEach((p, i)=>{
        const last = chains[chains.length - 1];
        if (!last || last.id !== p.chainId || protein[i - 1].chainId !== p.chainId || protein[i - 1].kind !== p.kind) {
            if (last) last.residueEnd = i;
            chains.push({
                index: chains.length,
                id: p.chainId,
                residueStart: i,
                residueEnd: protein.length
            });
        }
        chainIndexOf.push(chains.length - 1);
    });
    const amino = protein.map((p, i)=>p.kind === 'protein' ? i : -1).filter((i)=>i >= 0);
    const withBackbone = amino.filter((i)=>protein[i].n >= 0 && protein[i].c >= 0 && protein[i].o >= 0).length;
    const caOnly = amino.length > 0 && withBackbone < amino.length * 0.5;
    const nNucleic = protein.length - amino.length;
    if (nNucleic) notes.push(`${nNucleic} nucleotide(s): the backbone is drawn through the phosphorus atoms, each base as a slab from the backbone to its N1 (purine) or N3 (pyrimidine) atom.`);
    if (caOnly) notes.push('CA-only (or mostly CA-only) structure: ribbon orientation and secondary structure are inferred from CA geometry.');
    const ssMode = opts.ss ?? 'auto';
    const ss = protein.map(()=>'C');
    let source = 'none';
    if (amino.length) {
        const r = assignSecondaryStructure(amino.map((i)=>protein[i]), amino.map((i)=>chainIndexOf[i]), coords, raw.ssRanges, ssMode, caOnly);
        amino.forEach((i, k)=>ss[i] = r.ss[k]);
        source = r.source;
        notes.push(...r.notes);
    }
    const residues = protein.map((p, i)=>Object.freeze({
            index: i,
            chainIndex: chainIndexOf[i],
            chainId: p.chainId,
            resSeq: p.resSeq,
            iCode: p.iCode,
            name: p.name,
            kind: p.kind,
            n: p.n,
            ca: p.ca,
            c: p.c,
            o: p.o,
            atomStart: p.first,
            atomEnd: p.last + 1,
            ss: ss[i]
        }));
    return Object.freeze({
        id: raw.id,
        title: raw.title,
        format: raw.format,
        coords,
        atomNames: Object.freeze(atomNames),
        atomElements: Object.freeze(atomElements),
        atomAltLocs: Object.freeze(atomAltLocs),
        residues: Object.freeze(residues),
        chains: Object.freeze(chains.map((c)=>Object.freeze(c))),
        ssSource: source,
        caOnly,
        notes: Object.freeze(notes)
    });
}
export function coordinateFingerprint(s) {
    const bytes = new Uint8Array(s.coords.buffer, s.coords.byteOffset, s.coords.byteLength);
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193 ^ bytes.length;
    for(let i = 0; i < bytes.length; i++){
        h1 = Math.imul(h1 ^ bytes[i], 0x01000193) >>> 0;
        h2 = Math.imul(h2 ^ bytes[bytes.length - 1 - i], 0x01000193) >>> 0;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
export function residueLabel(r) {
    return `${r.chainId || '_'}:${r.name}${r.resSeq}${r.iCode}`;
}
