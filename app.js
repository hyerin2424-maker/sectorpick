(() => {
'use strict';

/* ---------- 기본 설정 ---------- */
const IDX = {
  kospi:  { label: '코스피 200', region: '한국', c: '#FF6F61', soft: '#FFECE9' },
  kosdaq: { label: '코스닥 150', region: '한국', c: '#12B394', soft: '#DDF6EF' },
  nasdaq: { label: '나스닥 100', region: '미국', c: '#7C5CF5', soft: '#EEE9FF' },
  sp:     { label: 'S&P 500',   region: '미국', c: '#2B8CF0', soft: '#E2F0FF' },
};
const ORDER = ['kospi', 'kosdaq', 'nasdaq', 'sp'];
const RANGES = [['30', '상위 30'], ['100', '상위 100'], ['all', '전체']];
const N = 10; // 한 판 = 10개

/* ---------- 데이터 ---------- */
function splitKeys(s) { // '·' 기준으로 나누되 괄호 안은 유지
  const out = []; let cur = '', d = 0;
  for (const ch of s) {
    if (ch === '(') d++;
    if (ch === ')') d = Math.max(0, d - 1);
    if (ch === '·' && d === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}
const ALL = window.STOCK_DATA.rows.map(([idx, rank, name, ticker, sectors, biz, memo]) => {
  const secs = sectors.map(s => {
    if (s !== '기타') return s;
    const m = memo.match(/^([^,]+?) 섹터/);
    return m ? '기타(' + m[1].replace(/\(.*\)/, '').trim() + ')' : s;
  });
  return { idx, rank, name, ticker, sectors: secs, biz, memo, keys: splitKeys(biz), id: ticker || name };
});
const IN = {}; // id -> 포함된 지수 목록
ALL.forEach(c => { (IN[c.id] = IN[c.id] || []).push(c.idx); });
const SECTORS = {}; // 지수별 섹터 목록 (보기용)
ORDER.forEach(k => {
  SECTORS[k] = [...new Set(ALL.filter(c => c.idx === k).flatMap(c => c.sectors))];
});

/* ---------- 저장 ---------- */
const KEY = 'stocksnack-v1';
let S = { known: {}, idx: 'kospi', range: '30', days: {}, level: 'normal' };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dkey(new Date());
function bump() { const t = today(); S.days[t] = (S.days[t] || 0) + 1; save(); }
function streak() {
  let n = 0; const d = new Date();
  if (!S.days[dkey(d)]) d.setDate(d.getDate() - 1);
  while (S.days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- 도우미 ---------- */
const $app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const byIdx = k => ALL.filter(c => c.idx === k).sort((a, b) => a.rank - b.rank);
function pool() {
  const list = byIdx(S.idx);
  return S.range === 'all' ? list : list.slice(0, +S.range);
}
function theme(k) {
  document.documentElement.style.setProperty('--c', IDX[k].c);
  document.documentElement.style.setProperty('--soft', IDX[k].soft);
}
const tick = c => c.ticker ? `<span class="ticker">${esc(c.ticker)}</span>` : '';
const secChips = c => c.sectors.map(s => `<span class="chip sec">${esc(s)}</span>`).join('');
const keyChips = c => c.keys.map(s => `<span class="chip key">${esc(s)}</span>`).join('');
function alsoText(c) {
  const others = (IN[c.id] || []).filter(k => k !== c.idx).map(k => IDX[k].label);
  return others.length ? `${others.join(', ')}에도 들어 있어요` : '';
}
function miniCard(c, open = true) {
  return `<div class="mini">
    <div><b>${esc(c.name)}</b>${tick(c)}</div>
    <div class="chips">${secChips(c)}</div>
    ${open ? `<p>${esc(c.biz)}</p><p class="m">${esc(c.memo)}</p>` : ''}
  </div>`;
}
const ICON = {
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="14" height="15" rx="3"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6v.6"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  pair: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
};

let view = 'home';
let sess = null;

/* ---------- 홈 ---------- */
function home() {
  view = 'home'; sess = null; theme(S.idx);
  const t = S.days[today()] || 0, st = streak();
  const tiles = ORDER.map(k => {
    const list = byIdx(k), kn = list.filter(c => S.known[c.id]).length;
    return `<button class="tile ${S.idx === k ? 'on' : ''}" data-act="idx" data-v="${k}" style="--c:${IDX[k].c};--soft:${IDX[k].soft}">
      <span class="tile-region">${IDX[k].region}</span>
      <b>${IDX[k].label}</b>
      <span class="tile-sub">${kn} / ${list.length}개 외웠어요</span>
      <span class="bar"><i style="width:${Math.round(kn / list.length * 100)}%"></i></span>
    </button>`;
  }).join('');
  const p = pool(), pk = p.filter(c => S.known[c.id]).length;
  const wrongs = Object.keys(S.wrong || {}).length;
  $app.innerHTML = `
    <div class="top">
      <div class="logo"><div class="logo-mark">픽</div><div><h1>섹터픽</h1><p>이름만 들어도 뭐 하는 회사인지 딱!</p></div></div>
      <div class="pill">오늘 <b>${t}</b>개${st > 1 ? ` · ${st}일째` : ''}</div>
    </div>
    <h2 class="sec">어떤 지수를 공부할까요?</h2>
    <div class="tiles">${tiles}</div>
    <h2 class="sec">범위 <small>큰 회사부터 차근차근</small></h2>
    <div class="seg">${RANGES.map(([v, l]) => `<button class="${S.range === v ? 'on' : ''}" data-act="range" data-v="${v}">${l}</button>`).join('')}</div>
    <h2 class="sec">퀴즈 난이도 <small>${LEVELS[S.level].desc}</small></h2>
    <div class="seg lv">${Object.keys(LEVELS).map(k => `<button class="${S.level === k ? 'on' : ''} lv-${k}" data-act="level" data-v="${k}">${LEVELS[k].label}</button>`).join('')}</div>
    <button class="big main" data-act="cards">
      <div class="ic">${ICON.cards}</div>
      <div><b>카드로 외우기</b><span>${IDX[S.idx].label} ${S.range === 'all' ? '전체' : '상위 ' + S.range}에서 ${N}장 · 외운 것 ${pk}/${p.length}</span></div>
    </button>
    <div class="row2">
      <button class="big" data-act="quiz"><div class="ic soft">${ICON.quiz}</div><div><b>퀴즈 ${N}문제</b><span>4개 중에 골라요 · ${LEVELS[S.level].label}</span></div></button>
      <button class="big" data-act="browse"><div class="ic soft">${ICON.search}</div><div><b>찾아보기</b><span>이름·섹터로 검색</span></div></button>
    </div>
    <button class="big" data-act="pairs"><div class="ic soft">${ICON.pair}</div><div><b>헷갈리는 쌍 풀기</b><span>비슷한 두 회사 중 하나 고르기${Object.keys(S.pairWrong || {}).filter(k => k.startsWith(S.idx + '|')).length ? ' · 내가 틀린 쌍 ' + Object.keys(S.pairWrong).filter(k => k.startsWith(S.idx + '|')).length + '개' : ''}</span></div></button>
    ${wrongs ? `<button class="big" data-act="review"><div class="ic soft">${ICON.redo}</div><div><b>틀린 것만 다시 보기</b><span>최근 퀴즈에서 틀린 ${wrongs}개 기업</span></div></button>` : ''}
    <div class="tip"><b>처음이라면?</b> <b>섹터</b>는 회사가 속한 산업 분야예요(반도체, 금융 같은 것). 카드 앞면에서 이름을 보고 “무슨 일을 하는 회사지?” 먼저 떠올린 다음 뒤집어 보세요.</div>
    <div class="foot">자료 기준: 코스피200·코스닥150 2026년 6월 정기변경, 나스닥100 2026년 6월, S&amp;P500 2026년 7월<br>
      공부용 자료이고 투자 추천이 아니에요 · <button data-act="reset">기록 초기화</button></div>`;
}

/* ---------- 카드 ---------- */
function startCards(list) {
  let cards = list;
  if (!cards) {
    const p = pool();
    cards = shuffle(p.filter(c => !S.known[c.id])).concat(shuffle(p.filter(c => S.known[c.id]))).slice(0, N);
  }
  sess = { type: 'cards', q: cards.slice(), i: 0, on: false, know: 0, again: 0, re: new Set(), src: list ? 'review' : 'pool' };
  cardView();
}
function cardView() {
  view = 'cards';
  const c = sess.q[sess.i], total = sess.q.length;
  theme(c.idx);
  const also = alsoText(c);
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button><div class="pill">알아요 <b>${sess.know}</b></div></div>
    <div class="prog"><div class="bar"><i style="width:${sess.i / total * 100}%"></i></div><span>${sess.i + 1} / ${total}</span></div>
    <div class="flip ${sess.on ? 'on' : ''}" data-act="flip">
      <div class="flip-in">
        <div class="face front">
          <span class="badge">${IDX[c.idx].label} · ${c.rank}위</span>
          <div class="cname">${esc(c.name)}</div>${tick(c)}
          <div class="hint">뭐 하는 회사일까요? 떠올려 보고 탭!</div>
        </div>
        <div class="face rear">
          <div class="back-name"><b>${esc(c.name)}</b>${tick(c)}</div>
          <div class="lbl">섹터</div><div class="chips">${secChips(c)}</div>
          <div class="lbl">하는 일</div><div class="chips">${keyChips(c)}</div>
          <div class="lbl">한 줄 포인트</div><div class="memo">${esc(c.memo)}</div>
          ${also ? `<div class="also">${esc(also)}</div>` : ''}
        </div>
      </div>
    </div>
    <div class="acts">
      <button class="btn ghost" data-act="again">헷갈려요</button>
      <button class="btn pri" data-act="know">알아요!</button>
    </div>`;
}
function cardNext(knew) {
  const c = sess.q[sess.i];
  if (knew) { S.known[c.id] = 1; sess.know++; if (S.wrong) delete S.wrong[c.id]; }
  else {
    delete S.known[c.id]; sess.again++;
    if (!sess.re.has(c.id)) { sess.re.add(c.id); sess.q.push(c); } // 한 번 더 보여주기
  }
  bump(); save();
  sess.i++; sess.on = false;
  if (sess.i >= sess.q.length) cardsDone(); else cardView();
}
function cardsDone() {
  view = 'done'; theme(S.idx);
  const firstTotal = sess.q.length - sess.re.size;
  const pct = Math.round(sess.know / Math.max(1, sess.q.length) * 100);
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button></div>
    <div class="result">
      <div class="score" style="--p:${pct}"><div>${sess.know}<small>장</small></div></div>
      <h3>카드 ${firstTotal}장 끝!</h3>
      <p>알아요 ${sess.know}번 · 헷갈려요 ${sess.again}번${sess.re.size ? '<br>헷갈린 카드는 한 번 더 보여드렸어요' : ''}</p>
    </div>
    <button class="btn pri full" data-act="cards">한 판 더</button>
    <button class="btn full" data-act="quiz">이번엔 퀴즈로 확인하기</button>`;
}

/* ---------- 퀴즈 ---------- */
/* ---------- 난이도 ---------- */
const LEVELS = {
  easy:   { label: '쉬움',   desc: '보기가 전혀 다른 분야 회사라서 구분하기 쉬워요' },
  normal: { label: '보통',   desc: '비슷한 분야 보기가 1개 섞여 있어요' },
  hard:   { label: '어려움', desc: '보기가 모두 비슷한 분야라서 정말 헷갈려요' },
};
if (!LEVELS[S.level]) S.level = 'normal';
// 서로 헷갈리기 쉬운 섹터 묶음 (어려움/보통에서 보기로 같이 나옴)
const RELATED = [
  ['반도체', '반도체/IT 하드웨어', 'AI인프라/데이터센터', 'IT/소프트웨어', '소프트웨어/클라우드', '소프트웨어/인터넷', '사이버보안', '빅테크/플랫폼', '기계/부품/소재'],
  ['2차전지', '화학/정유/소재', '소재/화학', '자동차', '철강/비철', '기계/부품/소재'],
  ['제약/바이오', '의료기기/미용', '헬스케어/의료기기', '화장품', '화장품/미용'],
  ['조선', '방산/우주', '방산/우주항공', '전력기기/기계', '산업재/기계', '건설/운송', '로봇', '기계/부품/소재'],
  ['금융', '지주사', '금융/핀테크'],
  ['인터넷/게임', '게임', '엔터/미디어', '미디어/게임', '미디어/통신', '엔터/레저'],
  ['유통/소비재', '음식료', '필수소비재', '임의소비재/유통', '소비재/유통', '화장품/미용', '화장품'],
  ['통신/유틸리티', '에너지/유틸리티', '유틸리티', '에너지', '전력기기/기계'],
];
const isRelated = (a, b) => RELATED.some(g => g.includes(a) && g.includes(b));
const STOP = new Set(['제조', '개발', '판매', '생산', '서비스', '시스템', '기업', '세계', '국내', '1위', '등', '및', '운영', '공급', '관련', '대표', '계열', '회사', '글로벌', '미국', '수혜', '최대']);
const tokens = c => {
  if (c._tok) return c._tok;
  c._tok = new Set((c.biz + ' ' + c.memo).split(/[\s·,()\/\-+&'"’“”]+/).map(w => w.trim()).filter(w => w.length >= 2 && !STOP.has(w)));
  return c._tok;
};
function similarity(a, b) {
  let s = 0;
  if (a.sectors.some(x => b.sectors.includes(x) && !x.startsWith('기타'))) s += 6;
  else if (a.sectors.some(x => b.sectors.some(y => isRelated(x, y)))) s += 2.5;
  const ta = tokens(a); let k = 0;
  tokens(b).forEach(w => { if (ta.has(w)) k++; });
  return s + Math.min(k, 4) * 1.5 + Math.random() * 1.2;
}
// 오답 보기 3개 고르기: 난이도에 따라 '얼마나 비슷한 회사'를 넣을지 달라져요
function distractors(c, level) {
  const cand = byIdx(c.idx).filter(o => o.id !== c.id && o.biz !== c.biz && o.name !== c.name);
  const far = cand.filter(o => !o.sectors.some(x => c.sectors.some(y => x === y || isRelated(x, y))));
  const near = cand.map(o => [similarity(c, o), o]).sort((a, b) => b[0] - a[0]).slice(0, 10).map(x => x[1]);
  const take = (list, n, used) => shuffle(list.filter(o => !used.includes(o))).slice(0, n);
  let out = [];
  if (level === 'hard') out = take(near.slice(0, 8), 3, out);
  else if (level === 'normal') { out = take(near.slice(0, 6), 1, out); }
  out = out.concat(take(far.length >= 3 ? far : cand, 3 - out.length, out));
  if (out.length < 3) out = out.concat(take(cand, 3 - out.length, out));
  return out;
}
function makeQ(c) {
  const type = pick(['sector', 'biz', 'who']);
  if (type === 'sector') {
    const ans = pick(c.sectors.filter(s => !s.startsWith('기타')).length ? c.sectors.filter(s => !s.startsWith('기타')) : c.sectors);
    const cands = SECTORS[c.idx].filter(s => !c.sectors.includes(s) && !s.startsWith('기타'));
    const rel = shuffle(cands.filter(s => isRelated(ans, s))), nonRel = shuffle(cands.filter(s => !isRelated(ans, s)));
    const lv = sess && sess.level || S.level;
    const nRel = lv === 'hard' ? 3 : lv === 'normal' ? 1 : 0;
    const wrong = rel.slice(0, nRel).concat(nonRel).concat(rel.slice(nRel)).slice(0, 3);
    const opts = shuffle([ans, ...wrong]);
    return { c, type, opts: opts.map(o => ({ t: o })), ans: opts.indexOf(ans) };
  }
  const ds = distractors(c, (sess && sess.level) || S.level);
  const all = shuffle([c, ...ds]);
  return {
    c, type, ans: all.indexOf(c),
    opts: all.map(o => type === 'biz' ? { t: o.biz } : { t: o.name, s: o.ticker }),
    items: all,
  };
}
function startQuiz(list) {
  let qs = list;
  if (!qs) {
    const p = pool();
    const unk = shuffle(p.filter(c => !S.known[c.id])), kn = shuffle(p.filter(c => S.known[c.id]));
    // 모르는 것 7 + 아는 것 3 정도로 섞기 (부족하면 채움)
    let a = unk.slice(0, 7), b = kn.slice(0, N - a.length);
    if (a.length + b.length < N) a = unk.slice(0, N - b.length);
    qs = shuffle(a.concat(b)).slice(0, N);
  }
  sess = { type: 'quiz', level: S.level, qs: [], i: 0, picked: null, score: 0, wrong: [] };
  sess.qs = qs.map(makeQ);
  quizView();
}
const QLABEL = { sector: '섹터 맞히기', biz: '하는 일 맞히기', who: '회사 맞히기' };
function quizView() {
  view = 'quiz';
  const q = sess.qs[sess.i], c = q.c, total = sess.qs.length, done = sess.picked !== null;
  theme(c.idx);
  let head;
  if (q.type === 'who') {
    head = `<span class="qtype">${QLABEL[q.type]}</span> <span class="lvl lvl-${sess.level}">${LEVELS[sess.level].label}</span>
      <div class="qbiz">${esc(c.biz)}</div>
      <div class="qtext">이 일을 하는 ${IDX[c.idx].label} 회사는?</div>`;
  } else {
    head = `<span class="qtype">${QLABEL[q.type]}</span> <span class="lvl lvl-${sess.level}">${LEVELS[sess.level].label}</span>
      <div class="cname">${esc(c.name)}</div>${tick(c)}
      <div class="qtext">${q.type === 'sector' ? '어떤 섹터에 속할까요?' : '무슨 일을 하는 회사일까요?'}</div>`;
  }
  const opts = q.opts.map((o, i) => {
    let cls = '';
    if (done) cls = i === q.ans ? 'ok' : (i === sess.picked ? 'no' : 'dim');
    return `<button class="opt ${cls}" data-act="pick" data-v="${i}" ${done ? 'disabled' : ''}>
      <span class="n">${i + 1}</span><span>${esc(o.t)}${o.s ? `<small>${esc(o.s)}</small>` : ''}</span></button>`;
  }).join('');
  let fb = '';
  if (done) {
    const ok = sess.picked === q.ans;
    fb = `<div class="fb"><div class="fb-h ${ok ? 'ok' : 'no'}">${ok ? '정답이에요!' : '아쉬워요, 이렇게 기억해요'}</div>
      ${miniCard(c).replace('class="mini"', 'class="mini" style="box-shadow:none;padding:6px 0 0;margin:0"')}</div>
      <button class="btn pri full" data-act="next">${sess.i + 1 < total ? '다음 문제' : '결과 보기'}</button>`;
  }
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button><div class="pill">맞힌 개수 <b>${sess.score}</b></div></div>
    <div class="prog"><div class="bar"><i style="width:${(sess.i + (done ? 1 : 0)) / total * 100}%"></i></div><span>${sess.i + 1} / ${total}</span></div>
    <div class="qcard">${head}</div>
    <div class="opts">${opts}</div>
    ${fb}`;
  if (done) { const n = $app.querySelector('[data-act="next"]'); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}
function quizPick(i) {
  if (sess.picked !== null) return;
  const q = sess.qs[sess.i];
  sess.picked = i;
  S.wrong = S.wrong || {};
  if (i === q.ans) { sess.score++; S.known[q.c.id] = 1; delete S.wrong[q.c.id]; }
  else {
    delete S.known[q.c.id]; S.wrong[q.c.id] = q.c.idx; sess.wrong.push(q.c);
    // 어려운 문제에서 고른 오답 회사와의 쌍을 '헷갈리는 쌍'에 자동 저장
    const wrongPick = q.items && q.items[i];
    if (wrongPick && wrongPick.id !== q.c.id) { S.pairWrong = S.pairWrong || {}; const key = q.c.idx + '|' + [q.c.id, wrongPick.id].sort().join('|'); S.pairWrong[key] = { a: q.c.id, b: wrongPick.id, idx: q.c.idx }; }
  }
  bump(); save();
  quizView();
}
function quizNext() {
  sess.i++; sess.picked = null;
  if (sess.i >= sess.qs.length) quizDone(); else quizView();
}
function quizDone() {
  view = 'done'; theme(S.idx);
  const total = sess.qs.length, sc = sess.score, pct = Math.round(sc / total * 100);
  const msg = pct === 100 ? ['완벽해요!', '이 범위는 이제 자신 있게 말할 수 있겠어요'] :
    pct >= 70 ? ['잘했어요!', '틀린 것만 한 번 더 보면 금방 다 외워요'] :
    pct >= 40 ? ['좋은 출발이에요', '카드로 한 번 보고 다시 풀어 보세요'] : ['이제 시작이에요', '카드로 먼저 외우고 오면 훨씬 쉬워요'];
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button></div>
    <div class="result">
      <div class="score" style="--p:${pct}"><div>${sc}<small>/${total}</small></div></div>
      <h3>${msg[0]}</h3><p>${msg[1]}</p><p style="margin-top:6px;font-size:12.5px">이번 난이도: <span class="lvl lvl-${sess.level}">${LEVELS[sess.level].label}</span></p>
    </div>
    ${pct >= 80 && sess.level !== 'hard' ? `<button class="btn pri full" data-act="qlevel" data-v="${sess.level === 'easy' ? 'normal' : 'hard'}">잘하셨어요! ${LEVELS[sess.level === 'easy' ? 'normal' : 'hard'].label}으로 올려서 도전</button>` : ''}
    ${pct < 40 && sess.level !== 'easy' ? `<button class="btn full" data-act="qlevel" data-v="${sess.level === 'hard' ? 'normal' : 'easy'}">${LEVELS[sess.level === 'hard' ? 'normal' : 'easy'].label}으로 낮춰서 다시</button>` : ''}
    ${sess.wrong.length ? `<button class="btn pri full" data-act="wrongcards">틀린 ${sess.wrong.length}개 카드로 복습</button>` : ''}
    <button class="btn ${sess.wrong.length ? '' : 'pri'} full" data-act="quiz">새 문제 풀기</button>
    ${sess.wrong.length ? `<h2 class="sec">틀린 기업</h2>${sess.wrong.map(c => miniCard(c)).join('')}` : ''}`;
}

/* ---------- 헷갈리는 쌍 ---------- */
const CURATED = [
  ['삼성전자','SK하이닉스'],['LG에너지솔루션','삼성SDI'],['삼성바이오로직스','셀트리온'],['현대차','기아'],['KB금융','신한지주'],['하나금융지주','우리금융지주'],
  ['한화에어로스페이스','LIG넥스원'],['한화에어로스페이스','현대로템'],['한화오션','HD현대중공업'],['삼성중공업','한화오션'],['HD한국조선해양','HD현대'],['NAVER','카카오'],['엔씨소프트','넷마블'],['크래프톤','시프트업'],
  ['삼성화재','DB손해보험'],['삼성생명','한화생명'],['현대모비스','HL만도'],['한온시스템','한국타이어앤테크놀로지'],['LG화학','SK이노베이션'],['포스코퓨처엠','엘앤에프'],
  ['삼성물산','SK'],['LG','SK'],['아모레퍼시픽','LG생활건강'],['코스맥스','한국콜마'],['농심','삼양식품'],['이마트','롯데쇼핑'],['GS리테일','BGF리테일'],['강원랜드','파라다이스'],['제일기획','이노션'],
  ['SK텔레콤','KT'],['KT','LG유플러스'],['HD현대일렉트릭','효성중공업'],['LS ELECTRIC','산일전기'],['대한전선','LS'],['대한항공','HMM'],['한미반도체','SK하이닉스'],['삼성전기','LG이노텍'],['HD현대마린솔루션','HD현대마린엔진'],
  ['두산','두산에너빌리티'],['CJ','CJ제일당'],['한국전력','한국가스공사'],['카카오뱅크','카카오페이'],['고려아연','영풍'],['현대글로비스','CJ대한통운'],['롯데웰푸드','오리온'],['한화솔루션','OCI'],
  ['알테오젠','펩트론'],['에코프로','에코프로비엠'],['JYP Ent.','에스엠'],['에스엠','와이지엔터테인먼트'],['원익IPS','주성엔지니어링'],['리노공업','ISC'],['동진쎄미켐','솔브레인'],['티씨케이','원익QnC'],
  ['하나머티리얼즈','월덱스'],['엔켐','천보'],['씨아이에스','피엔티'],['레인보우로보틱스','로보티즈'],['휴젤','클래시스'],['실리콘투','코스메카코리아'],['위메이드','컴투스'],['카카오게임즈','데브시스터즈'],
  ['펄어비스','네오위즈'],['루닛','뷰노'],['HLB','HLB생명과학'],['셀트리온제약','삼천당제약'],['보로노이','오스코텍'],['파크시스템스','고영'],['피에스케이','피에스케이홀딩스'],['유진테크','원익IPS'],
  ['엔비디아','AMD'],['엔비디아','브로드컴'],['비자','마스터카드'],['코카콜라','펩시코'],['시놉시스','케이던스 디자인'],['씨게이트','웨스턴 디지털'],['웨스턴디지털','샌디스크'],['마이크론','샌디스크'],
  ['어플라이드 머티어리얼즈','램리서치'],['램리서치','KLA'],['퀘컴','브로드컴'],['아날로그 디바이시스','텍사스 인스트루먼트'],['인텔','AMD'],['ASML','어플라이드 머티어리얼즈'],
  ['JP모건 체이스','뱅크오브아메리카'],['골드만삭스','모건스탠리'],['월마트','코스트코'],['엑슨모빌','셰브론'],['팔로알토 네트웍스','크라우드스트라이크'],['크라우드스트라이크','포티넷'],
  ['넷플릭스','월트디즈니'],['알파벳(구글)','메타 플랫폼스'],['마이크로소프트','오라클'],['AT&T','버라이즈'],['T-모바일 US','버라이즈'],['암젠','길리어드 사이언스'],['화이자','머크'],['애브비','존슨앤드존슨'],
  ['유니언 퍼시픽','CSX'],['부킹홀딩스','에어비앤비'],['우버','도어대시'],['어도비','오토데스크'],['세일즈포스','워크데이'],['인튜이트','ADP'],['맥도날드','스타벅스'],['팩카','디어(존디어)'],
  ['블랙록','블랙스톤'],['캐터필러','디어(존디어)'],['허니웰','허니웰 에어로스페이스'],['GE 에어로스페이스','GE 버노바'],['GE 헬스케어','GE 버노바'],['GE 에어로스페이스','GE 헬스케어'],['인튜이티브 서지컷','덱스컴'],['아마존','쇼피파이'],['컴캐스트','월트디즈니'],
  ['일라이릴리','암젠'],['테라다인','KLA'],['마벨 테크놀로지','브로드컴'],['로켓랩','스페이스X'],['네비우스 그룹','코어위브'],['팔란티어','데이터독'],['넥스트에라 에너지','엑셀 에너지'],['엑셀론','아메리칸 일렉트릭 파워'],
  ['로우스(Lowe\'s)','로우스(Loews)'],['홈디포','로우스(Lowe\'s)'],
];
const FUZZ_NAME = s => s.replace(/\s+/g, '');
let _pairCache = {};
function pairsFor(idx) {
  if (_pairCache[idx]) return _pairCache[idx];
  const list = byIdx(idx);
  const byName = {}; list.forEach(c => { byName[FUZZ_NAME(c.name)] = c; });
  const seen = new Set(), out = [];
  const add = (a, b, src) => {
    if (!a || !b || a.id === b.id || a.biz === b.biz) return;
    const key = idx + '|' + [a.id, b.id].sort().join('|');
    if (seen.has(key)) return; seen.add(key);
    out.push({ key, a, b, src });
  };
  CURATED.forEach(([x, y]) => add(byName[FUZZ_NAME(x)], byName[FUZZ_NAME(y)], 'cur'));
  // 자동: 각 회사와 가장 비슷한 회사(확정적 계산)
  list.forEach(c => {
    let best = null, bs = 0; const ta = tokens(c);
    list.forEach(o => {
      if (o === c) return;
      let s = 0; if (o.sectors.some(x => c.sectors.includes(x) && !x.startsWith('기타'))) s += 6;
      let k = 0; tokens(o).forEach(w => { if (ta.has(w)) k++; });
      s += Math.min(k, 4) * 1.5; s -= Math.abs(o.rank - c.rank) / 400;
      if (s > bs) { bs = s; best = o; }
    });
    if (bs >= 8) add(c, best, 'auto');
  });
  return (_pairCache[idx] = out);
}
const mask = (t, ...cs) => { let r = t; cs.forEach(c => { [c.name, c.ticker].filter(x => x && x.length > 1).forEach(n => { r = r.split(n).join('○○'); }); }); return r; };
function startPairs(only) {
  let chosen;
  if (only) chosen = only;
  else {
    const p = new Set(pool().map(c => c.id));
    const all = pairsFor(S.idx).filter(x => p.has(x.a.id) || p.has(x.b.id));
    const wrongKeys = S.pairWrong || {};
    const w = shuffle(all.filter(x => wrongKeys[x.key])).slice(0, 5);
    const used = new Set(w.map(x => x.key));
    const cur = shuffle(all.filter(x => x.src === 'cur' && !used.has(x.key)));
    const auto = shuffle(all.filter(x => x.src === 'auto' && !used.has(x.key)));
    chosen = shuffle(w.concat(cur.slice(0, N - w.length)).concat(auto)).slice(0, N);
    if (chosen.length < N) chosen = chosen.concat(shuffle(pairsFor(S.idx).filter(x => !chosen.includes(x))).slice(0, N - chosen.length));
  }
  if (!chosen.length) { alert('이 지수에는 헷갈리는 쌍이 아직 없어요. 다른 지수를 골라 보세요.'); return; }
  sess = { type: 'pair', i: 0, picked: null, score: 0, wrong: [], qs: chosen.map(pr => {
    const mode = Math.random() < 0.5 ? 'who' : 'desc';
    const target = Math.random() < 0.5 ? pr.a : pr.b, other = target === pr.a ? pr.b : pr.a;
    const opts = shuffle([target, other]);
    return { pr, mode, target, other, opts, ans: opts.indexOf(target) };
  }) };
  pairView();
}
function pairView() {
  view = 'pair';
  const q = sess.qs[sess.i], total = sess.qs.length, done = sess.picked !== null;
  theme(S.idx);
  const { target, other } = q;
  let head, opts;
  if (q.mode === 'who') {
    head = `<span class="qtype">헷갈리는 쌍</span>
      <div class="qbiz">${esc(mask(target.biz, target, other))}</div>
      <div class="qtext">${esc(mask(target.memo, target, other))}</div>
      <div class="qtext" style="margin-top:10px;font-size:14px">이 설명은 둘 중 어느 회사?</div>`;
    opts = q.opts.map(o => ({ t: o.name, s: o.ticker }));
  } else {
    head = `<span class="qtype">헷갈리는 쌍</span>
      <div class="cname">${esc(target.name)}</div>${tick(target)}
      <div class="qtext">이 회사의 설명은 둘 중 어느 쪽?</div>`;
    opts = q.opts.map(o => ({ t: mask(o.biz, target, other), s: mask(o.memo, target, other) }));
  }
  const optHtml = opts.map((o, i) => {
    let cls = '';
    if (done) cls = i === q.ans ? 'ok' : (i === sess.picked ? 'no' : 'dim');
    return `<button class="opt ${cls}" data-act="ppick" data-v="${i}" ${done ? 'disabled' : ''}><span class="n">${i + 1}</span><span>${esc(o.t)}${o.s ? `<small>${esc(o.s)}</small>` : ''}</span></button>`;
  }).join('');
  let fb = '';
  if (done) {
    const ok = sess.picked === q.ans;
    const card = (c, good) => `<div class="mini ${good ? 'good' : ''}" style="margin-top:8px"><div><b>${esc(c.name)}</b>${tick(c)}</div><div class="chips">${secChips(c)}</div><p>${esc(c.biz)}</p><p class="m">${esc(c.memo)}</p></div>`;
    fb = `<div class="fb"><div class="fb-h ${ok ? 'ok' : 'no'}">${ok ? '정답이에요!' : '헷갈리셨죠? 둘의 차이를 기억해요'}</div>${card(target, true)}${card(other, false)}</div>
      <button class="btn pri full" data-act="pnext">${sess.i + 1 < total ? '다음 문제' : '결과 보기'}</button>`;
  }
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button><div class="pill">맞힌 개수 <b>${sess.score}</b></div></div>
    <div class="prog"><div class="bar"><i style="width:${(sess.i + (done ? 1 : 0)) / total * 100}%"></i></div><span>${sess.i + 1} / ${total}</span></div>
    <div class="qcard">${head}</div>
    <div class="opts">${optHtml}</div>
    ${fb}`;
  if (done) { const n = $app.querySelector('[data-act="pnext"]'); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}
function pairPick(i) {
  if (sess.picked !== null) return;
  const q = sess.qs[sess.i];
  sess.picked = i; S.pairWrong = S.pairWrong || {};
  if (i === q.ans) { sess.score++; delete S.pairWrong[q.pr.key]; }
  else { S.pairWrong[q.pr.key] = { a: q.pr.a.id, b: q.pr.b.id, idx: q.pr.a.idx }; sess.wrong.push(q.pr); }
  bump(); save(); pairView();
}
function pairNext() {
  sess.i++; sess.picked = null;
  if (sess.i >= sess.qs.length) pairDone(); else pairView();
}
function pairDone() {
  view = 'done'; theme(S.idx);
  const total = sess.qs.length, sc = sess.score, pct = Math.round(sc / total * 100);
  const msg = pct === 100 ? ['둘 다 완벽하게 구분했어요!', '비슷한 회사도 이제 헷갈리지 않겠네요'] : pct >= 60 ? ['좋아요!', '틀린 쌍만 다시 하면 금방 구분돼요'] : ['여기가 진짜 헷갈리는 부분이에요', '같은 쌍은 내일도 다시 나와요'];
  const rows = sess.wrong.map(pr => `<div class="mini"><b>${esc(pr.a.name)}</b> <span class="ticker">vs</span> <b>${esc(pr.b.name)}</b><p><b style="font-size:13.5px">${esc(pr.a.name)}</b> ${esc(pr.a.biz)}</p><p><b style="font-size:13.5px">${esc(pr.b.name)}</b> ${esc(pr.b.biz)}</p></div>`).join('');
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button></div>
    <div class="result"><div class="score" style="--p:${pct}"><div>${sc}<small>/${total}</small></div></div><h3>${msg[0]}</h3><p>${msg[1]}</p></div>
    ${sess.wrong.length ? `<button class="btn pri full" data-act="pwrong">틀린 ${sess.wrong.length}쌍 다시 풀기</button>` : ''}
    <button class="btn ${sess.wrong.length ? '' : 'pri'} full" data-act="pairs">새 문제 풀기</button>
    ${sess.wrong.length ? `<h2 class="sec">틀린 쌍</h2>${rows}` : ''}`;
}

/* ---------- 찾아보기 ---------- */
let br = { q: '', idx: 'kospi', sec: '' };
function browse() {
  view = 'browse'; br.idx = S.idx; br.sec = ''; theme(br.idx);
  $app.innerHTML = `
    <div class="top"><button class="back" data-act="home">‹ 처음으로</button><div class="pill">기업 찾아보기</div></div>
    <input class="search" id="q" type="search" placeholder="회사 이름, 티커, 키워드 (예: HBM, 배터리)" value="${esc(br.q)}" autocomplete="off">
    <div class="hscroll" id="idxchips"></div>
    <div class="hscroll" id="secchips" style="padding-top:2px"></div>
    <div class="count" id="cnt"></div>
    <div id="list"></div>`;
  document.getElementById('q').addEventListener('input', e => { br.q = e.target.value; browseList(); });
  browseList();
}
function browseList() {
  theme(br.idx);
  document.getElementById('idxchips').innerHTML = ORDER.map(k =>
    `<button class="fchip ${br.idx === k ? 'on' : ''}" data-act="bidx" data-v="${k}">${IDX[k].label}</button>`).join('');
  document.getElementById('secchips').innerHTML = ['', ...SECTORS[br.idx]].map(s =>
    `<button class="fchip ${br.sec === s ? 'on' : ''}" data-act="bsec" data-v="${esc(s)}">${s ? esc(s) : '모든 섹터'}</button>`).join('');
  const q = br.q.trim().toLowerCase();
  const list = byIdx(br.idx).filter(c => (!br.sec || c.sectors.includes(br.sec)) &&
    (!q || (c.name + ' ' + c.ticker + ' ' + c.biz + ' ' + c.memo + ' ' + c.sectors.join(' ')).toLowerCase().includes(q)));
  document.getElementById('cnt').textContent = `${list.length}개 기업 · 누르면 자세히 보여요`;
  document.getElementById('list').innerHTML = list.length ? list.map(c => `
    <button class="mini item" data-act="toggle">
      <div><span class="rk">${c.rank}</span><b>${esc(c.name)}</b>${tick(c)}${S.known[c.id] ? '<span class="kn">외움</span>' : ''}</div>
      <div class="chips">${secChips(c)}</div>
      <p>${esc(c.biz)}</p>
      <div class="more"><p class="m">${esc(c.memo)}</p>${alsoText(c) ? `<p class="m">${esc(alsoText(c))}</p>` : ''}</div>
    </button>`).join('') : '<div class="empty">찾는 기업이 없어요</div>';
}

/* ---------- 이벤트 ---------- */
$app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  switch (a) {
    case 'home': home(); break;
    case 'idx': S.idx = v; save(); home(); break;
    case 'range': S.range = v; save(); home(); break;
    case 'level': S.level = v; save(); home(); break;
    case 'qlevel': S.level = v; save(); startQuiz(); break;
    case 'pairs': startPairs(); break;
    case 'pwrong': startPairs(sess.wrong.slice()); break;
    case 'ppick': pairPick(+v); break;
    case 'pnext': pairNext(); break;
    case 'cards': startCards(); break;
    case 'quiz': startQuiz(); break;
    case 'browse': browse(); break;
    case 'review': {
      const ids = Object.keys(S.wrong || {});
      const list = shuffle(ids.map(id => ALL.find(c => c.id === id && c.idx === S.wrong[id]) || ALL.find(c => c.id === id)).filter(Boolean)).slice(0, N);
      if (list.length) startCards(list); break;
    }
    case 'wrongcards': startCards(sess.wrong.slice()); break;
    case 'flip': sess.on = !sess.on; el.classList.toggle('on', sess.on); break;
    case 'know': cardNext(true); break;
    case 'again': cardNext(false); break;
    case 'pick': quizPick(+v); break;
    case 'next': quizNext(); break;
    case 'bidx': br.idx = v; br.sec = ''; browseList(); break;
    case 'bsec': br.sec = v; browseList(); break;
    case 'toggle': el.classList.toggle('open'); break;
    case 'reset':
      if (confirm('외운 기록을 모두 지울까요?')) { S.known = {}; S.wrong = {}; S.days = {}; save(); home(); }
      break;
  }
});
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (view === 'cards') {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $app.querySelector('[data-act="flip"]').click(); }
    if (e.key === 'ArrowRight') cardNext(true);
    if (e.key === 'ArrowLeft') cardNext(false);
  } else if (view === 'pair') {
    if (sess.picked === null && /^[1-2]$/.test(e.key)) pairPick(+e.key - 1);
    else if (sess.picked !== null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pairNext(); }
  } else if (view === 'quiz') {
    if (sess.picked === null && /^[1-4]$/.test(e.key)) quizPick(+e.key - 1);
    else if (sess.picked !== null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); quizNext(); }
  }
});

home();
})();
