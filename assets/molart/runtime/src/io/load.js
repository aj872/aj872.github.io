
import { parsePDB } from "./pdb.js";

import { parseMMCIF } from "./mmcif.js";

import { StructureParseError } from "./types.js";

import { buildStructure } from "../model/structure.js";
export function detectFormat(text, filename = '') {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.cif') || lower.endsWith('.mmcif')) return 'mmcif';
    if (lower.endsWith('.pdb') || lower.endsWith('.ent')) return 'pdb';
    const head = text.slice(0, 4000);
    if (/^data_/m.test(head) || /^_atom_site\./m.test(text.slice(0, 200000))) return 'mmcif';
    if (/^(ATOM  |HETATM|HEADER|MODEL )/m.test(head)) return 'pdb';
    throw new StructureParseError('Unrecognised file: expected PDB (.pdb) or mmCIF (.cif/.mmcif) text.');
}
export function parseRaw(text, filename = '') {
    if (!text || !text.trim()) throw new StructureParseError('File is empty.');
    const base = filename.replace(/^.*[\\/]/, '').replace(/\.(pdb|ent|cif|mmcif)$/i, '') || 'structure';
    return detectFormat(text, filename) === 'mmcif' ? parseMMCIF(text, base) : parsePDB(text, base);
}
export function loadStructure(text, filename = '', opts = {}) {
    return buildStructure(parseRaw(text, filename), opts);
}
