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
  if (a.sectors.some(x => b.sectors.includes(x))) s += 6;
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
  else { delete S.known[q.c.id]; S.wrong[q.c.id] = q.c.idx; sess.wrong.push(q.c); }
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
  } else if (view === 'quiz') {
    if (sess.picked === null && /^[1-4]$/.test(e.key)) quizPick(+e.key - 1);
    else if (sess.picked !== null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); quizNext(); }
  }
});

home();
})();
