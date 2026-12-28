// 사주 계산 엔진 (화면과 무관한 순수 함수)
const Saju = (() => {
  const LUN = typeof LUNAR !== 'undefined' ? LUNAR : require('./hanja.js').LUNAR;
  const STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  const STEMS_KO = '갑을병정무기경신임계', BRANCHES_KO = '자축인묘진사오미신유술해';
  const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];       // 0목 1화 2토 3금 4수
  // 지지의 음양은 본기(지장간 정기) 기준: 子·午·巳·亥는 체와 용이 다르다
  const BRANCH_YANG = [0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1];
  const HOUR = 3600e3, DAY = 864e5, rad = Math.PI / 180;
  const mod = (a, n) => ((a % n) + n) % n;

  // ── 음력 ↔ 양력 (한국천문연구원 기준 표, 1900~2050)
  const EPOCH = Date.UTC(1900, 0, 31);
  function lunarMonths(y) {
    const s = LUN[y - 1900], leap = parseInt(s[0], 16), bits = parseInt(s.slice(1), 16), out = [];
    for (let m = 1, i = 0; m <= 12; m++) {
      out.push({ m, leap: false, days: 29 + (bits >> i++ & 1) });
      if (m === leap) out.push({ m, leap: true, days: 29 + (bits >> i++ & 1) });
    }
    return out;
  }
  function lunarToSolar(y, m, d, leap) {
    if (y < 1900 || y > 2050) return null;
    let t = 0;
    for (let k = 1900; k < y; k++) for (const x of lunarMonths(k)) t += x.days;
    for (const x of lunarMonths(y)) {
      if (x.m === m && x.leap === !!leap) {
        if (d < 1 || d > x.days) return null;
        const r = new Date(EPOCH + (t + d - 1) * DAY);
        return { y: r.getUTCFullYear(), m: r.getUTCMonth() + 1, d: r.getUTCDate() };
      }
      t += x.days;
    }
    return null;
  }
  function solarToLunar(y, m, d) {
    let n = Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY);
    if (n < 0) return null;
    for (let k = 1900; k <= 2050; k++) for (const x of lunarMonths(k)) {
      if (n < x.days) return { y: k, m: x.m, d: n + 1, leap: x.leap };
      n -= x.days;
    }
    return null;
  }

  // ── 시간대: IANA 데이터(역사적 표준시·서머타임 포함)
  const fmts = {};
  function offset(tz, ms) {                                     // 그 순간의 UTC 차이(ms)
    const f = fmts[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', era: 'short',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const p = {}; for (const x of f.formatToParts(ms)) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  }
  function localToUtc(tz, wall) {
    const offs = [...new Set([-DAY, 0, DAY].map(k => offset(tz, wall + k)))];
    const hit = offs.map(o => wall - o).filter(u => offset(tz, u) === wall - u).sort((a, b) => a - b);
    if (hit.length) return { utc: hit[0], note: hit.length > 1 ? 'ambiguous' : '' };
    return { utc: wall - offset(tz, wall - DAY), note: 'gap' };  // 서머타임 시작으로 건너뛴 시각
  }

  // ── 태양 위치 (Meeus 25장, 오차 약 0.01도)
  function sun(ms) {
    const T = (ms / DAY + 2440587.5 + 64 / 86400 - 2451545) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * rad;
    const C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    const om = (125.04 - 1934.136 * T) * rad;
    const lon = L0 + C - 0.00569 - 0.00478 * Math.sin(om);
    const eps = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos(om)) * rad;
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lon * rad), Math.cos(lon * rad)) / rad;
    const eot = (mod(L0 - 0.0057183 - ra + 180, 360) - 180) * 4; // 균시차(분)
    return { lon: mod(lon, 360), eot };
  }

  const pillar = i => ({ s: mod(i, 10), b: mod(i, 12) });
  const join = (s, b) => ({ s: mod(s, 10), b: mod(b, 12) });

  /* 입력: {y,m,d,hh,mm, tz, lon, basis:'true'|'mean'|'clock', late:'same'|'next', noTime}
     late 'same'(기본): 야자시(23~24시)는 당일 일주 + 다음 날 기준 子시 천간, 조자시(0~1시)는 새 날 일주. 'next': 23시부터 다음 날.
     연주·월주는 태양이 절기를 지난 '절대 순간', 일주·시주는 '출생지의 태양시'로 정한다. */
  function compute(o) {
    const wall = Date.UTC(o.y, o.m - 1, o.d, o.noTime ? 12 : o.hh, o.noTime ? 0 : o.mm);
    const { utc, note } = localToUtc(o.tz, wall);
    const off = offset(o.tz, utc);
    const std = Math.min(off, offset(o.tz, Date.UTC(o.y, 0, 1)), offset(o.tz, Date.UTC(o.y, 6, 1)));
    const S = sun(utc);
    const dst = Math.max(0, off - std) / 6e4, lonMin = o.lon * 4 - (off / 6e4 - dst);
    const basis = o.basis || 'true';
    let solar = wall;
    if (basis !== 'clock') solar = utc + o.lon * 4 * 6e4 + (basis === 'true' ? S.eot * 6e4 : 0);

    const u = new Date(utc);
    let sy = u.getUTCFullYear(); if (u.getUTCMonth() < 2 && S.lon > 200 && S.lon < 315) sy--;
    const year = pillar(sy - 4), mi = Math.floor(mod(S.lon - 315, 360) / 30);
    const month = join((year.s % 5) * 2 + 2 + mi, 2 + mi);

    const src = new Date(o.noTime ? wall : solar), h = src.getUTCHours();
    const dn = Math.floor(src.getTime() / DAY) + 2440588 + 49;   // 1970-01-01 의 JDN = 2440588
    const late = !o.noTime && h === 23, next = dn + (late ? 1 : 0);
    const day = pillar(late && o.late === 'next' ? next : dn);
    const hb = Math.floor((h + 1) / 2) % 12;
    const hour = o.noTime ? null : join((mod(next, 10) % 5) * 2 + hb, hb);

    const near = mod(S.lon - 315, 30), deg = Math.min(near, 30 - near);
    const mins = src.getUTCHours() * 60 + src.getUTCMinutes(), edge = mod(mins - 60, 120);
    const zi = o.noTime ? '' : late ? 'late' : h === 0 ? 'early' : '';
    const dayEdge = Math.min(mins, 1440 - mins);                  // 자정까지의 거리(분)
    return { zi, dayEdge, pillars: [year, month, day, hour], wall, utc, off, note, dst, lonMin, eot: S.eot, solar, sunLon: S.lon,
      termHours: deg / 0.04107, hourEdge: Math.min(edge, 120 - edge), basis };
  }

  // 간지 8자(시간 모르면 6자)
  function chars(p) {
    return p.flatMap((x, i) => x ? [
      { pos: i, kind: 's', ch: STEMS[x.s], ko: STEMS_KO[x.s], el: x.s >> 1, yang: x.s % 2 === 0 },
      { pos: i, kind: 'b', ch: BRANCHES[x.b], ko: BRANCHES_KO[x.b], el: BRANCH_EL[x.b], yang: !!BRANCH_YANG[x.b] }] : []);
  }
  // 간이 억부법: 일간을 돕는 힘(비겁·인성)의 비율로 신강/신약을 나누고 보완 오행을 고른다.
  function analyse(p) {
    const cs = chars(p), n = [0, 0, 0, 0, 0], w = [0, 0, 0, 0, 0];
    for (const c of cs) {
      n[c.el]++;
      if (c.pos === 2 && c.kind === 's') continue;               // 일간 자신은 힘 계산에서 제외
      w[c.el] += c.kind === 's' ? 1 : c.pos === 1 ? 3 : c.pos === 2 ? 1.5 : 1.2;
    }
    const me = p[2].s >> 1, mother = mod(me - 1, 5), sum = w.reduce((a, b) => a + b);
    const support = (w[me] + w[mother]) / sum, strong = support >= 0.5;
    const pool = strong ? [me + 1, me + 2, me + 3].map(x => x % 5) : [mother, me];
    const need = pool.sort((a, b) => w[a] - w[b] || n[a] - n[b]).slice(0, 2);
    return { count: n, weight: w, me, support, strong, need, yang: cs.filter(c => c.yang).length, total: cs.length };
  }
  return { STEMS, BRANCHES, STEMS_KO, BRANCHES_KO, compute, chars, analyse, lunarToSolar, solarToLunar, lunarMonths, sun, offset };
})();
if (typeof module !== 'undefined') module.exports = Saju;
