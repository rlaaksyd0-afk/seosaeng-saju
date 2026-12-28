// 십성·지장간·십이운성·신살·합충 계산 (화면과 무관한 순수 함수)
const Fate = (() => {
  const S = typeof Saju !== 'undefined' ? Saju : require('./saju.js');
  const mod = (a, n) => ((a % n) + n) % n, DAY = 864e5, YEAR = 365.2422 * DAY;
  const ST = '甲乙丙丁戊己庚辛壬癸', BR = '子丑寅卯辰巳午未申酉戌亥';
  const si = c => ST.indexOf(c), bi = c => BR.indexOf(c);
  const HIDE = ['壬癸', '癸辛己', '戊丙甲', '甲乙', '乙癸戊', '戊庚丙', '丙己丁', '丁乙己', '戊壬庚', '庚辛', '辛丁戊', '戊甲壬'].map(x => [...x].map(si)); // 마지막이 정기
  const GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const god = (d, s) => mod((s >> 1) - (d >> 1), 5) * 2 + (d % 2 === s % 2 ? 0 : 1);
  const main = b => HIDE[b].at(-1), godB = (d, b) => god(d, main(b));
  const STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const BORN = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  const stage = (d, b) => mod(d % 2 ? BORN[d] - b : b - BORN[d], 12);
  const S12 = ['겁살', '재살', '천살', '지살', '년살', '월살', '망신살', '장성살', '반안살', '역마살', '육해살', '화개살'];
  const START = [5, 2, 11, 8];                                    // 子辰申 / 丑巳酉 / 寅午戌 / 卯未亥
  const sal12 = (base, b) => mod(b - START[base % 4], 12);
  const voids = p => { let i = 0; while (i % 10 !== p.s || i % 12 !== p.b) i++; const a = i - i % 10; return [(a + 10) % 12, (a + 11) % 12]; };

  const byDay = { // 일간 → 지지
    천을귀인: ['丑未', '子申', '亥酉', '亥酉', '丑未', '子申', '丑未', '寅午', '卯巳', '卯巳'],
    문창귀인: [...'巳午申酉申酉亥子寅卯'], 금여: [...'辰巳未申未申戌亥丑寅'], 암록: [...'亥戌申未申未巳辰寅丑'],
    건록: [...'寅卯巳午巳午申酉亥子'], 양인살: [...'卯辰午未午未酉戌子丑'], 홍염살: [...'午午寅未辰辰戌酉子申'],
    태극귀인: ['子午', '子午', '卯酉', '卯酉', '辰戌丑未', '辰戌丑未', '寅亥', '寅亥', '巳申', '巳申'], 학당귀인: [...'亥午寅酉寅酉巳子申卯'],
    비인살: [...'酉戌子丑子丑卯辰午未'], 낙정관살: [...'巳子申戌卯巳子申戌卯'] };
  const dirOf = b => Math.floor(mod(b - 2, 12) / 3);                // 0 寅卯辰, 1 巳午未, 2 申酉戌, 3 亥子丑
  const GOSIN = [...'巳申亥寅'], GWASUK = [...'丑辰未戌'], GEUP = ['亥子', '卯未', '寅戌', '丑辰'], TANG = { 寅: '寅巳申', 午: '辰午丑', 丑: '午未戌' };
  const CHEON = [...'巳庚丁申壬辛亥甲癸寅丙乙'], WOL = [...'壬庚丙甲'];  // 월지 → 천덕, 월덕
  const WON = [7, 6, 9, 8, 11, 10, 1, 0, 3, 2, 5, 4], GWI = [9, 6, 7, 8, 11, 10, 1, 2, 3, 0, 5, 4];
  const gz = p => ST[p.s] + BR[p.b];
  const GOOD = ['천을귀인', '천덕귀인', '월덕귀인', '문창귀인', '금여', '암록', '건록', '태극귀인', '학당귀인', '천의성', '장성살', '반안살'];
  const ALL = ['천을귀인', '천덕귀인', '월덕귀인', '문창귀인', '학당귀인', '태극귀인', '천의성', '금여', '암록', '건록', '도화살', '홍염살', '역마살', '화개살', '양인살', '비인살', '백호살', '괴강살', '원진살', '귀문관살', '천라지망', '현침살', '공망', '고신살', '과숙살', '고란살', '음양차착살', '효신살', '탕화살', '급각살', '낙정관살', '겁살', '재살', '천살', '지살', '월살', '망신살', '장성살', '반안살', '육해살'];

  // [{name, at:[기둥번호], good}]
  function stars(P) {
    const out = {}, add = (n, i) => { (out[n] ||= new Set()).add(i); }, d = P[2].s, mb = P[1].b, V = voids(P[2]);
    P.forEach((p, i) => {
      if (!p) return;
      const g = gz(p), b = BR[p.b];
      for (const n in byDay) if (byDay[n][d] && byDay[n][d].includes(b)) add(n, i);
      if (ST[p.s] === CHEON[mb] || b === CHEON[mb]) add('천덕귀인', i);
      if (ST[p.s] === WOL[mb % 4]) add('월덕귀인', i);
      for (const base of [P[0].b, P[2].b]) { const k = sal12(base, p.b); if (k === 4) add('도화살', i); if (k === 9) add('역마살', i); if (k === 11) add('화개살', i); }
      if (['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'].includes(g)) add('백호살', i);
      if (i === 2 && ['庚辰', '庚戌', '壬辰', '壬戌', '戊戌'].includes(g)) add('괴강살', i);
      if (i === 2 && ['甲寅', '乙巳', '丁巳', '戊申', '辛亥'].includes(g)) add('고란살', i);
      if (i !== 2 && V.includes(p.b)) add('공망', i);
      P.forEach((q, k) => { if (!q || k <= i) return; if (WON[p.b] === q.b) { add('원진살', i); add('원진살', k); } if (GWI[p.b] === q.b) { add('귀문관살', i); add('귀문관살', k); } });
      if (p.b === mod(mb - 1, 12)) add('천의성', i);
      if (b === GOSIN[dirOf(P[0].b)]) add('고신살', i);
      if (b === GWASUK[dirOf(P[0].b)]) add('과숙살', i);
      if (GEUP[dirOf(mb)].includes(b)) add('급각살', i);
      if (i !== 2 && (TANG[BR[P[2].b]] || '').includes(b)) { add('탕화살', i); add('탕화살', 2); }
      if (i === 2 && ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'].includes(g)) add('음양차착살', i);
      if (i === 2 && godB(d, p.b) >= 8) add('효신살', i);
      const k12 = S12[sal12(P[0].b, p.b)]; if (!['년살', '역마살', '화개살'].includes(k12)) add(k12, i);
    });
    const has = c => P.map((p, i) => p && BR[p.b] === c ? i : -1).filter(i => i >= 0);
    for (const [a, b] of ['戌亥', '辰巳']) if (has(a).length && has(b).length) [...has(a), ...has(b)].forEach(i => add('천라지망', i));
    const pins = P.flatMap((p, i) => p ? [...gz(p)].filter(c => '甲辛卯午申'.includes(c)).map(() => i) : []);
    pins.forEach(i => add('현침살', i));
    return Object.entries(out).map(([name, at]) => ({ name, at: [...at].sort(), good: GOOD.includes(name) })).sort((a, b) => b.good - a.good || ALL.indexOf(a.name) - ALL.indexOf(b.name));
  }

  // 두 글자 관계
  const pair = (l, a, b) => l.some(x => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a));
  const B2 = { 육합: ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'], 형: ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯', '辰辰', '午午', '酉酉', '亥亥'],
    파: ['子酉', '丑辰', '寅亥', '卯午', '巳申', '戌未'], 해: ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'], 암합: ['子戌', '丑寅', '卯申', '午亥', '寅未'] };
  const relS = (a, b) => mod(a - b, 10) === 5 ? ['천간합'] : pair(['甲庚', '乙辛', '丙壬', '丁癸'], ST[a], ST[b]) ? ['천간충'] : [];
  function relB(a, b) {
    const r = []; if (mod(a - b, 12) === 6) r.push('충');
    for (const k in B2) if (pair(B2[k], BR[a], BR[b])) r.push(k);
    if (a !== b && a % 4 === b % 4 && (a % 3 === 0 || b % 3 === 0)) r.push('반합');
    if (WON[a] === b) r.push('원진'); if (GWI[a] === b) r.push('귀문');
    return r;
  }
  const TRI = ['申子辰', '巳酉丑', '寅午戌', '亥卯未'], TRIEL = [4, 3, 1, 0], DIR = ['寅卯辰', '巳午未', '申酉戌', '亥子丑'], DIREL = [0, 1, 3, 4], HY = ['寅巳申', '丑戌未'];
  const hyeong = ch => ch[0] === ch[1] ? '자형' : [...ch].every(c => HY[0].includes(c)) ? '무은지형' : [...ch].every(c => HY[1].includes(c)) ? '지세지형' : '무례지형';
  function relations(P) {
    const out = [], n = P.map((p, i) => p ? i : -1).filter(i => i >= 0), bs = n.map(i => BR[P[i].b]);
    const full = (list, els, name) => list.forEach((t, k) => { if ([...t].every(c => bs.includes(c))) out.push({ name, el: els[k], at: n.filter(i => t.includes(BR[P[i].b])), ch: t }); });
    full(TRI, TRIEL, '삼합'); full(DIR, DIREL, '방합'); full(HY, [], '삼형');
    const tri = out.filter(x => x.name === '삼합').map(x => x.ch);
    n.forEach((i, x) => n.slice(x + 1).forEach(j => {
      relS(P[i].s, P[j].s).forEach(name => out.push({ name, at: [i, j], ch: ST[P[i].s] + ST[P[j].s] }));
      relB(P[i].b, P[j].b).forEach(name => { const ch = BR[P[i].b] + BR[P[j].b]; if (name === '반합' && tri.some(t => [...ch].every(c => t.includes(c)))) return; out.push({ name, at: [i, j], ch }); });
    }));
    return out;
  }

  // 태양이 목표 황경에 닿는 순간(ms). dir +1 다음, -1 이전
  function term(utc, dir) {
    const lon = S.sun(utc).lon, near = mod(lon - 315, 30), target = lon + (dir > 0 ? 30 - near : -near);
    let t = utc + (target - lon) / 360 * YEAR;
    for (let i = 0; i < 8; i++) t += (mod(target - S.sun(t).lon + 180, 360) - 180) / 360 * YEAR;
    return t;
  }
  // sex: 'm' | 'f'. 3일 = 1년
  function decades(r, sex) {
    const [y, m] = r.pillars, fwd = (y.s % 2 === 0) === (sex === 'm'), t = term(r.utc, fwd ? 1 : -1);
    const age = Math.abs(t - r.utc) / DAY / 3, num = Math.max(1, Math.round(age));
    return { fwd, age, num, term: t, list: Array.from({ length: 10 }, (_, i) => { const k = fwd ? i + 1 : -i - 1;
      return { s: mod(m.s + k, 10), b: mod(m.b + k, 12), age: num + i * 10, start: r.utc + (age + i * 10) * YEAR }; }) };
  }
  const EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  // 격국: 월지 지장간 가운데 천간에 드러난 글자(정기 > 중기 > 여기), 없으면 정기
  function frame(P) {
    const d = P[2].s, h = [...HIDE[P[1].b]].reverse(), up = [P[0], P[1], P[3]].filter(Boolean).map(p => p.s);
    const seen = h.filter(x => up.includes(x)), pick = [seen, h].flat(), s = pick.find(x => god(d, x) > 1 || x === h[0]), g = god(d, s);
    const st = stage(d, P[1].b), name = g > 1 ? GODS[g] + '격' : st === 3 ? '건록격' : st === 4 && d % 2 === 0 ? '양인격' : '월겁격';
    return { name, g, s, out: up.includes(s) };
  }
  return { ALL, hyeong, frame, ST, BR, HIDE, GODS, STAGES, S12, EL, god, godB, main, stage, sal12, voids, stars, relations, decades, term, relB, relS };
})();
if (typeof module !== 'undefined') module.exports = Fate;
