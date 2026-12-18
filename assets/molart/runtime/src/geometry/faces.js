export function faceAnchors(m, s, viewDir, viewUp, fixed, armPlan, fistRadius = 1.7) {
    const nRes = s.residues.length;
    const sseOf = new Int32Array(nRes), start = [], length = [], kind = [];
    for(let i = 0; i < nRes; i++){
        const r = s.residues[i], p = i > 0 ? s.residues[i - 1] : null;
        if (!p || p.chainIndex !== r.chainIndex || p.ss !== r.ss) {
            start.push(i);
            length.push(0);
            kind.push(r.ss);
        }
        sseOf[i] = start.length - 1;
        length[start.length - 1]++;
    }
    const best = new Int32Array(start.length).fill(-1), score = new Float64Array(start.length).fill(-2);
    const code = (i)=>Math.round(m.surf[4 * i + 3]);
    const resOf = (i)=>Math.max(0, Math.min(nRes - 1, Math.round(m.info[4 * i + 1])));
    for(let i = 0; i < m.vertexCount; i++){
        const c = code(i);
        if (c !== 1 && c !== 2) continue;
        const res = resOf(i), e = sseOf[res];
        if (kind[e] !== (c === 1 ? 'H' : 'E') || length[e] < (c === 1 ? 6 : 4)) continue;
        if (Math.abs(m.info[4 * i + 2]) < 0.9 || Math.abs(m.surf[4 * i + 2]) > 0.3 || m.info[4 * i + 3] > 0.05) continue;
        if (c === 1 && m.info[4 * i + 2] < 0) continue;
        const rel = (m.surf[4 * i] - start[e] + 0.5) / length[e];
        if (rel < 0.25 || rel > 0.72) continue;
        if (fixed && (!fixed.has(e) || Math.abs(m.surf[4 * i] - fixed.get(e)) > 0.3)) continue;
        const sc = m.normals[3 * i] * viewDir[0] + m.normals[3 * i + 1] * viewDir[1] + m.normals[3 * i + 2] * viewDir[2];
        if (sc > score[e]) {
            score[e] = sc;
            best[e] = i;
        }
    }
    if (!fixed) {
        const cand = [];
        const stride = Math.max(1, Math.floor(m.vertexCount / 20000));
        for(let e = 0; e < start.length; e++){
            const v = best[e];
            if (v < 0) continue;
            const p = [
                m.positions[3 * v],
                m.positions[3 * v + 1],
                m.positions[3 * v + 2]
            ];
            let hidden = score[e] < (kind[e] === 'H' ? 0.72 : 0.45);
            for(let k = 0; k < m.vertexCount && !hidden; k += stride){
                const dx = m.positions[3 * k] - p[0], dy = m.positions[3 * k + 1] - p[1], dz = m.positions[3 * k + 2] - p[2];
                const ahead = dx * viewDir[0] + dy * viewDir[1] + dz * viewDir[2];
                if (ahead > 2.5 && dx * dx + dy * dy + dz * dz - ahead * ahead < 2.6) hidden = true;
            }
            best[e] = -1;
            if (!hidden) cand.push({
                e,
                rank: score[e] * (0.6 + 0.4 * Math.min(1, length[e] / 10)),
                p
            });
            else cand.push({
                e,
                rank: score[e] - 10,
                p
            });
            cand[cand.length - 1].v = v;
        }
        cand.sort((x, y)=>y.rank - x.rank);
        const limit = Math.max(1, Math.min(7, Math.ceil(cand.length / 2)));
        const kept = [];
        for (const c of cand){
            if (kept.length >= limit || c.rank < 0 && kept.length > 0) break;
            if (kept.some((q)=>Math.hypot(q[0] - c.p[0], q[1] - c.p[1], q[2] - c.p[2]) < 7.5)) continue;
            kept.push(c.p);
            best[c.e] = c.v;
        }
    }
    const anchor = new Float32Array(start.length * 3);
    const sites = [];
    for(let e = 0; e < start.length; e++){
        const v = best[e];
        if (v < 0) continue;
        const t = m.surf[4 * v];
        let half = 0, across = null;
        for(let k = Math.max(0, v - 64); k < Math.min(m.vertexCount, v + 64); k++){
            if (Math.abs(m.surf[4 * k] - t) > 1e-5 || code(k) !== code(v)) continue;
            half = Math.max(half, Math.abs(m.phys[4 * k + 1]));
            const dy = m.phys[4 * k + 1] - m.phys[4 * v + 1];
            if (!across && Math.abs(dy) > 0.2 && Math.abs(k - v) <= 3) {
                const sg = Math.sign(dy);
                across = [
                    (m.positions[3 * k] - m.positions[3 * v]) * sg,
                    (m.positions[3 * k + 1] - m.positions[3 * v + 1]) * sg,
                    (m.positions[3 * k + 2] - m.positions[3 * v + 2]) * sg
                ];
            }
        }
        if (half < 0.3) continue;
        const unit = (d)=>{
            const l = Math.hypot(d[0], d[1], d[2]) || 1;
            return (d[0] * viewUp[0] + d[1] * viewUp[1] + d[2] * viewUp[2]) / l;
        };
        const along = unit([
            m.tangents[3 * v],
            m.tangents[3 * v + 1],
            m.tangents[3 * v + 2]
        ]);
        const acr = across ? unit(across) : 0;
        const useAcross = Math.abs(acr) > Math.abs(along);
        sites.push({
            element: e,
            t,
            helix: code(v) === 1
        });
        anchor[3 * e] = m.phys[4 * v];
        anchor[3 * e + 1] = Math.sign(m.info[4 * v + 2]) * half * (useAcross ? 0.92 : 1.3);
        anchor[3 * e + 2] = ((useAcross ? acr : along) >= 0 ? 1 : -1) * (useAcross ? 2 : 1);
    }
    let arms = armPlan ?? [];
    if (!armPlan) {
        const faced = new Set(sites.map((f)=>f.element));
        const pool = [];
        for(let e = 1; e < start.length - 1; e++){
            if (kind[e] !== 'C' || length[e] < 2 || length[e] > 6 || kind[e - 1] === 'C' || kind[e + 1] === 'C') continue;
            const a = start[e], b = start[e] + length[e] - 1;
            if (s.residues[a - 1].chainIndex !== s.residues[a].chainIndex || s.residues[b + 1].chainIndex !== s.residues[b].chainIndex) continue;
            pool.push({
                element: e,
                first: a,
                last: b,
                mid: (a + b) / 2,
                near: Number(faced.has(e - 1)) + Number(faced.has(e + 1))
            });
        }
        pool.sort((x, y)=>y.near - x.near || x.element - y.element);
        arms = pool.slice(0, Math.max(1, Math.min(4, sites.length))).map(({ element, first, last, mid })=>({
                element,
                first,
                last,
                mid
            }));
    }
    const armOf = new Map(arms.map((a)=>[
            a.element,
            a
        ]));
    const fistArc = new Map(), fistGap = new Map();
    for(let i = 0; i < m.vertexCount; i++){
        if (code(i) !== 0) continue;
        const a = armOf.get(sseOf[resOf(i)]);
        if (!a) continue;
        const gap = Math.abs(m.surf[4 * i] - a.mid);
        if (gap < (fistGap.get(a.element) ?? 1e9)) {
            fistGap.set(a.element, gap);
            fistArc.set(a.element, m.phys[4 * i]);
        }
    }
    const out = new Float32Array(m.vertexCount * 4);
    for(let i = 0; i < m.vertexCount; i++){
        const c = code(i);
        if (c === 0 && armOf.has(sseOf[resOf(i)])) {
            out[4 * i] = fistArc.get(sseOf[resOf(i)]) ?? -1e6;
            out[4 * i + 1] = fistRadius;
            out[4 * i + 3] = 0.5;
            continue;
        }
        if (c !== 1 && c !== 2) continue;
        const e = sseOf[resOf(i)];
        const h = Math.sin((e + 1) * 12.9898) * 43758.5453;
        out[4 * i + 3] = c + Math.min(0.999, h - Math.floor(h));
        if (kind[e] !== (c === 1 ? 'H' : 'E')) continue;
        out[4 * i] = anchor[3 * e];
        out[4 * i + 1] = anchor[3 * e + 1];
        out[4 * i + 2] = anchor[3 * e + 2];
    }
    return {
        attr: out,
        sites,
        arms
    };
}
