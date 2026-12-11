// WBS codes look like "3.2": phase 3, task 2 in that phase.

/** Phase number for the next plan added to a project: one after the highest phase already used. */
export function nextPhaseNumber(codes) {
    let max = 0;
    for (const code of codes) {
        const phase = Number.parseInt(String(code ?? "").split(".")[0], 10);
        if (Number.isInteger(phase) && phase > max) max = phase;
    }
    return max + 1;
}

/** Sorts WBS codes by number, so "10.1" comes after "9.2" (a text sort would put it after "1.1"). */
export function compareWbs(a, b) {
    const pa = String(a ?? "").split(".").map(Number);
    const pb = String(b ?? "").split(".").map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d !== 0) return d;
    }
    return 0;
}
