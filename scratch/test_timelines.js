const fs = require('fs');
eval(fs.readFileSync('database.js','utf8').replace('const COMPANY_DB', 'global.COMPANY_DB'));
const buses = COMPANY_DB.timetableMatrix[0].buses;

buses.forEach(b => {
    const timelineKeys = new Set();
    if (b.arrival && typeof b.arrival === 'object') {
        Object.entries(b.arrival).forEach(([k, val]) => {
            if (/^t\d+$/i.test(k) && val && String(val).trim()) timelineKeys.add(k.toLowerCase());
        });
    }
    (b.points || []).forEach(p => {
        if (p && typeof p === 'object') {
            Object.entries(p).forEach(([k, val]) => {
                if (/^t\d+$/i.test(k) && val && String(val).trim()) timelineKeys.add(k.toLowerCase());
            });
        }
    });
    const sortedKeys = Array.from(timelineKeys).sort((k1, k2) => {
        const n1 = parseInt(k1.replace(/\D/g, ''), 10) || 0;
        const n2 = parseInt(k2.replace(/\D/g, ''), 10) || 0;
        return n1 - n2;
    });
    if (sortedKeys.length === 0) sortedKeys.push('t1');

    const depTimes = [];
    sortedKeys.forEach(tKey => {
        let tDep = null;
        for (const pt of (b.points || [])) {
            if (pt[tKey] && String(pt[tKey]).trim()) {
                tDep = String(pt[tKey]).trim();
                break;
            }
        }
        if (tDep) depTimes.push(tDep);
    });

    const pts = (b.points || []).map(p => {
        const pTimes = sortedKeys.map(k => p[k]).filter(t => t && String(t).trim());
        const displayTime = pTimes.length > 0 ? pTimes.join(', ') : (p.t1 || p.t2 || '—');
        return `${p.name} (${displayTime})`;
    }).join(' ➔ ');

    const arrList = sortedKeys.map(k => b.arrival?.[k]).filter(t => t && String(t).trim());
    const arr = arrList.length > 0 ? arrList.join(', ') : (Object.values(b.arrival || {}).filter(t => t).join(', ') || '—');

    console.log('----------------------------------------------------');
    console.log('BUS:', b.busId);
    console.log('Timeline keys:', sortedKeys);
    console.log('Departure times:', depTimes);
    console.log('Waypoints:', pts);
    console.log('Arrival:', arr);
});
