/* ============================================================
   双人 NBA 选秀对决 · 游戏逻辑（本地运行，无任何网络请求）
   结构：纯规则核心（可在 Node 中冒烟测试） + DOM UI
   ============================================================ */
(function () {
  'use strict';

  var HAS_DOM = (typeof document !== 'undefined') && !!document && !!document.getElementById;
  var G = (typeof window !== 'undefined') ? window
        : (typeof globalThis !== 'undefined') ? globalThis : {};

  var PLAYERS = G.NBA_PLAYERS || [];

  /* ---------------- 常量 ---------------- */
  var COLORS = { A: { c: '#ef4444', z: '红' }, B: { c: '#3b82f6', z: '蓝' } };
  var ERA_ZH = {
    '现役': '现役球员', '2010': '10年代巨星', '2000': '00年代巨星',
    '1990': '90年代巨星', '1980': '80年代巨星', '上古': '上古传说'
  };
  var POS_FULL = { PG: '控球后卫', SG: '得分后卫', SF: '小前锋', PF: '大前锋', C: '中锋' };
  var ATTRS = [['sc', '攻'], ['df', '守'], ['pa', '传'], ['sh', '投'], ['rb', '板']];

  /* 电脑难度：easy 凭感觉、normal 算战力、hard 兼顾阵容与抢人 */
  var LEVEL_ZH = { easy: '简单', normal: '普通', hard: '困难' };
  var LEVEL_TIP = {
    easy: '简单：电脑凭感觉挑人，常会错过最佳人选。',
    normal: '普通：电脑会综合评估战力与阵容契合度。',
    hard: '困难：电脑精算化学加成，还会抢走你急需的球员。'
  };
  var AI_KEY = 'B';   /* 人机对战时，电脑固定坐蓝方 */

  var TEAM_COLOR = {
    DEN: '#0E2240', MIL: '#00471B', GSW: '#1D428A', LAL: '#552583', DAL: '#00538C',
    BOS: '#007A33', PHI: '#006BB6', OKC: '#007AC1', SAS: '#1B2C4A', PHX: '#1D1160',
    MIN: '#0C2340', IND: '#002D62', CLE: '#860038', MIA: '#98002E', ATL: '#E03A3E',
    MEM: '#5D76A9', SAC: '#5A2D81', NYK: '#F58426', NOP: '#0C2340', HOU: '#CE1141',
    CHI: '#CE1141', UTA: '#002B5C', POR: '#E03A3E', TOR: '#CE1141', DET: '#C8102E',
    ORL: '#0077C0', BKN: '#111111', WAS: '#E31837', LAC: '#C8102E', SEA: '#00653A',
    CHA: '#00788C'
  };

  /* 真实搭档/传奇组合（化学反应大项），key 为 id 字典序 "a<b" */
  var DUO = {
    'booker<durant':        { pts: 4,  label: '太阳双子星' },
    'bosh<james':           { pts: 5,  label: '热火三巨头连线' },
    'bosh<wade':            { pts: 5,  label: '热火三巨头连线' },
    'bird<mchale':          { pts: 7,  label: '绿军锋线王朝' },
    'davis<james':          { pts: 6,  label: '湖人双子星' },
    'brown<tatum':          { pts: 5,  label: '绿军双子星' },
    'cp3<harden':           { pts: 5,  label: '灯泡组合' },
    'curry<dgreen':         { pts: 6,  label: '勇士传切体系' },
    'curry<durant':         { pts: 8,  label: '汉普顿五小（死神降临）' },
    'curry<kthompson':      { pts: 9,  label: '水花兄弟' },
    'dgreen<durant':        { pts: 4,  label: '勇士体系连线' },
    'dgreen<kthompson':     { pts: 4,  label: '勇士防守反击' },
    'doncic<irving':        { pts: 5,  label: '独行侠双核' },
    'drexler<hakeem':       { pts: 7,  label: '休斯顿夺冠搭档' },
    'duncan<ginobili':      { pts: 6,  label: '马刺 GDP 连线' },
    'duncan<parker':        { pts: 6,  label: '马刺 GDP 连线' },
    'duncan<robinson':      { pts: 7,  label: '圣城双塔' },
    'durant<harden':        { pts: 5,  label: '雷霆旧友重逢' },
    'durant<westbrook':     { pts: 6,  label: '雷霆双少' },
    'gasol<kobe':           { pts: 7,  label: '紫金冠军连线' },
    'ginobili<parker':      { pts: 5,  label: '马刺妖刀跑车' },
    'gobert<mitchell':      { pts: 3,  label: '犹他爵士双星' },
    'harden<westbrook':     { pts: 5,  label: '雷霆旧友重逢' },
    'iverson<melo':         { pts: 4,  label: '丹佛双枪' },
    'irving<james':         { pts: 8,  label: '骑士夺冠搭档' },
    'james<wade':           { pts: 9,  label: '迈阿密连线' },
    'jokic<murray':         { pts: 8,  label: '掘金双核' },
    'jordan<pippen':        { pts: 10, label: '公牛王朝双子星' },
    'jordan<rodman':        { pts: 5,  label: '公牛铁三角' },
    'kareem<magic':         { pts: 9,  label: 'Showtime 湖人双核' },
    'kg<pierce':            { pts: 5,  label: '绿军三巨头' },
    'kg<rayallen':          { pts: 5,  label: '绿军三巨头' },
    'kobe<shaq':            { pts: 10, label: 'OK 组合' },
    'malone<stockton':      { pts: 9,  label: '犹他双煞' },
    'nash<stoudemire':      { pts: 7,  label: '太阳跑轰挡拆' },
    'pierce<rayallen':      { pts: 5,  label: '绿军三巨头' },
    'pippen<rodman':        { pts: 4,  label: '公牛铁三角' },
    'shaq<wade':            { pts: 8,  label: '2006 热火夺冠搭档' }
  };

  /* 打法互补型化学（按优先级取第一个命中） */
  var TAG_PAIRS = [
    { t1: '组织大师', t2: '篮下终结', pts: 5, label: '内外连线：组织者直塞终结者' },
    { t1: '组织大师', t2: '低位杀器', pts: 5, label: '内外连线：策应喂球低位杀器' },
    { t1: '组织大师', t2: '中距离大师', pts: 4, label: '挡拆中投：组织者×中投手' },
    { t1: '组织大师', t2: '三分射手', pts: 4, label: '挡拆外弹：组织者×射手拉开空间' },
    { t1: '组织大师', t2: '快攻尖兵', pts: 3, label: '一传快攻：长传发动反击' },
    { t1: '防守大闸', t2: '防守大闸', pts: 3, label: '防守联动：双大闸互通有无' },
    { t1: '三分射手', t2: '三分射手', pts: 3, label: '外线空间：多点三分互相牵制' },
    { t1: '快攻尖兵', t2: '篮板怪兽', pts: 3, label: '篮板推反击：摘板直塞快攻' }
  ];

  /* 人数类规则 */
  var COUNT_RULES = [
    { tag: '三分射手', min: 3, pts: 4,  label: '外线火力全开：3 名以上三分射手拉开空间' },
    { tag: '防守大闸', min: 2, pts: 5,  label: '防守体系：双防守大闸铸就铁桶阵' },
    { tag: '快攻尖兵', min: 2, pts: 3,  label: '转换进攻：多把快攻尖兵推速度' },
    { tag: '关键先生', min: 2, pts: 3,  label: '关键球保障：两位关键先生压阵' },
    { tag: '篮板怪兽', min: 3, pts: 4,  label: '篮板统治：三名篮板怪兽掌控内线' },
    { tag: '组织大师', min: 3, pts: -6, label: '球权冲突：持球组织者过多反而拥挤' },
    { tag: '单打得分手', min: 3, pts: -5, label: '单打过多：人人要球，分享球不足' }
  ];

  /* 复古时代套牌：全队 5 人同属一个退役年代才有回报。
     现役球员有 40+ 人，不设套牌，否则人人白拿。 */
  var ERA_SET = {
    '1980': { pts: 9,  label: '80 年代复古篮球' },
    '1990': { pts: 8,  label: '90 年代复古篮球' },
    '2000': { pts: 8,  label: '00 年代复古篮球' },
    '2010': { pts: 7,  label: '10 年代复古篮球' },
    '上古': { pts: 11, label: '上古神兽集结' }
  };

  /* 同队套牌：3 / 4 / 5 人同队，档位越高回报越大 */
  var CLUB_SET = [
    { n: 5, pts: 12, label: '王朝班底' },
    { n: 4, pts: 7,  label: '球队骨架' },
    { n: 3, pts: 4,  label: '更衣室默契' }
  ];

  var REROLL_MAX = 2;   /* 每人整局可「换一批候选」的次数 */

  /* ---------------- 工资帽 ----------------
     薪资与总评线性挂钩（总评 82 → $8，98 → $24），这是刻意的：
     线性意味着"一个 98 的巨星"和"一个 92 + 一个 86"在战力上是等价交换，
     工资帽只限制总投入，不会让选巨星本身变成亏本买卖。
     （如果薪资随总评超线性增长，巨星就会永远算不过两个中产，那是坏设计。）
     5 人薪资总和不得超过 SALARY_CAP。 */
  var SALARY_CAP = 96;
  var SALARY_BASE = 74;
  function salaryOf(p) { return p.ovr - SALARY_BASE; }

  /* ---------------- 纯工具 ---------------- */
  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function initialsOf(en) {
    var words = String(en || '').split(/[\s.'-]+/);
    var out = '';
    for (var i = 0; i < words.length && out.length < 2; i++) {
      if (words[i] && /[A-Za-z]/.test(words[i][0])) out += words[i][0];
    }
    return (out || '★').toUpperCase();
  }
  function avaColor(p) { return TEAM_COLOR[p.teams[0]] || '#334155'; }
  function eraZh(p) { return ERA_ZH[p.era] || p.era; }
  function eraShort(e) {
    if (e === '上古' || e === '现役') return e;
    return String(e).slice(2) + 's';      /* 1990 → 90s */
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function pairKey(a, b) {
    return (a.id < b.id) ? (a.id + '<' + b.id) : (b.id + '<' + a.id);
  }
  function hasTag(p, t) { return p.tags.indexOf(t) >= 0; }

  function statsLine(p) {
    var parts = [];
    for (var i = 0; i < ATTRS.length; i++) {
      parts.push(ATTRS[i][1] + p.attrs[ATTRS[i][0]]);
    }
    return parts.join(' · ');
  }
  function chipsHtml(p) {
    var h = '<span class="pos-chip">' + p.pos + '</span><span class="era-chip">' + esc(eraZh(p)) + '</span>';
    for (var i = 0; i < p.tags.length; i++) h += '<span class="tag-chip">' + p.tags[i] + '</span>';
    return h;
  }
  function shareTeam(a, b) {
    for (var i = 0; i < a.teams.length; i++)
      if (b.teams.indexOf(a.teams[i]) >= 0) return true;
    return false;
  }

  /* ---------------- 评分核心：个人 + 化学反应 ---------------- */
  function computeTeamReport(roster) {
    var rep = { individual: 0, items: [], total: 0, roster: roster };
    var i, j, k;
    if (!roster.length) return rep;
    for (i = 0; i < roster.length; i++) rep.individual += roster[i].ovr;

    function add(pts, label) {
      rep.items.push({ pts: pts, label: label });
    }

    /* 两两组合：传奇搭档 > 打法互补 > 同队渊源 */
    for (i = 0; i < roster.length; i++) {
      for (j = i + 1; j < roster.length; j++) {
        var a = roster[i], b = roster[j], duo, tp, hit = null;
        duo = DUO[pairKey(a, b)];
        if (duo) {
          add(duo.pts, a.name + '×' + b.name + ' · ' + duo.label);
          continue;
        }
        for (k = 0; k < TAG_PAIRS.length; k++) {
          tp = TAG_PAIRS[k];
          if ((hasTag(a, tp.t1) && hasTag(b, tp.t2)) || (hasTag(a, tp.t2) && hasTag(b, tp.t1))) {
            hit = tp; break;
          }
        }
        if (hit) {
          add(hit.pts, a.name + '×' + b.name + ' · ' + hit.label);
          continue;
        }
        if (shareTeam(a, b)) {
          add(2, a.name + '×' + b.name + ' · 同队渊源（队史连线）');
        }
      }
    }

    /* 标签人数规则 */
    var cnt = {}, paint = 0;
    for (i = 0; i < roster.length; i++) {
      for (j = 0; j < roster[i].tags.length; j++) {
        var t = roster[i].tags[j];
        cnt[t] = (cnt[t] || 0) + 1;
      }
      if (hasTag(roster[i], '低位杀器') || hasTag(roster[i], '篮下终结')) paint++;
    }
    for (i = 0; i < COUNT_RULES.length; i++) {
      var r = COUNT_RULES[i];
      if ((cnt[r.tag] || 0) >= r.min) add(r.pts, r.label);
    }
    if (paint >= 3) add(-4, '内线拥堵：禁区人手过多，空间被压缩');

    /* 位置均衡：阵容不足 4 人时不评判（1~3 人还没法谈"均衡"） */
    var posSet = {};
    for (i = 0; i < roster.length; i++) posSet[roster[i].pos] = 1;
    var nPos = 0; for (k in posSet) nPos++;
    if (roster.length >= 4) {
      if (nPos === 5)      add(5, '阵容均衡：五个位置齐整，攻防轮转顺畅');
      else if (nPos === 4) add(2, '阵容较灵活：覆盖四个位置');
      else                 add(-3, '位置重叠：内外线搭配失衡');
    }

    /* 复古时代套牌：满编且 5 人同代 */
    if (roster.length === 5) {
      var era0 = roster[0].era, sameEra = true;
      for (i = 1; i < roster.length; i++) if (roster[i].era !== era0) { sameEra = false; break; }
      if (sameEra && ERA_SET[era0]) {
        add(ERA_SET[era0].pts, ERA_SET[era0].label + '：五名' + (ERA_ZH[era0] || era0) + '同场竞技');
      }
    }

    /* 同队套牌：取同队人数最多的那支球队 */
    var clubCnt = {}, clubMax = 0, clubName = '';
    for (i = 0; i < roster.length; i++) {
      var cl = roster[i].club;
      clubCnt[cl] = (clubCnt[cl] || 0) + 1;
      if (clubCnt[cl] > clubMax) { clubMax = clubCnt[cl]; clubName = cl; }
    }
    for (i = 0; i < CLUB_SET.length; i++) {
      if (clubMax >= CLUB_SET[i].n) {
        add(CLUB_SET[i].pts, clubName + CLUB_SET[i].label + '：' + clubMax + ' 人同队出战');
        break;
      }
    }

    rep.total = rep.individual;
    for (i = 0; i < rep.items.length; i++) rep.total += rep.items[i].pts;
    return rep;
  }

  /* 引援复盘用：把某人从最终阵容里拿掉，球队会少多少分。
     不能用"选人当时的边际增量"——第一个人入队时阵容为空、化学为 0，
     他的数值恒等于个人总评，而后面的人天然多一块化学增量，
     结果第一个人几乎总被评为"最水一签"。改成留一法后，
     所有人都在同一套最终阵容下评估，与选人顺序无关。 */
  function leaveOneOut(roster, pid) {
    var rest = [], i;
    for (i = 0; i < roster.length; i++) {
      if (roster[i].id !== pid) rest.push(roster[i]);
    }
    return computeTeamReport(roster).total - computeTeamReport(rest).total;
  }

  /* ---------------- 实时契合：这名球员能给当前阵容带来什么 ---------------- */
  /* delta = 总战力增量（含个人总评）；chem = 其中化学反应贡献的部分 */
  function previewFit(roster, cand) {
    var out = { delta: cand.ovr, chem: 0, items: [] };
    if (!roster.length) return out;

    var base = computeTeamReport(roster);
    var next = computeTeamReport(roster.concat([cand]));
    out.delta = next.total - base.total;
    out.chem = (next.total - next.individual) - (base.total - base.individual);

    /* 逐条对比两次结算的明细，找出"因他而新增/消失"的条目 */
    var bCnt = {}, bPts = {}, i, lb;
    for (i = 0; i < base.items.length; i++) {
      lb = base.items[i].label;
      bCnt[lb] = (bCnt[lb] || 0) + 1;
      bPts[lb] = base.items[i].pts;
    }
    var nCnt = {};
    for (i = 0; i < next.items.length; i++) {
      lb = next.items[i].label;
      nCnt[lb] = (nCnt[lb] || 0) + 1;
    }
    for (i = 0; i < next.items.length; i++) {
      if (!bCnt[next.items[i].label]) {
        out.items.push({ pts: next.items[i].pts, label: next.items[i].label });
      }
    }
    for (lb in bCnt) {
      if (!nCnt[lb] && bPts[lb] < 0) {
        /* 原本的扣分项消失了，算利好 */
        out.items.push({ pts: -bPts[lb], label: '解除 ' + lb.split('：')[0] });
      }
    }

    /* 同类化学合并成一条（同一打法互补可能命中多对，避免刷屏） */
    var g = {}, key, short, merged = [];
    for (i = 0; i < out.items.length; i++) {
      short = shortReason(out.items[i].label);
      if (!g[short]) { g[short] = { pts: 0, label: short }; merged.push(g[short]); }
      g[short].pts += out.items[i].pts;
    }
    for (i = merged.length - 1; i >= 0; i--) if (!merged[i].pts) merged.splice(i, 1);
    merged.sort(function (a, b) { return Math.abs(b.pts) - Math.abs(a.pts); });
    out.items = merged;
    return out;
  }

  /* ---------------- 阵容称号 ---------------- */
  function teamTitle(rep) {
    var r = rep.roster;
    if (!r.length) return { name: '空阵容', desc: '还没有签下任何球员' };
    var i, cnt = {}, posCnt = {}, era0 = r[0].era, sameEra = true, sum = 0;
    for (i = 0; i < r.length; i++) {
      var p = r[i];
      sum += p.ovr;
      posCnt[p.pos] = (posCnt[p.pos] || 0) + 1;
      if (p.era !== era0) sameEra = false;
      for (var j = 0; j < p.tags.length; j++) cnt[p.tags[j]] = (cnt[p.tags[j]] || 0) + 1;
    }
    var avg = sum / r.length;

    if (r.length === 5 && sameEra && ERA_SET[era0]) {
      return { name: ERA_SET[era0].label, desc: '五名球员全部来自' + (ERA_ZH[era0] || era0) + '，年代套牌吃满' };
    }
    if (r.length === 5 && avg >= 93) {
      return { name: '银河战舰', desc: '人均总评 ' + avg.toFixed(1) + '，星光直接压死对手' };
    }
    if ((cnt['防守大闸'] || 0) >= 3) {
      return { name: '铁桶阵', desc: (cnt['防守大闸']) + ' 名防守大闸，对手每一分都要掉层皮' };
    }
    if ((cnt['三分射手'] || 0) >= 3) {
      return { name: '跑轰大队', desc: (cnt['三分射手']) + ' 名三分射手，空间拉开就是一通乱射' };
    }
    if ((cnt['单打得分手'] || 0) >= 3) {
      return { name: '单打大队', desc: '人人都能自己解决进攻，但球只有一个' };
    }
    if ((posCnt['C'] || 0) >= 2 && (posCnt['PF'] || 0) >= 1) {
      return { name: '双塔阵容', desc: '两名中锋坐镇禁区，篮板与护框管够' };
    }
    if ((cnt['组织大师'] || 0) >= 2 && ((cnt['低位杀器'] || 0) + (cnt['篮下终结'] || 0)) >= 2) {
      return { name: '内外双核', desc: '外有组织核心，内线有终结点，挡拆喂饼流' };
    }
    var nPos = 0; for (var kk in posCnt) nPos++;
    if (r.length === 5 && nPos === 5) {
      return { name: '全能均衡', desc: '五个位置一人一个，攻防轮转没有短板' };
    }
    return { name: '均衡之师', desc: '没有极端短板，靠整体化学反应取胜' };
  }

  /* ---------------- 状态 ---------------- */
  var state = {
    mode: 'ai',            /* 'ai' 人机 | 'pvp' 双人 */
    aiLevel: 'normal',
    names: { A: '红方', B: '电脑' },
    roster: { A: [], B: [] },
    pool: [], shownIds: null, pickedIds: null,
    round: 0, roundsUsed: 0,
    order: [], actor: null, acted: { A: false, B: false },
    candidates: [], roundTaken: null, pending: null,
    lastPick: null, done: false, timer: null,
    aiThink: false, aiTimer: null, aiTimer2: null,
    log: { A: [], B: [] },                       /* 每次选人的边际战力，用于赛后复盘 */
    rerolls: { A: REROLL_MAX, B: REROLL_MAX },   /* 剩余「换一批」次数 */
    gen: 0, settings: null
  };

  function isAI(k) { return state.mode === 'ai' && k === AI_KEY; }

  /* 统一清理：所有延时都挂在 state 上，退出/重开时一次清空 */
  function clearTimers() {
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    if (state.aiTimer) { clearTimeout(state.aiTimer); state.aiTimer = null; }
    if (state.aiTimer2) { clearTimeout(state.aiTimer2); state.aiTimer2 = null; }
    state.aiThink = false;
  }

  function byId(id) {
    for (var i = 0; i < PLAYERS.length; i++) if (PLAYERS[i].id === id) return PLAYERS[i];
    return null;
  }
  function activeKeys() {
    var out = [];
    if (state.roster.A.length < 5) out.push('A');
    if (state.roster.B.length < 5) out.push('B');
    return out;
  }
  function full(k) { return state.roster[k].length >= 5; }
  function sumOvr(k) {
    var s = 0, i;
    for (i = 0; i < state.roster[k].length; i++) s += state.roster[k][i].ovr;
    return s;
  }

  /* ---------------- 薪资核算 ---------------- */
  function spentOf(k) {
    var s = 0, i, r = state.roster[k];
    for (i = 0; i < r.length; i++) s += salaryOf(r[i]);
    return s;
  }
  function slotsOf(k) { return 5 - state.roster[k].length; }

  /* 兜底底薪：整局最多只会被选走 10 人，所以"全联盟第 11 便宜"的薪资一定还有人拿得到。
     用它做每个空位的保底预留 —— 无论对手抢走多少底薪球员，都不会出现"最后一人签不起"的死锁。
     这张表是静态的，因此不受对手选人顺序影响。 */
  var SALARY_FLOOR = (function () {
    var arr = [], i;
    for (i = 0; i < PLAYERS.length; i++) arr.push(PLAYERS[i].ovr - SALARY_BASE);
    if (!arr.length) return [0, 0, 0, 0, 0, 0];
    arr.sort(function (a, b) { return a - b; });
    var out = [0], s = 0;
    for (i = 0; i < 5; i++) {
      s += arr[Math.min(10 + i, arr.length - 1)];
      out.push(s);
    }
    return out;
  })();

  /* 后面还要签的人，最少要花多少 */
  function reserveOf(k) {
    var need = slotsOf(k) - 1;
    if (need <= 0) return 0;
    return SALARY_FLOOR[need] || 0;
  }

  function capInfo(k) {
    var spent = spentOf(k);
    var left = SALARY_CAP - spent;
    var reserve = reserveOf(k);
    return {
      cap: SALARY_CAP,
      spent: spent,
      left: left,
      slots: slotsOf(k),
      reserve: reserve,
      maxSalary: left - reserve        /* 这一签最多能花的薪资 */
    };
  }
  function canAfford(k, p, ci) { return salaryOf(p) <= (ci || capInfo(k)).maxSalary; }

  function newGame(opt) {
    opt = opt || {};
    var mode = (opt.mode === 'pvp') ? 'pvp' : 'ai';
    var lv = LEVEL_ZH[opt.aiLevel] ? opt.aiLevel : 'normal';
    var nmA = (opt.names && opt.names.A) || '红方';
    var nmB = (opt.names && opt.names.B) || '蓝方';

    clearTimers();
    state.gen++;

    state.mode = mode;
    state.aiLevel = lv;
    state.names = { A: nmA, B: (mode === 'ai') ? '电脑' : nmB };
    state.settings = { mode: mode, aiLevel: lv, names: { A: nmA, B: nmB } };
    state.roster = { A: [], B: [] };
    state.log = { A: [], B: [] };
    state.rerolls = { A: REROLL_MAX, B: REROLL_MAX };
    state.pool = shuffle(PLAYERS);
    state.shownIds = {};
    state.pickedIds = {};
    state.round = 0;
    state.actor = null;
    state.pending = null;
    state.lastPick = null;
    state.done = false;
    state.aiThink = false;
    startRound();
  }

  function startRound() {
    clearTimers();
    /* 兜底：正常 5 轮必满编，出现任何异常也不允许无限轮次 */
    if (state.round >= 16) {
      state.done = true;
      state.actor = null;
      renderAll();
      state.timer = setTimeout(showResult, 600);
      return;
    }
    state.round++;
    state.roundsUsed = state.round;
    state.acted = { A: false, B: false };
    state.pending = null;
    state.candidates = drawCandidates();
    state.order = shuffle(activeKeys());
    advance();
  }

  function drawCandidates(excludeIds) {
    var ex = excludeIds || {};
    var unseen = state.pool.filter(function (p) {
      return !state.pickedIds[p.id] && !state.shownIds[p.id] && !ex[p.id];
    });
    if (unseen.length < 6) {
      unseen = state.pool.filter(function (p) {
        return !state.pickedIds[p.id] && !ex[p.id];
      });
    }
    var six = shuffle(unseen).slice(0, 6);
    for (var i = 0; i < six.length; i++) state.shownIds[six[i].id] = 1;
    state.roundTaken = {};
    return six;
  }

  /* 薪资空间告急时，手上这 6 张牌可能全都买不起。
     这时只把"买得起的人"摆上桌，保证永远有得选（数学上必然至少存在一名可负担球员）。 */
  function ensureAffordable(k) {
    if (!k || full(k)) return;
    var ci = capInfo(k), i, ok = false;
    for (i = 0; i < state.candidates.length; i++) {
      if (salaryOf(state.candidates[i]) <= ci.maxSalary) { ok = true; break; }
    }
    if (ok) return;

    var cheap = [];
    for (i = 0; i < state.pool.length; i++) {
      var p = state.pool[i];
      if (state.pickedIds[p.id]) continue;
      if (salaryOf(p) > ci.maxSalary) continue;
      cheap.push(p);
    }
    if (!cheap.length) return;                 /* 理论上不会发生 */
    cheap.sort(function (a, b) { return salaryOf(a) - salaryOf(b); });
    cheap = cheap.slice(0, 6);
    for (i = 0; i < cheap.length; i++) state.shownIds[cheap[i].id] = 1;
    state.candidates = cheap;
    state.roundTaken = {};
    state.pending = null;
    toast('💸 薪资空间只够底薪了，候选已换成买得起的球员');
  }

  /* 在当前轮内推进到下一位未操作且未满员的玩家 */
  function advance() {
    var i, k, next = null;
    for (i = 0; i < state.order.length; i++) {
      k = state.order[i];
      if (!state.acted[k] && !full(k)) { next = k; break; }
    }
    if (next) {
      state.actor = next;
      state.pending = null;
      ensureAffordable(next);
      scheduleAI();
      renderAll();
    } else {
      endRound();
    }
  }

  /* 兜底：确实无人可选时（候选池见底）才放弃本回合 */
  function passTurn() {
    if (!state.actor || state.acted[state.actor]) return;
    var k = state.actor;
    state.acted[k] = true;
    state.pending = null;
    state.aiThink = false;
    advance();
  }

  /* 换一批候选：把当前 6 人作废，重抽一批，不消耗本回合选人机会 */
  function doReroll() {
    var k = state.actor;
    if (!k || state.done || state.acted[k] || full(k) || isAI(k)) return;
    if (state.rerolls[k] <= 0) { toast('「换一批」次数已用完'); return; }

    var fresh = drawCandidates((function () {
      var ex = {};
      for (var i = 0; i < state.candidates.length; i++) ex[state.candidates[i].id] = 1;
      return ex;
    })());
    if (!fresh.length) { toast('候选池已见底，换不出新人了'); return; }

    state.rerolls[k]--;
    state.candidates = fresh;
    state.pending = null;
    ensureAffordable(k);
    toast(esc(state.names[k]) + ' 换了一批候选 · 还剩 <b>' + state.rerolls[k] + '</b> 次');
    renderAll();
  }

  function doConfirm() {
    var cd = state.pending, k = state.actor;
    if (!cd || !k || state.acted[k] || full(k)) return;
    if (!canAfford(k, cd)) {
      toast('💸 薪资空间不够，签不下 ' + esc(cd.name));
      return;
    }
    var gain = previewFit(state.roster[k], cd).delta;
    state.acted[k] = true;
    state.aiThink = false;
    state.pickedIds[cd.id] = 1;
    state.roundTaken[cd.id] = 1;
    state.roster[k].push(cd);
    state.log[k].push({ id: cd.id, name: cd.name, gain: gain, round: state.round, salary: salaryOf(cd) });
    state.candidates = state.candidates.filter(function (c) { return c.id !== cd.id; });
    state.lastPick = cd.id;
    state.pending = null;
    toast((isAI(k) ? '🤖 ' : '') + esc(state.names[k]) + ' 选择了 <b>' + esc(cd.name) +
      '</b>（总评 ' + cd.ovr + ' · $' + salaryOf(cd) + '）');
    if (full(k)) toast('🎉 ' + esc(state.names[k]) + ' 阵容已满 <b>5/5</b>！');
    advance();
  }

  function endRound() {
    clearTimers();
    state.actor = null;
    state.pending = null;
    if (full('A') && full('B')) {
      state.done = true;
      renderAll();
      state.timer = setTimeout(showResult, 1400);
      return;
    }
    renderAll();
    state.timer = setTimeout(startRound, 1200);
  }

  /* ================= 电脑对手 =================
     评估口径与结算完全一致：把候选球员放进阵容后，
     用 computeTeamReport 的总战力增量作为"边际价值"。
     增量天然包含个人总评与化学反应，因此电脑和玩家算的是同一本账。
     ============================================ */

  function marginalValue(roster, cand) {
    var base = computeTeamReport(roster).total;
    return computeTeamReport(roster.concat([cand])).total - base;
  }

  function rosterPosSet(roster) {
    var s = {}, i;
    for (i = 0; i < roster.length; i++) s[roster[i].pos] = 1;
    return s;
  }

  /* 当前手上买得起的候选（薪资空间不够的直接排除） */
  function affordableCands(k) {
    var ci = capInfo(k), out = [], i;
    for (i = 0; i < state.candidates.length; i++) {
      if (salaryOf(state.candidates[i]) <= ci.maxSalary) out.push(state.candidates[i]);
    }
    return out;
  }

  /* 给每个候选打分并降序返回 */
  function aiRank(k, cands, level) {
    var mine = state.roster[k];
    var rival = state.roster[k === 'A' ? 'B' : 'A'];
    var rivalKey = (k === 'A') ? 'B' : 'A';
    var posSet = rosterPosSet(mine);
    var need = 5 - mine.length;
    var ci = capInfo(k);
    var out = [], i;

    for (i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (salaryOf(c) > ci.maxSalary) continue;      /* 买不起的不考虑 */
      var gain = marginalValue(mine, c);
      var bonus = 0;

      if (level !== 'easy') {
        /* 位置补齐：阵容里还没有的位置更值钱 */
        if (!posSet[c.pos]) bonus += (level === 'hard') ? 4 : 2;

        /* 位置堆叠：同一位置已经有两个以上就别再往里挤，避免位置重叠扣分 */
        var same = 0;
        for (var q = 0; q < mine.length; q++) if (mine[q].pos === c.pos) same++;
        if (same >= 2) bonus -= (level === 'hard') ? 5 : 2.5;
        else if (same === 1) bonus -= (level === 'hard') ? 1.5 : 0.5;

        /* 满编冲刺：只剩 1~2 个空位时，即战力优先于潜力搭配 */
        if (need <= 2) bonus += (c.ovr - 88) * 0.3;
      }

      if (level === 'hard' && rival.length < 5 && canAfford(rivalKey, c)) {
        /* 困难档会抢人：这人对你同样关键时，电脑先下手 */
        var rg = marginalValue(rival, c);
        if (rg > 96) bonus += (rg - 96) * 0.8;
      }

      if (level === 'normal') bonus += (Math.random() - 0.5) * 9;

      out.push({ p: c, s: gain + bonus });
    }
    out.sort(function (a, b) { return b.s - a.s; });
    return out;
  }

  function aiPick(level) {
    var cands = affordableCands(AI_KEY);
    if (!cands.length) return null;
    var ranked = aiRank(AI_KEY, cands, level);
    if (!ranked.length) return null;

    if (level === 'easy') {
      /* 简单：过半概率随手一点，其余在靠前几位里随机 */
      if (Math.random() < 0.55) return cands[Math.floor(Math.random() * cands.length)];
      var top = ranked.slice(0, Math.min(5, ranked.length));
      return top[Math.floor(Math.random() * top.length)].p;
    }
    if (level === 'normal' && ranked.length > 1 && Math.random() < 0.28) {
      return ranked[1].p;   /* 普通：偶尔看走眼 */
    }
    return ranked[0].p;
  }

  function thinkMs() {
    var base = (state.aiLevel === 'easy') ? 620 : (state.aiLevel === 'hard') ? 980 : 820;
    return base + Math.floor(Math.random() * 240);
  }

  /* 轮到电脑时挂起定时器，模拟"思考"过程 */
  function scheduleAI() {
    if (state.aiTimer) { clearTimeout(state.aiTimer); state.aiTimer = null; }
    if (!isAI(state.actor) || state.done) { state.aiThink = false; return; }
    if (state.acted[state.actor] || full(state.actor)) { state.aiThink = false; return; }

    state.aiThink = true;

    var gen = state.gen, who = state.actor;
    state.aiTimer = setTimeout(function () {
      state.aiTimer = null;
      if (gen !== state.gen) return;                 /* 已退出 / 已重开，作废 */
      if (state.actor !== who || state.done) return;
      aiTakeTurn(gen, who);
    }, thinkMs());
  }

  function aiTakeTurn(gen, who) {
    if (state.actor !== who || state.acted[who] || full(who)) return;

    /* 牌面太差时电脑也会换一批，和玩家用同一套资源 */
    if (aiWantsReroll(who)) {
      var ex = {};
      for (var i = 0; i < state.candidates.length; i++) ex[state.candidates[i].id] = 1;
      var fresh = drawCandidates(ex);
      if (fresh.length) {
        state.rerolls[who]--;
        state.candidates = fresh;
        state.pending = null;
        ensureAffordable(who);
        toast('🤖 电脑觉得这批不合适，换了一批候选');
        renderAll();
        scheduleAI();
        return;
      }
    }

    var pick = aiPick(state.aiLevel);
    if (!pick) { passTurn(); return; }

    state.aiThink = false;
    state.pending = pick;      /* 先"看中"，给玩家一个可读的反馈 */
    renderAll();

    state.aiTimer2 = setTimeout(function () {
      state.aiTimer2 = null;
      if (gen !== state.gen) return;
      if (state.actor !== who || state.pending !== pick) return;
      doConfirm();
    }, 620);
  }

  /* 电脑换一批的判断：这批里最好的那个都不如平时（最佳边际普遍在 98~109）时才重抽 */
  function aiWantsReroll(k) {
    if (state.rerolls[k] <= 0) return false;
    var level = state.aiLevel;
    if (level === 'easy') return false;

    /* 预算受限时换牌没用：换来的还是买不起，只会白扔次数 */
    var ci = capInfo(k), i;
    for (i = 0; i < state.candidates.length; i++) {
      if (salaryOf(state.candidates[i]) > ci.maxSalary) return false;
    }

    var ranked = aiRank(k, state.candidates, level);
    if (!ranked.length) return false;
    var th = (level === 'hard') ? 103 : 99;
    return ranked[0].s < th;
  }

  /* ---------------- 渲染（仅浏览器） ---------------- */
  var els = {};
  function $id(id) { return document.getElementById(id); }
  function grabEls() {
    els = {
      home: $id('homeScreen'), draft: $id('draftScreen'), result: $id('resultScreen'),
      dock: $id('dock'), phaseChip: $id('phaseChip'), turnBanner: $id('turnBanner'),
      modeChip: $id('modeChip'),
      rostersWrap: $id('rostersWrap'), candHint: $id('candHint'), candGrid: $id('candGrid'),
      dockMsg: $id('dockMsg'), dockBtns: $id('dockBtns'),
      resTop: $id('resTop'), resTeams: $id('resTeams'),
      nameA: $id('nameA'), nameB: $id('nameB'),
      btnHome: $id('btnHome'),
      modePick: $id('modePick'), levelPick: $id('levelPick'), levelTip: $id('levelTip'),
      fieldA: $id('fieldA'), fieldB: $id('fieldB'), fieldLevel: $id('fieldLevel'),
      labelA: $id('labelA')
    };
  }

  function showScreen(nm) {
    els.home.classList.toggle('active', nm === 'home');
    els.draft.classList.toggle('active', nm === 'draft');
    els.result.classList.toggle('active', nm === 'result');
    els.dock.classList.toggle('hidden', nm !== 'draft');
  }

  function rosterPanelHtml(k) {
    var p = state.roster[k];
    var nm = state.names[k];
    var color = COLORS[k].c;
    var rep = computeTeamReport(p);
    var chem = rep.total - rep.individual;
    var fullFlag = full(k);
    var slots = '', i;
    for (i = 0; i < 5; i++) {
      var pl = p[i];
      if (pl) {
        slots += '<div class="slot' + (state.lastPick === pl.id ? ' just' : '') + '">' +
          '<div class="ava" style="background:' + avaColor(pl) + '">' + initialsOf(pl.en) + '</div>' +
          '<div class="sn">' + esc(pl.name) + '</div><div class="so">总评 ' + pl.ovr + '</div></div>';
      } else {
        slots += '<div class="slot empty"><div class="ava">+</div><div class="sn">空位</div></div>';
      }
    }
    var chemTag = chem === 0 ? '' :
      '<i class="tp-chem ' + (chem > 0 ? 'up' : 'down') + '">' + (chem > 0 ? '+' : '') + chem + '</i>';
    var power = fullFlag
      ? ('<span class="tp-full">满编 · 战力 ' + rep.total + chemTag + '</span>')
      : ('已选 ' + p.length + '/5 · 战力 ' + rep.total + chemTag);

    /* 套牌进度：让玩家看得见"再签一个同队/同代就加成" */
    var setTip = '';
    if (!fullFlag && p.length >= 2) {
      var cc = {}, ec = {}, kk, bk = '', bv = 0, ek = '', ev = 0;
      for (i = 0; i < p.length; i++) {
        cc[p[i].club] = (cc[p[i].club] || 0) + 1;
        if (ERA_SET[p[i].era]) ec[p[i].era] = (ec[p[i].era] || 0) + 1;
      }
      for (kk in cc) if (cc[kk] > bv) { bv = cc[kk]; bk = kk; }
      for (kk in ec) if (ec[kk] > ev) { ev = ec[kk]; ek = kk; }
      var tips = [];
      if (bv >= 2) tips.push(esc(bk) + ' ' + bv + '/5');
      if (ev >= 3) tips.push(eraShort(ek) + ' ' + ev + '/5');
      if (tips.length) setTip = '<div class="tp-sets">套牌进度 · ' + tips.join(' · ') + '</div>';
    }

    /* 工资帽：让"还能花多少"一直摆在眼前 */
    var ci = capInfo(k);
    var pct = Math.max(0, Math.min(100, Math.round(ci.spent / ci.cap * 100)));
    var tight = (ci.left <= 8) ? ' tight' : '';
    var capRow = '<div class="tp-cap' + tight + '">' +
      '<span class="tc-lab">薪资</span>' +
      '<span class="tc-bar"><i style="width:' + pct + '%"></i></span>' +
      '<span class="tc-num">$' + ci.spent + '/$' + ci.cap + '</span></div>';

    return '<div class="team-panel p' + k + '">' +
      '<div class="tp-head"><div class="tp-name">' +
      '<span class="tp-dot" style="background:' + color + '"></span>' + esc(nm) + '</div>' +
      '<span class="tp-power">' + power + '</span></div>' +
      '<div class="slots">' + slots + '</div>' + capRow + setTip + '</div>';
  }

  function renderRosters() {
    els.rostersWrap.innerHTML = rosterPanelHtml('A') + rosterPanelHtml('B');
  }

  function renderHeader() {
    var aiMode = (state.mode === 'ai');
    els.phaseChip.textContent = state.done
      ? ('共 ' + state.round + ' 轮 · 选秀结束')
      : ('第 ' + state.round + ' 轮 · 选秀阶段');

    els.modeChip.textContent = aiMode ? ('人机 · ' + LEVEL_ZH[state.aiLevel]) : '双人';
    els.modeChip.className = 'chip chip-mode' + (aiMode ? ' isAI' : '');

    var cls, title, sub;
    if (!state.actor) {
      cls = 'turnNone';
      if (state.done) { title = '选秀结束 🏁'; sub = '正在计算双方战力与化学反应…'; }
      else { title = '第 ' + state.round + ' 轮结束'; sub = '正在准备下一轮候选球员…'; }
    } else if (isAI(state.actor)) {
      cls = 'turnB' + (state.aiThink ? ' thinking' : '');
      if (state.pending) {
        title = '电脑看中了 ' + esc(state.pending.name);
        sub = '总评 ' + state.pending.ovr + ' · 正在确认…';
      } else {
        title = '电脑正在挑选球员';
        sub = '难度 ' + LEVEL_ZH[state.aiLevel] + ' · 评估战力与化学反应契合度';
      }
    } else {
      var k = state.actor;
      cls = (k === 'A') ? 'turnA' : 'turnB';
      title = esc(state.names[k]) + ' 请选人';
      var role;
      if (state.order.length === 1) role = '对方已满编 · 独自补强';
      else role = (state.order.indexOf(k) === 0) ? '本轮先手' : '本轮后手';
      var ci = capInfo(k);
      sub = role + ' · 还需 ' + ci.slots + ' 名 · 薪资空间 <b>$' + ci.left + '</b>';
    }
    els.turnBanner.className = 'turn-banner ' + cls;
    els.turnBanner.innerHTML =
      '<span class="tdot"></span><div><div class="tt">' + title + '</div>' +
      '<div class="ts">' + sub + '</div></div>';
  }

  /* 把明细标签压缩成短标签，便于塞进卡片 */
  function shortReason(lb) {
    var s = (lb.indexOf(' · ') >= 0) ? lb.split(' · ').pop() : lb;
    if (s.indexOf('：') >= 0) s = s.split('：')[0];
    return s;
  }

  function fitHtml(p) {
    if (!state.actor || isAI(state.actor) || state.done) return '';
    var roster = state.roster[state.actor];
    var fit = previewFit(roster, p);

    if (!roster.length) {
      return '<div class="cc-fit"><span class="f-main">首签</span>' +
        '<span class="f-chem">无化学参考</span></div>';
    }

    var chem = fit.chem;
    var cls = chem > 0 ? ' fitUp' : (chem < 0 ? ' fitDown' : '');
    var sign = fit.delta >= 0 ? '+' : '';
    var h = '<div class="cc-fit' + cls + '">' +
      '<span class="f-main">战力 ' + sign + fit.delta + '</span>' +
      '<span class="f-chem">化学 ' + (chem > 0 ? '+' : '') + chem + '</span>';

    if (fit.items.length) {
      var n = Math.min(2, fit.items.length);
      h += '<div class="f-reasons">';
      for (var i = 0; i < n; i++) {
        var it = fit.items[i];
        h += '<span class="f-r ' + (it.pts >= 0 ? 'good' : 'bad') + '">' +
          esc(it.label) + (it.pts >= 0 ? ' +' : ' ') + it.pts + '</span>';
      }
      h += '</div>';
    } else if (chem === 0) {
      h += '<div class="f-reasons"><span class="f-r none">无化学变化</span></div>';
    }
    return h + '</div>';
  }

  function candCardHtml(p, ci) {
    var taken = !!state.roundTaken[p.id];
    var isPending = state.pending && state.pending.id === p.id;
    var aiTurn = !!state.actor && isAI(state.actor);
    var waiting = aiTurn && !isPending && !taken;
    var sal = salaryOf(p);
    var poor = !aiTurn && !!ci && sal > ci.maxSalary;      /* 买不起 */
    var cls = 'cand-card' + (taken ? ' taken' : '') +
      (isPending ? (' sel' + (aiTurn ? ' aiSel' : '')) : '') +
      (waiting ? ' aiWait' : '') + (poor ? ' poor' : '');
    var btn = taken ? '' : (poor
      ? '<button class="cc-pick short" type="button">差 $' + (sal - ci.maxSalary) + '</button>'
      : '<button class="cc-pick" type="button">选择 ' + esc(p.name) + '</button>');
    var wait = waiting ? '<div class="cc-wait"><i>电脑挑选中</i></div>' : '';
    return '<div class="' + cls + '" data-id="' + p.id + '">' +
      '<div class="cc-top">' +
      '<div class="cc-ava" style="background:' + avaColor(p) + '">' + initialsOf(p.en) + '</div>' +
      '<div class="cc-name"><span class="zh">' + esc(p.name) + '</span>' +
      '<span class="en">' + esc(p.en) + '</span></div>' +
      '<div class="cc-ovr' + (poor ? ' poor' : '') + '"><span class="v">' + p.ovr + '</span>' +
      '<span class="l">总评</span><span class="sal">$' + sal + '</span></div>' +
      '</div>' +
      '<div class="cc-meta">' + chipsHtml(p) + '</div>' +
      fitHtml(p) +
      '<div class="cc-stats">' + statsLine(p) + '</div>' + btn + wait + '</div>';
  }

  function renderCandidates() {
    var aiTurn = !!state.actor && isAI(state.actor);
    var ci = state.actor ? capInfo(state.actor) : null;
    els.candHint.textContent = aiTurn
      ? '电脑挑选中 · 请稍候'
      : (ci ? ('候选 ' + state.candidates.length + ' 人 · 空间 $' + ci.left) : '');
    els.candGrid.innerHTML = state.candidates.map(function (p) {
      return candCardHtml(p, ci);
    }).join('');
  }

  function renderDock() {
    if (!state.actor || state.done) { els.dock.classList.add('hidden'); return; }
    els.dock.classList.remove('hidden');
    var k = state.actor, color = COLORS[k].c;

    if (isAI(k)) {
      els.dockMsg.innerHTML = state.pending
        ? ('🤖 <b style="color:' + color + '">电脑</b> 选择了 <b>' + esc(state.pending.name) +
           '</b>（总评 ' + state.pending.ovr + '）')
        : ('🤖 <b style="color:' + color + '">电脑</b> 正在挑选球员' +
           '<span class="dots"><i></i><i></i><i></i></span>');
      els.dockBtns.innerHTML = '<button class="btn ghost" type="button" disabled>电脑思考中，请稍候</button>';
      return;
    }

    if (state.pending) {
      var cd = state.pending;
      var fit = previewFit(state.roster[k], cd);
      var ci = capInfo(k);
      var chemTxt = state.roster[k].length && fit.chem !== 0
        ? '，化学 ' + (fit.chem > 0 ? '+' : '') + fit.chem
        : '';
      els.dockMsg.innerHTML = '<b style="color:' + color + '">' + esc(state.names[k]) +
        '</b> 确定把 <b>' + esc(cd.name) + '</b>（总评 ' + cd.ovr + ' · $' + salaryOf(cd) + '）收入阵中？' +
        '<span class="dock-gain">战力 +' + fit.delta + chemTxt + '</span>' +
        '<span class="dock-cap">签完剩 $' + (ci.left - salaryOf(cd)) + '</span>';
      els.dockBtns.innerHTML =
        '<button class="btn ghost" data-act="cancel" type="button">再想想</button>' +
        '<button class="btn primary" data-act="confirm" type="button">确认选择</button>';
    } else {
      var left = state.rerolls[k];
      var ci2 = capInfo(k);
      els.dockMsg.innerHTML = '轮到 <b style="color:' + color + '">' + esc(state.names[k]) +
        '</b>：挑 1 人入队，或换一批候选' +
        '<span class="dock-cap">空间 $' + ci2.left + ' · 还差 ' + ci2.slots + ' 人</span>';
      els.dockBtns.innerHTML =
        '<button class="btn ghost" data-act="reroll" type="button"' + (left <= 0 ? ' disabled' : '') + '>' +
        (left > 0 ? ('换一批候选（剩 ' + left + ' 次）') : '换一批（已用完）') + '</button>';
    }
  }

  function renderAll() {
    renderRosters();
    renderHeader();
    renderCandidates();
    renderDock();
  }

  /* ---------------- 结算 ---------------- */
  function resultPanelHtml(k, rep, winCls) {
    var color = COLORS[k].c, nm = state.names[k];
    var chem = rep.total - rep.individual;
    var tt = teamTitle(rep);
    var h = '<div class="res-panel">' +
      '<div class="rp-head"><span class="rp-dot" style="background:' + color + '"></span>' +
      '<span class="rp-name">' + esc(nm) + '</span>' +
      '<span class="rp-tag ' + winCls + '">' + (winCls === 'win' ? '🏆 获胜' : winCls === 'tie' ? '打平' : '惜败') + '</span></div>' +
      '<div class="rp-title"><span class="rpt-name">' + esc(tt.name) + '</span>' +
      '<span class="rpt-desc">' + esc(tt.desc) + '</span></div>' +
      '<div class="rp-power"><span class="big">' + rep.total + '</span>' +
      '<span class="small">总战力 ＝ 个人合计 ' + rep.individual + (chem >= 0 ? ' ＋ ' : ' － ') +
      Math.abs(chem) + '（化学反应净效果）</span></div>';

    /* 薪资支出 */
    var spent = 0, q;
    for (q = 0; q < rep.roster.length; q++) spent += salaryOf(rep.roster[q]);
    h += '<div class="rp-cap">薪资支出 <b>$' + spent + '</b> / $' + SALARY_CAP +
      ' · 剩余 <b>$' + (SALARY_CAP - spent) + '</b>' +
      (rep.roster.length === 5 && spent <= SALARY_CAP - 12 ? '（还有空间没花完）' : '') + '</div>';

    /* 阵容明细 */
    h += '<div class="rp-sec"><h4>出场阵容 · 个人总评合计 ' + rep.individual + '</h4>';
    for (var i = 0; i < rep.roster.length; i++) {
      var p = rep.roster[i];
      h += '<div class="rp-player">' +
        '<div class="ava" style="background:' + avaColor(p) + '">' + initialsOf(p.en) + '</div>' +
        '<div class="rp-pi"><div class="n">' + esc(p.name) +
        '<span style="color:var(--muted);font-size:10px;font-weight:400"> ' + POS_FULL[p.pos] + ' · ' + esc(eraZh(p)) + '</span></div>' +
        '<div class="st">' + statsLine(p) + '</div>' +
        '<div class="tg">' + chipsHtml(p) + '</div></div>' +
        '<div class="rp-ovr">' + p.ovr + '<small>总评</small></div></div>';
    }
    h += '</div>';

    /* 化学明细 */
    h += '<div class="rp-sec"><h4>化学反应 / 配合加成明细</h4>';
    if (!rep.items.length) {
      h += '<div class="chem-item" style="color:var(--muted)">无明显加成或冲突</div>';
    } else {
      for (var m = 0; m < rep.items.length; m++) {
        var it = rep.items[m];
        var gb = it.pts >= 0 ? 'good' : 'bad';
        var sign = it.pts >= 0 ? '+' + it.pts : it.pts;
        h += '<div class="chem-item ' + gb + '"><span class="cp">' + sign + '</span><span>' +
          esc(it.label) + '</span></div>';
      }
    }
    h += '</div>';

    /* 引援复盘：性价比 ＝ 化学贡献 ÷ 薪资，即「每 $1 薪资换回几分配合」。
       化学贡献 = 留一法贡献 − 个人总评（他给这支球队带来的净配合加成），
       与选人顺序无关，第一个人不会被天然压低。
       为什么分母用薪资而不是总评：总评里有 74 分是人人都有的底分（薪资 = 总评 − 74），
       直接拿总贡献除以薪资，$8 的底薪球员分子分母都小、比值天然巨大，
       最贵的那位会永远垫底——那只是把偏差换了个方向。用净配合除以薪资，
       全联盟均值正好落在 100% 附近，$8 和 $24 才算在同一把尺子上。
       另外：贡献最高的那个人不参与「最水」评选——把全队最强的人评成最水没有参考意义。 */
    var lg = state.log[k] || [];
    if (lg.length >= 2) {
      var rows = [], q, q2, sum = 0;
      for (q = 0; q < lg.length; q++) {
        var rec = lg[q];
        var p = byId(rec.id) || { ovr: rec.ovr || 0 };
        var contrib = leaveOneOut(state.roster[k], rec.id);
        var pay = rec.salary || salaryOf(p) || 1;
        var chem = contrib - p.ovr;
        rows.push({ rec: rec, contrib: contrib, chem: chem, pay: pay, value: chem / pay });
        sum += rows[q].value;
      }
      var avgVal = sum / rows.length;

      function pctOf(v) { return Math.round(v * 100) + '%'; }
      function signed(v) { var s = Math.round(v); return (s > 0 ? '+' : '') + s; }

      var bi = 0, top = 0, lo = rows[0].value, hi = rows[0].value;
      for (q = 0; q < rows.length; q++) {
        if (rows[q].value > hi) { hi = rows[q].value; bi = q; }
        if (rows[q].value < lo) lo = rows[q].value;
        if (rows[q].contrib > rows[top].contrib) top = q;
      }
      var wi = -1;
      for (q = 0; q < rows.length; q++) {
        if (q === top) continue;
        if (wi < 0 || rows[q].value < rows[wi].value) wi = q;
      }

      function signRow(tag, row, cls) {
        return '<div class="sign-row ' + cls + '">' +
          '<span class="sr-tag">' + tag + '</span>' +
          '<span class="sr-main">' +
            '<span class="sr-name">' + esc(row.rec.name) + '</span>' +
            '<span class="sr-sub">$' + row.pay + ' · 第 ' + row.rec.round + ' 轮 · 化学 ' +
              signed(row.chem) + '</span>' +
          '</span>' +
          '<span class="sr-gain">' + pctOf(row.value) + '</span></div>';
      }

      /* 两行用同一把尺子（都是性价比），否则会出现「最超值 157% 却低于队内平均 180%」的自相矛盾 */
      h += '<div class="rp-sec"><h4>引援复盘 · 性价比 ＝ 化学贡献 ÷ 薪资</h4>';
      h += signRow('最超值', rows[bi], 'good');

      /* 两笔差不多时硬挑一个「最水」同样没有参考意义：既要明显低于队内平均，
         又要和第二差的拉开距离，才值得点名。 */
      var gap = 1;
      if (wi >= 0) {
        for (q2 = 0; q2 < rows.length; q2++) {
          if (q2 === wi) continue;
          if (rows[q2].value - rows[wi].value < gap) gap = rows[q2].value - rows[wi].value;
        }
      }
      if (wi >= 0 && rows[wi].value < avgVal * 0.85 && gap >= 0.04) {
        h += signRow('最水一签', rows[wi], 'bad');
      } else {
        h += '<div class="sign-even">五笔签约性价比 ' + pctOf(lo) + ' ~ ' + pctOf(hi) +
          '%，没有哪一笔明显拖后腿</div>';
      }
      h += '<div class="sign-even">100% ＝ 每 $1 薪资换回 1 分配合 · 队内平均 ' +
        pctOf(avgVal) + '</div>';
      h += '</div>';
    }

    h += '<div class="rp-formula"><span>结算公式</span><b>个人能力 ＋ 化学反应 ＝ ' + rep.total + '</b></div></div>';
    return h;
  }

  function showResult() {
    var ra = computeTeamReport(state.roster.A);
    var rb = computeTeamReport(state.roster.B);
    var diff = Math.abs(ra.total - rb.total);
    var aiMode = (state.mode === 'ai');
    var winClsA, winClsB, titleHtml;

    if (ra.total > rb.total) {
      winClsA = 'win'; winClsB = 'lose';
      titleHtml = aiMode
        ? ('🏆 <b>' + esc(state.names.A) + '</b> 战胜了电脑！')
        : ('🏆 <b>' + esc(state.names.A) + '</b> 获胜！');
    } else if (rb.total > ra.total) {
      winClsA = 'lose'; winClsB = 'win';
      titleHtml = aiMode
        ? ('🤖 电脑赢下了这一局')
        : ('🏆 <b>' + esc(state.names.B) + '</b> 获胜！');
    } else {
      winClsA = 'tie'; winClsB = 'tie';
      titleHtml = '⚖️ 势均力敌，<b>平局</b>！';
    }
    var bannerCls = winClsA === 'win' ? 'winA' : (winClsB === 'win' ? 'winB' : 'tie');
    var sub = (aiMode ? ('人机 · 难度 ' + LEVEL_ZH[state.aiLevel] + ' · ') : '') +
      '选秀共进行 ' + state.round + ' 轮 · ' + esc(state.names.A) + ' ' + ra.total +
      ' vs ' + esc(state.names.B) + ' ' + rb.total + ' · 差距 ' + diff;

    els.btnHome.textContent = aiMode ? '换个难度' : '更换玩家';

    var maxW = Math.max(ra.total, rb.total, 1);
    function barRow(k, nm, tot, color) {
      var w = Math.max(8, Math.round(tot / maxW * 100));
      return '<div class="row"><span class="name left">' + esc(nm) + '</span>' +
        '<span class="bar"><i style="width:' + w + '%;background:' + color + '"></i></span>' +
        '<span class="score">' + tot + '</span></div>';
    }

    els.resTop.innerHTML =
      '<div class="res-banner ' + bannerCls + '"><div class="rb-title">' + titleHtml + '</div>' +
      '<div class="rb-sub">' + sub + '</div></div>' +
      '<div class="compare">' +
      barRow('A', state.names.A, ra.total, COLORS.A.c) +
      barRow('B', state.names.B, rb.total, COLORS.B.c) + '</div>';

    els.resTeams.innerHTML =
      resultPanelHtml('A', ra, winClsA) +
      resultPanelHtml('B', rb, winClsB);

    showScreen('result');
    if (ra.total === rb.total) {
      toast('💡 战报：双方打成平手，换个思路再来一局');
    } else {
      var winK = (ra.total > rb.total) ? 'A' : 'B';
      toast(aiMode
        ? (winK === 'A' ? '💡 战报：你以总战力击败了电脑' : '💡 战报：电脑这次更强，再战一场？')
        : ('💡 战报：' + esc(state.names[winK]) + ' 以总战力取胜'));
    }
  }

  /* ---------------- 提示 ---------------- */
  function toast(html) {
    var w = $id('toastWrap');
    var d = document.createElement('div');
    d.className = 'toast';
    d.innerHTML = html;
    w.appendChild(d);
    setTimeout(function () {
      d.classList.add('out');
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 340);
    }, 2300);
  }

  /* ---------------- 宿主顶部按钮（胶囊）避让 ----------------
     小工具容器在右上角有「更多 / 关闭」胶囊，原来退出按钮正好被它盖住。
     客户端 9.49+ 提供异步的 getWindowInfo()，读回胶囊矩形后把内容整体下移到胶囊下方；
     读不到（更老的客户端）按常见高度保守兜底；不在容器里（浏览器 / GitHub Pages）直接返回，
     CSS 里 --content-top 默认 0，网页版排版保持不变。 */
  var CAPSULE_FALLBACK = 56;   /* 无接口时按 状态栏 24 + 胶囊 32 估算 */

  function applyWindowInfo() {
    var root = document.documentElement;
    var best = 0, got = false, wait = 0;

    /* 只往大里调：接口可能先返回尚未布局完的快照，后面读到更大的值时再抬高 */
    function raise(px) {
      if (px > best) {
        best = px;
        root.style.setProperty('--content-top', Math.round(px) + 'px');
      }
    }
    function isRect(r) { return !!r && r.width > 0 && r.height > 0; }

    function consume(info) {
      if (!info) return;
      got = true;
      var safeTop = (info.safeArea && info.safeArea.top) || 0;
      var mb = info.menuButtons || {};
      var lowest = safeTop, i;
      if (isRect(mb.capsule)) {
        /* 胶囊新容器（9.55+）：官方建议取胶囊底边与安全区的较大值，不再叠加状态栏 */
        if (mb.capsule.bottom > lowest) lowest = mb.capsule.bottom;
      } else {
        /* 独立按钮容器：按实际返回的 返回 / 作者 / 分享 按钮避让 */
        var btns = [mb.back, mb.me, mb.share];
        for (i = 0; i < btns.length; i++) {
          if (isRect(btns[i]) && btns[i].bottom > lowest) lowest = btns[i].bottom;
        }
      }
      raise(lowest + 6);
    }

    function bind(mt) {
      if (typeof mt.getWindowInfo !== 'function') { raise(CAPSULE_FALLBACK); return; }
      /* 异步接口：传回调返回 undefined，不传则返回 Promise，两种写法都兼容 */
      function read() {
        try {
          var ret = mt.getWindowInfo({ success: consume, fail: function () {} });
          if (ret && typeof ret.then === 'function') ret.then(consume, function () {});
        } catch (e) {}
      }
      read();
      /* 首帧按钮可能还没布局完，页面稳定后再取一次实测值 */
      setTimeout(read, 500);
      /* 一直没拿到信息（接口异常 / 超时）就按保守值兜底，宁可多留一点 */
      setTimeout(function () { if (!got) raise(CAPSULE_FALLBACK); }, 900);
    }

    function attempt() {
      var mt = window.xhs && window.xhs.miniTool;
      if (!mt) {
        /* 宿主注入可能晚于脚本执行：再等几轮；始终没有就当普通浏览器，一律不预留 */
        wait++;
        if (wait <= 3) setTimeout(attempt, 300 * wait);
        return;
      }
      bind(mt);
    }
    attempt();
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    applyWindowInfo();
    grabEls();

    var uiMode = 'ai';
    var uiLevel = 'normal';

    function syncSetup() {
      var ai = (uiMode === 'ai');
      var btns = els.modePick.getElementsByTagName('button');
      for (var i = 0; i < btns.length; i++) {
        btns[i].className = 'mode-btn' + (btns[i].getAttribute('data-mode') === uiMode ? ' active' : '');
      }
      var lvBtns = els.levelPick.getElementsByTagName('button');
      for (var j = 0; j < lvBtns.length; j++) {
        lvBtns[j].className = 'level-btn' + (lvBtns[j].getAttribute('data-level') === uiLevel ? ' active' : '');
      }
      els.fieldB.classList.toggle('hidden', ai);
      els.fieldLevel.classList.toggle('hidden', !ai);
      els.levelTip.classList.toggle('hidden', !ai);
      els.levelTip.textContent = ai ? LEVEL_TIP[uiLevel] : '';
      els.labelA.textContent = ai ? '你的名字' : '玩家一';
    }

    function start() {
      var nmA = els.nameA.value.trim() || '红方';
      var nmB = els.nameB.value.trim() || '蓝方';
      newGame({ mode: uiMode, aiLevel: uiLevel, names: { A: nmA, B: nmB } });
      showScreen('draft');
    }

    function goHome() {
      clearTimers();
      state.gen++;          /* 让所有在途的电脑延时回调失效 */
      state.actor = null;
      state.done = false;
      showScreen('home');
      syncSetup();
    }

    els.modePick.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-mode]') : null;
      if (!b) return;
      uiMode = b.getAttribute('data-mode');
      syncSetup();
    });

    els.levelPick.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-level]') : null;
      if (!b) return;
      uiLevel = b.getAttribute('data-level');
      syncSetup();
    });

    $id('btnStart').addEventListener('click', start);
    $id('btnAgain').addEventListener('click', function () {
      newGame(state.settings || { mode: uiMode, aiLevel: uiLevel, names: { A: '红方', B: '蓝方' } });
      showScreen('draft');
    });
    $id('btnHome').addEventListener('click', goHome);
    $id('btnQuit').addEventListener('click', goHome);

    /* 首页规则：默认折叠，点「展开」才看完整 9 条 */
    var rulesToggle = $id('rulesToggle');
    var rulesBody = $id('rulesBody');
    var rulesText = $id('rulesToggleText');
    var rulesBrief = $id('rulesBrief');
    if (rulesToggle && rulesBody) {
      rulesToggle.addEventListener('click', function () {
        var open = rulesBody.className.indexOf('open') < 0;
        rulesBody.className = 'rules-body' + (open ? ' open' : '');
        rulesToggle.className = 'rules-toggle' + (open ? ' open' : '');
        rulesToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (rulesText) rulesText.textContent = open ? '收起' : '展开';
        /* 展开后正文已覆盖摘要内容，隐藏以免重复 */
        if (rulesBrief) rulesBrief.style.display = open ? 'none' : '';
      });
    }

    /* 候选卡片：点卡片即进入"预选"，再确认（电脑回合不接受点击） */
    els.candGrid.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('.cand-card') : null;
      if (!card) return;
      var id = card.getAttribute('data-id');
      if (!state.actor || state.acted[state.actor] || state.roundTaken[id] || state.done) return;
      if (isAI(state.actor)) return;
      var cd = null;
      for (var i = 0; i < state.candidates.length; i++)
        if (state.candidates[i].id === id) { cd = state.candidates[i]; break; }
      if (!cd) return;
      if (!canAfford(state.actor, cd)) {
        var ci = capInfo(state.actor);
        toast('💸 薪资空间不够，' + esc(cd.name) + ' 还差 <b>$' + (salaryOf(cd) - ci.maxSalary) + '</b>');
        return;
      }
      state.pending = (state.pending && state.pending.id === id) ? null : cd;
      renderCandidates();
      renderDock();
    });

    els.dockBtns.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!b) return;
      if (isAI(state.actor)) return;
      var act = b.getAttribute('data-act');
      if (act === 'reroll') doReroll();
      else if (act === 'confirm') doConfirm();
      else if (act === 'cancel') {
        state.pending = null;
        renderCandidates();
        renderDock();
      }
    });

    syncSetup();
    showScreen('home');
  }

  /* ---------------- 导出核心（便于无头测试） ---------------- */
  var core = {
    computeTeamReport: computeTeamReport,
    previewFit: previewFit,
    leaveOneOut: leaveOneOut,
    applyWindowInfo: applyWindowInfo,
    teamTitle: teamTitle,
    byId: byId,
    players: PLAYERS,
    eraZh: eraZh,
    statsLine: statsLine,
    salaryOf: salaryOf,
    salaryCap: SALARY_CAP,
    capInfo: capInfo,
    canAfford: canAfford,
    ensureAffordable: ensureAffordable,
    renderAll: renderAll,
    getState: function () { return state; }
  };
  G.DraftCore = core;

  if (HAS_DOM) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
