/* =====================================================================
 * نونو (Nono) — تطبيق عربي مفتوح المصدر لمتابعة البيبي وحديثي الولادة
 * Offline-first, zero dependencies, MIT Licensed
 * ===================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'nono_baby_tracker_v1';
  const GUIDE_SEEN_KEY = 'nono_guide_seen_v1';

  const DEFAULT_STATE = {
    profile: {
      name: 'البيبي',
      dob: '',
      feedReminderHours: 3,
    },
    nightMode: false,
    entries: [], // { id, type, timestamp, ... }
    activeFeed: {
      status: 'idle', // 'idle' | 'running' | 'paused'
      activeSide: null, // 'right' | 'left' | null
      startedAt: null, // epoch ms when current run segment started
      sessionStartedAt: null, // epoch ms when entire session started
      rightMs: 0,
      leftMs: 0,
      firstSide: null,
      lastSide: null,
    },
    activeSleep: {
      running: false,
      startedAt: null,
    },
    selectedBottleType: 'formula',
  };

  // Warm, practical tips in gentle Egyptian Arabic for new parents
  const TIPS = [
    {
      cat: 'feeding',
      icon: '🤱',
      title: 'إمتى نبدأ الرضعة الجاية؟',
      body: 'حديث الولادة عادةً بيرضع كل 2 لـ 3 ساعات في الأول (يعني من 8 لـ 12 مرة في اليوم). مش لازم تستني يعيط — الحركات زي إنه يمص إيده أو يدور على صدرك دي علامات جوع بدري.',
    },
    {
      cat: 'feeding',
      icon: '↔️',
      title: 'قاعدة اليمين والشمال',
      body: 'لو آخر رضعة انتهت من اليمين، ابدئي المرة الجاية من الشمال عشان الصدرين ياخدوا نفس التحفيز ويزيد إدرار اللبن. نونو بيفكرك تلقائي عشان متتعبيش نفسك في الحفظ!',
    },
    {
      cat: 'feeding',
      icon: '💧',
      title: 'الرضعة مشبعة ولا لأ؟',
      body: 'أحسن مؤشر إن البيبي بيشبع هو عدد الحفاضات المبلولة (من اليوم الخامس: 6 حفاضات مبلولة على الأقل في اليوم) وزيادة وزنه بشكل منتظم عند الدكتور.',
    },
    {
      cat: 'feeding',
      icon: '🫧',
      title: 'متنسيش التكريع (التجشؤ)',
      body: 'بعد كل رضعة أو بين الجنبين، شيلي البيبي على كتفك واطبطبي على ضهره بالراحة لدقيقتين. ده بيقلل المغص والترجيع البسيط جداً.',
    },
    {
      cat: 'sleep',
      icon: '🌙',
      title: 'فرّقي بين الليل والنهار',
      body: 'بالنهار خلي النور الطبيعي موجود والأصوات العادية، وبالليل استخدمي "وضع الليل" في التطبيق وإضاءة خافتة وهدوء. خلال أسابيع البيبي هيبدأ يربط الضلمة بالنوم الطويل.',
    },
    {
      cat: 'sleep',
      icon: '🛌',
      title: 'النوم الآمن للبيبي',
      body: 'دايماً نيمي البيبي على ضهره، على مرتبة متماسكة، ومن غير مخدات أو بطانيات تقيلة أو عرايس جنبه في السرير. ده أهم أمان للرضيع.',
    },
    {
      cat: 'sleep',
      icon: '😴',
      title: 'نامي لما البيبي ينام',
      body: 'الأطباق والغسيل يستنوا، لكن جسمك وطاقتك أهم دلوقتي. لو البيبي نام نومة طويلة الصبح، استغليها وخدي غفوة حتى لو نص ساعة.',
    },
    {
      cat: 'diaper',
      icon: '🧷',
      title: 'لون الكاكا الطبيعي',
      body: 'في أول يومين بيكون أسود (العقي)، وبعدها بيقلب أخضر ثم أصفر مسطردة أو بني فاتح في الرضاعة الطبيعية. لو لاحظتي لون أبيض أو أحمر أو أسود بعد الأسبوع الأول، كلمي الدكتور فوراً.',
    },
    {
      cat: 'diaper',
      icon: '🌿',
      title: 'تمارين المغص والغازات',
      body: 'لو البيبي بيتلوي ووشه أحمر، اعمليله تمرين "العجلة" برفق برجليه أو مساج دائري خفيف حوالين السرة مع عقارب الساعة. ده بيريّحه جداً في ثواني.',
    },
    {
      cat: 'parents',
      icon: '☕',
      title: 'اشربي مية كتير يا مامي',
      body: 'خلي دايماً زجاجة مية جنبك في مكان الرضاعة، ومعاها سناك خفيف (تمر، مكسرات، فاكهة). الرضاعة بتعطّش جداً، والمية هي سر الطاقة وإدرار اللبن.',
    },
    {
      cat: 'parents',
      icon: '🤝',
      title: 'دور البابا مهم أوي',
      body: 'حتى لو الرضاعة طبيعي، البابا يقدر يشيل جزء كبير: تغيير الحفاضة، التكريع، الحموم، التهدئة وقت المغص، وتحضير المية والأكل للمامي. أنتم فريق واحد!',
    },
    {
      cat: 'parents',
      icon: '💛',
      title: 'متحكميش على نفسك بقسوة',
      body: 'الأسبوعين الأولانيين صعبين على كل أهل جداد — ده طبيعي جداً ومش معناه إنك مقصرة. لو حسيتي بضغط أو حزن مستمر، احكي لشريكك أو دكتورك، صحتك النفسية بالدنيا.',
    },
    {
      cat: 'safety',
      icon: '🚨',
      title: 'إمتى نكلم الدكتور أو نروح الطوارئ؟',
      body: 'لو عمر البيبي أقل من 3 شهور وحرارته وصلت 38°C أو أكتر، أو لو بيرفض الرضاعة تماماً، أو نايم خمول ومش بيفوق، أو نفسه سريع/صعب، أو الحفاضات المبلولة قلت جامد.',
      safety: true,
    },
    {
      cat: 'safety',
      icon: '☀️',
      title: 'متنسيش فيتامين د (فيدروب)',
      body: 'معظم دكاترة الأطفال في مصر بينصحوا بنقط فيتامين د يومياً من أول أسبوعين أو من البداية حسب الجرعة اللي يحددها الدكتور. استخدمي زرار "فيدروب" في تبويب الصحة عشان متتنسيش!',
      safety: true,
    },
  ];

  // Runtime state
  let state = loadState();
  let timerInterval = null;
  let quickTipIndex = new Date().getDate() % TIPS.length;
  let popupTipIndex = quickTipIndex;
  let lastDeletedEntry = null;
  let pendingConfirmAction = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      const loaded = {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        activeFeed: { ...DEFAULT_STATE.activeFeed, ...(parsed.activeFeed || {}) },
        activeSleep: { ...DEFAULT_STATE.activeSleep, ...(parsed.activeSleep || {}) },
        entries: Array.isArray(parsed.entries)
          ? parsed.entries.filter((e) => e && e.id && typeof e.timestamp === 'number')
          : [],
      };
      loaded.entries.sort((a, b) => b.timestamp - a.timestamp);
      return loaded;
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not save state:', e);
    }
  }

  function sortEntries() {
    state.entries.sort((a, b) => b.timestamp - a.timestamp);
  }

  function getLatestEntry(predicate) {
    return state.entries.find(predicate) || null;
  }

  // Utilities
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function uid() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMMSS(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatHHMMSS(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatDurationShort(ms) {
    const totalMin = Math.floor(Math.max(0, ms) / 60000);
    if (totalMin < 1) return 'أقل من دقيقة';
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h === 0) return `${m} د`;
    if (m === 0) return `${h} س`;
    return `${h} س ${m} د`;
  }

  function formatTimeAr(ts) {
    return new Date(ts).toLocaleTimeString('ar-EG', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function formatDateAr(ts) {
    return new Date(ts).toLocaleDateString('ar-EG', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }

  function toLocalDateTimeInput(ts = Date.now()) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function toLocalDateString(ts = Date.now()) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function isSameDay(tsA, tsB) {
    const a = new Date(tsA);
    const b = new Date(tsB);
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function getYesterdayStart() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getTime();
  }

  // Toast with optional Undo support
  function showToast(msg, options = {}) {
    const el = $('#toast');
    const textEl = $('#toastText');
    const undoBtn = $('#toastUndoBtn');

    textEl.textContent = msg;
    if (options.undo) {
      undoBtn.classList.remove('hidden');
    } else {
      undoBtn.classList.add('hidden');
      lastDeletedEntry = null;
    }

    el.classList.add('show');
    clearTimeout(showToast._t);
    const duration = options.undo ? 4800 : 2600;
    showToast._t = setTimeout(() => {
      el.classList.remove('show');
      if (!options.undo) return;
      lastDeletedEntry = null;
    }, duration);
  }

  // Custom Confirm Modal (works reliably in sandboxed iframes & mobile WebViews)
  function openConfirmModal(title, message, onConfirm) {
    $('#confirmModalTitle').textContent = title;
    $('#confirmModalMessage').textContent = message;
    pendingConfirmAction = onConfirm;
    $('#confirmModal').classList.remove('hidden');
  }

  function closeConfirmModal() {
    $('#confirmModal').classList.add('hidden');
    pendingConfirmAction = null;
  }

  function getBabyAgeText(dobStr) {
    if (!dobStr) return 'أهلاً بيكم في أول أيامكم سوا';
    const dob = new Date(dobStr + 'T00:00:00');
    if (isNaN(dob.getTime())) return 'أهلاً بيكم في أول أيامكم سوا';
    const now = new Date();
    const diffDays = Math.floor((now - dob) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'منتظرينك على خير قريب 🤍';
    if (diffDays === 0) return 'نورت الدنيا النهاردة 🎉';
    if (diffDays === 1) return 'عمره يوم واحد';
    if (diffDays === 2) return 'عمره يومين';
    if (diffDays <= 10) return `عمره ${diffDays} أيام`;
    if (diffDays < 14) return `عمره ${diffDays} يوم`;
    if (diffDays < 60) {
      const weeks = Math.floor(diffDays / 7);
      const rem = diffDays % 7;
      const weekLabel = weeks === 1 ? 'أسبوع' : weeks === 2 ? 'أسبوعين' : `${weeks} أسابيع`;
      return rem > 0 ? `عمره ${weekLabel} و ${rem} يوم` : `عمره ${weekLabel}`;
    }
    const months = Math.floor(diffDays / 30.44);
    const remDays = Math.floor(diffDays - months * 30.44);
    const monthLabel = months === 1 ? 'شهر' : months === 2 ? 'شهرين' : months <= 10 ? `${months} شهور` : `${months} شهر`;
    return remDays > 0 ? `عمره ${monthLabel} و ${remDays} يوم` : `عمره ${monthLabel}`;
  }

  function getGreetingText() {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return 'صباح الفل يا مامي 🌸';
    if (h >= 12 && h < 17) return 'يومكم جميل مع النونو ☀️';
    if (h >= 17 && h < 22) return 'مساء الهدوء والراحة 🌙';
    return 'ربنا يقوّيكي في رضعة الليل 🤍';
  }

  // Night Mode
  function applyNightMode() {
    document.body.classList.toggle('night-mode', state.nightMode);
    $('#moonIcon').classList.toggle('hidden', state.nightMode);
    $('#sunIcon').classList.toggle('hidden', !state.nightMode);
    $('#metaThemeColor').setAttribute('content', state.nightMode ? '#181411' : '#FBF8F3');
  }

  // Navigation
  function switchView(viewName) {
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
    $$('.nav-tab').forEach((t) => t.classList.toggle('active', t.dataset.view === viewName));
    $$('.bottom-tab').forEach((t) => t.classList.toggle('active', t.dataset.view === viewName));
    if (viewName === 'timeline') renderTimeline();
    if (viewName === 'growth') renderGrowthHistory();
    if (viewName === 'tips') renderTips();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Active Breastfeeding Timer Calculation
  function getFeedElapsed() {
    const af = state.activeFeed;
    let right = af.rightMs || 0;
    let left = af.leftMs || 0;
    if (af.status === 'running' && af.startedAt) {
      const delta = Date.now() - af.startedAt;
      if (af.activeSide === 'right') right += delta;
      if (af.activeSide === 'left') left += delta;
    }
    return { right, left, total: right + left };
  }

  function startOrSwitchBreast(side) {
    const af = state.activeFeed;
    const now = Date.now();

    if (af.status === 'running' && af.activeSide === side) {
      pauseFeed();
      return;
    }

    if (af.status === 'running' && af.startedAt && af.activeSide) {
      const delta = now - af.startedAt;
      if (af.activeSide === 'right') af.rightMs += delta;
      if (af.activeSide === 'left') af.leftMs += delta;
    }

    if (!af.sessionStartedAt) af.sessionStartedAt = now;
    if (!af.firstSide) af.firstSide = side;
    af.lastSide = side;
    af.activeSide = side;
    af.startedAt = now;
    af.status = 'running';
    saveState();
    renderTimers();
    showToast(side === 'right' ? 'بدأنا من اليمين 💚' : 'بدأنا من الشمال 💚');
  }

  function pauseFeed() {
    const af = state.activeFeed;
    if (af.status !== 'running') return;
    const delta = Date.now() - (af.startedAt || Date.now());
    if (af.activeSide === 'right') af.rightMs += delta;
    if (af.activeSide === 'left') af.leftMs += delta;
    af.startedAt = null;
    af.status = 'paused';
    saveState();
    renderTimers();
  }

  function resetFeed() {
    state.activeFeed = structuredClone(DEFAULT_STATE.activeFeed);
    saveState();
    renderTimers();
    showToast('تم إلغاء المؤقت');
  }

  function saveFeed() {
    const { right, left, total } = getFeedElapsed();
    if (total < 1000) {
      showToast('المؤقت لسه مبدأش!');
      return;
    }
    const now = Date.now();
    const entry = {
      id: uid(),
      type: 'breast',
      timestamp: now,
      startedAt: state.activeFeed.sessionStartedAt || now - total,
      rightMs: right,
      leftMs: left,
      totalMs: total,
      firstSide: state.activeFeed.firstSide,
      lastSide: state.activeFeed.lastSide || (right >= left ? 'right' : 'left'),
    };
    state.entries.push(entry);
    sortEntries();
    state.activeFeed = structuredClone(DEFAULT_STATE.activeFeed);
    saveState();
    renderAll();
    showToast('تسلم إيدك! تم حفظ الرضعة 🍼');
  }

  // Sleep Timer
  function toggleSleep() {
    const now = Date.now();
    if (!state.activeSleep.running) {
      state.activeSleep = { running: true, startedAt: now };
      saveState();
      renderTimers();
      showToast('نوم العافية يا نونو 😴');
    } else {
      const durationMs = Math.max(1000, now - state.activeSleep.startedAt);
      const entry = {
        id: uid(),
        type: 'sleep',
        timestamp: now,
        startedAt: state.activeSleep.startedAt,
        durationMs,
      };
      state.entries.push(entry);
      sortEntries();
      state.activeSleep = { running: false, startedAt: null };
      saveState();
      renderAll();
      showToast(`صحى النونو! نام ${formatDurationShort(durationMs)}`);
    }
  }

  // Diaper Quick Log
  function logDiaper(kind) {
    const entry = {
      id: uid(),
      type: 'diaper',
      timestamp: Date.now(),
      kind,
    };
    state.entries.push(entry);
    sortEntries();
    saveState();
    renderAll();
    const label = kind === 'wet' ? 'مبلولة' : kind === 'dirty' ? 'كاكا' : 'مبلولة وكاكا';
    showToast(`تم تسجيل حفاضة (${label}) 🧷`);
  }

  // Bottle / Pump Log
  function logBottle(e) {
    e.preventDefault();
    const amount = Number($('#bottleAmount').value);
    if (!amount || amount <= 0) {
      showToast('اكتبي كمية صحيحة بالمل');
      return;
    }
    const entry = {
      id: uid(),
      type: 'bottle',
      timestamp: Date.now(),
      bottleType: state.selectedBottleType,
      amountMl: amount,
    };
    state.entries.push(entry);
    sortEntries();
    saveState();
    renderAll();
    const labels = { formula: 'رضعة صناعي', expressed: 'طبيعي مشفوط', pump: 'شفط حليب' };
    showToast(`تم تسجيل ${labels[entry.bottleType]} (${amount} مل)`);
  }

  // Quick Meds / Vitamins
  function logMed(name, ts = Date.now()) {
    const clean = String(name || '').trim();
    if (!clean) {
      showToast('اكتبي اسم الفيتامين أو الدواء');
      return;
    }
    const entry = {
      id: uid(),
      type: 'health',
      subType: 'med',
      timestamp: ts,
      label: clean,
    };
    state.entries.push(entry);
    sortEntries();
    saveState();
    renderAll();
    showToast(`تم تسجيل ${clean} ✅`);
  }

  // Growth / Temp form
  function logHealth(e) {
    e.preventDefault();
    const weight = $('#growthWeight').value ? Number($('#growthWeight').value) : null;
    const height = $('#growthHeight').value ? Number($('#growthHeight').value) : null;
    const head = $('#growthHead').value ? Number($('#growthHead').value) : null;
    const temp = $('#growthTemp').value ? Number($('#growthTemp').value) : null;
    const note = $('#growthNote').value.trim();

    if (!weight && !height && !head && !temp && !note) {
      showToast('اكتبي قياس واحد على الأقل يا مامي');
      return;
    }

    const entry = {
      id: uid(),
      type: 'health',
      subType: 'measure',
      timestamp: Date.now(),
      weight,
      height,
      head,
      temp,
      note,
    };
    state.entries.push(entry);
    sortEntries();
    saveState();
    e.target.reset();
    renderAll();
    showToast('تم حفظ القياس بنجاح 📈');
  }

  // Instant Delete with Undo (NO window.confirm!)
  function deleteEntry(id) {
    const idx = state.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const [removed] = state.entries.splice(idx, 1);
    lastDeletedEntry = removed;
    saveState();
    renderAll();
    showToast('تم مسح السجل', { undo: true });
  }

  function undoLastDelete() {
    if (!lastDeletedEntry) return;
    state.entries.push(lastDeletedEntry);
    sortEntries();
    lastDeletedEntry = null;
    saveState();
    renderAll();
    showToast('تم استرجاع السجل ↩️');
  }

  // Manual / Previous Entry Modal
  function syncPastFields() {
    const type = $('#pastTypeSelect').value;
    $('#pastFieldsBreast').classList.toggle('hidden', type !== 'breast');
    $('#pastFieldsBottle').classList.toggle('hidden', type !== 'bottle');
    $('#pastFieldsSleep').classList.toggle('hidden', type !== 'sleep');
    $('#pastFieldsDiaper').classList.toggle('hidden', type !== 'diaper');
    $('#pastFieldsMed').classList.toggle('hidden', type !== 'med');
    $('#pastFieldsMeasure').classList.toggle('hidden', type !== 'measure');
  }

  function openPastEntryModal(defaultType = 'breast') {
    $('#pastTypeSelect').value = defaultType;
    $('#pastDateTime').value = toLocalDateTimeInput(Date.now());
    syncPastFields();
    $('#pastEntryModal').classList.remove('hidden');
  }

  function closePastEntryModal() {
    $('#pastEntryModal').classList.add('hidden');
  }

  function handlePastEntrySubmit(e) {
    e.preventDefault();
    const type = $('#pastTypeSelect').value;
    const dtVal = $('#pastDateTime').value;
    const ts = dtVal ? new Date(dtVal).getTime() : Date.now();
    if (isNaN(ts)) {
      showToast('اختاري تاريخ ووقت صحيحين');
      return;
    }

    let entry = null;

    if (type === 'breast') {
      const rightMin = Math.max(0, Number($('#pastRightMin').value) || 0);
      const leftMin = Math.max(0, Number($('#pastLeftMin').value) || 0);
      if (rightMin === 0 && leftMin === 0) {
        showToast('اكتبي مدة الرضاعة (يمين أو شمال)');
        return;
      }
      const totalMs = (rightMin + leftMin) * 60000;
      entry = {
        id: uid(),
        type: 'breast',
        timestamp: ts,
        startedAt: ts - totalMs,
        rightMs: rightMin * 60000,
        leftMs: leftMin * 60000,
        totalMs,
        firstSide: rightMin >= leftMin ? 'right' : 'left',
        lastSide: $('#pastLastSide').value,
      };
    } else if (type === 'bottle') {
      const amountMl = Number($('#pastBottleMl').value);
      if (!amountMl || amountMl <= 0) {
        showToast('اكتبي كمية صحيحة بالمل');
        return;
      }
      entry = {
        id: uid(),
        type: 'bottle',
        timestamp: ts,
        bottleType: $('#pastBottleType').value,
        amountMl,
      };
    } else if (type === 'sleep') {
      const sleepMin = Number($('#pastSleepMin').value);
      if (!sleepMin || sleepMin <= 0) {
        showToast('اكتبي مدة النوم بالدقائق');
        return;
      }
      const durationMs = sleepMin * 60000;
      entry = {
        id: uid(),
        type: 'sleep',
        timestamp: ts,
        startedAt: ts - durationMs,
        durationMs,
      };
    } else if (type === 'diaper') {
      entry = {
        id: uid(),
        type: 'diaper',
        timestamp: ts,
        kind: $('#pastDiaperKind').value,
      };
    } else if (type === 'med') {
      const label = $('#pastMedName').value.trim();
      if (!label) {
        showToast('اكتبي اسم الدواء أو الفيتامين');
        return;
      }
      entry = {
        id: uid(),
        type: 'health',
        subType: 'med',
        timestamp: ts,
        label,
      };
    } else if (type === 'measure') {
      const weight = $('#pastWeight').value ? Number($('#pastWeight').value) : null;
      const height = $('#pastHeight').value ? Number($('#pastHeight').value) : null;
      const head = $('#pastHead').value ? Number($('#pastHead').value) : null;
      const temp = $('#pastTemp').value ? Number($('#pastTemp').value) : null;
      const note = $('#pastNote').value.trim();
      if (!weight && !height && !head && !temp && !note) {
        showToast('اكتبي قياس واحد على الأقل');
        return;
      }
      entry = {
        id: uid(),
        type: 'health',
        subType: 'measure',
        timestamp: ts,
        weight,
        height,
        head,
        temp,
        note,
      };
    }

    if (entry) {
      state.entries.push(entry);
      sortEntries();
      saveState();
      closePastEntryModal();
      e.target.reset();
      renderAll();
      showToast('تم إضافة السجل السابق بنجاح ✅');
    }
  }

  // Pop-up Guide & Baby Tips Modal
  function switchGuideTab(tab) {
    $$('[data-guidetab]').forEach((b) => b.classList.toggle('active', b.dataset.guidetab === tab));
    $('#guidePanelApp').classList.toggle('hidden', tab !== 'app');
    $('#guidePanelBaby').classList.toggle('hidden', tab !== 'baby');
    if (tab === 'baby') renderPopupTip();
  }

  function renderPopupTip() {
    const tip = TIPS[popupTipIndex];
    const box = $('#popupTipSpotlight');
    box.classList.toggle('safety', !!tip.safety);
    $('#popupTipIcon').textContent = tip.icon;
    $('#popupTipTitle').textContent = tip.title;
    $('#popupTipBody').textContent = tip.body;
    $('#popupTipCounter').textContent = `${popupTipIndex + 1} / ${TIPS.length}`;
  }

  function openGuideModal(tab = 'app') {
    switchGuideTab(tab);
    $('#guideModal').classList.remove('hidden');
  }

  function closeGuideModal() {
    $('#guideModal').classList.add('hidden');
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {}
  }

  // Rendering Functions
  function renderProfile() {
    const name = state.profile.name || 'البيبي';
    $('#babyNameBadge').textContent = name;
    $('#babyAgeText').textContent = getBabyAgeText(state.profile.dob);
    $('#greetingMessage').textContent = getGreetingText();

    $('#babyNameInput').value = state.profile.name || '';
    $('#babyDobInput').value = state.profile.dob || '';
    $('#feedReminderHours').value = String(state.profile.feedReminderHours || 3);

    // Sync bottle segmented control with saved state
    $$('.seg-btn[data-btype]').forEach((b) => {
      b.classList.toggle('active', b.dataset.btype === state.selectedBottleType);
    });
    updateBottleTypeHint();
  }

  function updateBottleTypeHint() {
    const el = $('#bottleTypeHint');
    if (!el) return;
    if (state.selectedBottleType === 'pump') {
      el.textContent = 'لتسجيل كمية اللبن اللي شفطتيه وتخزنيه (مش بيتحسب ضمن رضعات البيبي اليومية).';
    } else if (state.selectedBottleType === 'expressed') {
      el.textContent = 'البيبي شرب حليب طبيعي مشفوط في الببرونة — بيتحسب ضمن رضعات النهاردة.';
    } else {
      el.textContent = 'رضعة لبن صناعي — بتتحسب ضمن رضعات النهاردة.';
    }
  }

  function renderTimers() {
    const af = state.activeFeed;
    const { right, left, total } = getFeedElapsed();

    $('#feedTimerDisplay').textContent = formatMMSS(total);
    $('#rightSideTotal').textContent = formatMMSS(right);
    $('#leftSideTotal').textContent = formatMMSS(left);

    const statusTag = $('#feedStatusTag');
    if (af.status === 'running') {
      statusTag.textContent = af.activeSide === 'right' ? 'جاري • اليمين' : 'جاري • الشمال';
      statusTag.classList.add('running');
    } else if (af.status === 'paused') {
      statusTag.textContent = 'متوقف مؤقتاً';
      statusTag.classList.remove('running');
    } else {
      statusTag.textContent = 'جاهز';
      statusTag.classList.remove('running');
    }

    const lastBreast = getLatestEntry((e) => e.type === 'breast');
    const recommendedSide =
      af.status === 'idle' && lastBreast
        ? lastBreast.lastSide === 'right'
          ? 'left'
          : 'right'
        : null;

    const btnR = $('#btnRightBreast');
    const btnL = $('#btnLeftBreast');

    btnR.classList.toggle('active', af.status === 'running' && af.activeSide === 'right');
    btnL.classList.toggle('active', af.status === 'running' && af.activeSide === 'left');
    btnR.classList.toggle('recommended', recommendedSide === 'right');
    btnL.classList.toggle('recommended', recommendedSide === 'left');

    $('#rightBtnState').textContent =
      af.status === 'running' && af.activeSide === 'right'
        ? 'اضغطي للإيقاف المؤقت'
        : recommendedSide === 'right'
        ? 'ابدأ من هنا المرة دي'
        : 'ابدأ';

    $('#leftBtnState').textContent =
      af.status === 'running' && af.activeSide === 'left'
        ? 'اضغطي للإيقاف المؤقت'
        : recommendedSide === 'left'
        ? 'ابدأ من هنا المرة دي'
        : 'ابدأ';

    const hasTime = total > 0 || af.status !== 'idle';
    $('#btnPauseFeed').disabled = af.status !== 'running';
    $('#btnSaveFeed').disabled = !hasTime;
    $('#btnResetFeed').disabled = !hasTime;

    // Sleep timer
    const sl = state.activeSleep;
    const sleepTag = $('#sleepStatusTag');
    const sleepBtn = $('#btnToggleSleep');
    if (sl.running && sl.startedAt) {
      $('#sleepTimerDisplay').textContent = formatHHMMSS(Date.now() - sl.startedAt);
      sleepTag.textContent = 'نايم الآن';
      sleepBtn.textContent = 'البيبي صحى — إيقاف';
      sleepBtn.classList.add('active');
    } else {
      $('#sleepTimerDisplay').textContent = '00:00:00';
      sleepTag.textContent = 'صاحي';
      sleepBtn.textContent = 'البيبي نام — ابدأ';
      sleepBtn.classList.remove('active');
    }

    // Time since last feed (breast or bottle/expressed)
    const lastFeed = getLatestEntry(
      (e) => e.type === 'breast' || (e.type === 'bottle' && e.bottleType !== 'pump')
    );
    if (lastFeed) {
      const diffMs = Math.max(0, Date.now() - lastFeed.timestamp);
      $('#sinceLastFeedVal').textContent = formatDurationShort(diffMs);
      const reminderMs = (state.profile.feedReminderHours || 3) * 3600000;
      const sideText =
        lastFeed.type === 'breast'
          ? `آخر رضعة طبيعي كانت من ${lastFeed.lastSide === 'right' ? 'اليمين' : 'الشمال'} الساعة ${formatTimeAr(lastFeed.timestamp)}.`
          : `آخر ببرونة (${lastFeed.amountMl} مل) كانت الساعة ${formatTimeAr(lastFeed.timestamp)}.`;
      const overdue = diffMs >= reminderMs ? ' ممكن يكون جاع دلوقتي 🍼' : '';
      $('#lastFeedHint').textContent = sideText + overdue;
    } else {
      $('#sinceLastFeedVal').textContent = '--';
      $('#lastFeedHint').textContent = 'لسه مسجلناش أول رضعة النهاردة — ابدئي من الزرار اللي تحت.';
    }

    if (lastBreast) {
      const nextName = lastBreast.lastSide === 'right' ? 'الشمال' : 'اليمين';
      $('#recommendedSideHint').textContent = `آخر رضعة انتهت من ${
        lastBreast.lastSide === 'right' ? 'اليمين' : 'الشمال'
      } — المرة الجاية الأفضل تبدئي من ${nextName}.`;
    } else {
      $('#recommendedSideHint').textContent =
        'ابدئي من أي جنب، والمؤقت هيحفظ تلقائي عشان متتلخبطيش المرة الجاية.';
    }
  }

  function renderSummary() {
    const now = Date.now();
    const todayEntries = state.entries.filter((e) => isSameDay(e.timestamp, now));

    const feedsToday = todayEntries.filter(
      (e) => e.type === 'breast' || (e.type === 'bottle' && e.bottleType !== 'pump')
    );
    const nursingMs = todayEntries
      .filter((e) => e.type === 'breast')
      .reduce((sum, e) => sum + (e.totalMs || 0), 0);

    const sleepMs = todayEntries
      .filter((e) => e.type === 'sleep')
      .reduce((sum, e) => sum + (e.durationMs || 0), 0);

    const diapersToday = todayEntries.filter((e) => e.type === 'diaper');
    const wetCount = diapersToday.filter((d) => d.kind === 'wet' || d.kind === 'both').length;
    const dirtyCount = diapersToday.filter((d) => d.kind === 'dirty' || d.kind === 'both').length;

    $('#statFeedsCount').textContent = feedsToday.length;
    const nursingMins = nursingMs > 0 && nursingMs < 60000 ? '< 1' : Math.round(nursingMs / 60000);
    $('#statNursingMins').textContent = `${nursingMins} د`;
    $('#statSleepHours').textContent = `${(sleepMs / 3600000).toFixed(1)} س`;
    $('#statDiapersCount').textContent = diapersToday.length;
    $('#diaperTodayBreakdown').textContent = `${wetCount} مبلول • ${dirtyCount} كاكا`;

    const lastSleep = getLatestEntry((e) => e.type === 'sleep');
    $('#lastSleepHint').textContent = lastSleep
      ? `آخر نومة: ${formatDurationShort(lastSleep.durationMs)} (صحى ${formatTimeAr(lastSleep.timestamp)})`
      : 'مفيش نومة مسجلة لسه';

    const lastDiaper = getLatestEntry((e) => e.type === 'diaper');
    if (lastDiaper) {
      const k = lastDiaper.kind === 'wet' ? 'مبلولة' : lastDiaper.kind === 'dirty' ? 'كاكا' : 'الاتنين';
      $('#lastDiaperHint').textContent = `آخر حفاضة: ${k} الساعة ${formatTimeAr(lastDiaper.timestamp)}`;
    } else {
      $('#lastDiaperHint').textContent = 'اضغطي ضغطة واحدة للتسجيل السريع';
    }
  }

  function renderTimeline() {
    const dateFilter = $('#timelineDateFilter').value;
    const typeFilter = $('#timelineTypeFilter').value;
    const now = Date.now();
    const yest = getYesterdayStart();

    let list = state.entries.slice().sort((a, b) => b.timestamp - a.timestamp);
    if (dateFilter === 'today') list = list.filter((e) => isSameDay(e.timestamp, now));
    if (dateFilter === 'yesterday') list = list.filter((e) => isSameDay(e.timestamp, yest));
    if (typeFilter !== 'all') list = list.filter((e) => e.type === typeFilter);

    $('#timelineCountBadge').textContent = list.length;

    const container = $('#timelineContainer');
    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div style="font-size:1.8rem">🐣</div>
          <p>مفيش سجلات في الفلتر ده لسه.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = list
      .map((e) => {
        let icon = '•';
        let bg = 'var(--surface-soft)';
        let title = '';
        let meta = '';

        if (e.type === 'breast') {
          icon = '🤱';
          bg = 'var(--primary-soft)';
          title = `رضاعة طبيعي (${formatDurationShort(e.totalMs || 0)})`;
          meta = `يمين: ${formatMMSS(e.rightMs || 0)} • شمال: ${formatMMSS(e.leftMs || 0)}`;
        } else if (e.type === 'bottle') {
          icon = e.bottleType === 'pump' ? '🧴' : '🍼';
          bg = 'var(--accent-soft)';
          const label =
            e.bottleType === 'formula'
              ? 'رضعة صناعي'
              : e.bottleType === 'expressed'
              ? 'طبيعي مشفوط'
              : 'شفط حليب (تخزين)';
          title = `${label} — ${e.amountMl} مل`;
          meta = 'كمية مسجلة';
        } else if (e.type === 'sleep') {
          icon = '😴';
          bg = 'var(--sleep-soft)';
          title = `نوم (${formatDurationShort(e.durationMs || 0)})`;
          meta = e.startedAt ? `من ${formatTimeAr(e.startedAt)} إلى ${formatTimeAr(e.timestamp)}` : '';
        } else if (e.type === 'diaper') {
          icon = e.kind === 'wet' ? '💧' : e.kind === 'dirty' ? '💩' : '✨';
          bg = 'var(--diaper-soft)';
          title =
            e.kind === 'wet'
              ? 'حفاضة مبلولة'
              : e.kind === 'dirty'
              ? 'حفاضة كاكا'
              : 'حفاضة مبلولة وكاكا';
          meta = 'تغيير حفاضة';
        } else if (e.type === 'health') {
          icon = e.subType === 'med' ? '💊' : '📈';
          bg = 'var(--primary-soft)';
          if (e.subType === 'med') {
            title = escapeHtml(e.label || 'فيتامين / دواء');
            meta = 'فيتامين / دواء';
          } else {
            const parts = [];
            if (e.weight) parts.push(`الوزن: ${e.weight} كجم`);
            if (e.height) parts.push(`الطول: ${e.height} سم`);
            if (e.head) parts.push(`الرأس: ${e.head} سم`);
            if (e.temp) parts.push(`الحرارة: ${e.temp}°C`);
            title = parts.join(' • ') || 'ملاحظة صحية';
            meta = escapeHtml(e.note || 'قياس نمو وصحة');
          }
        }

        const timeLabel = isSameDay(e.timestamp, now)
          ? formatTimeAr(e.timestamp)
          : `${formatDateAr(e.timestamp)} • ${formatTimeAr(e.timestamp)}`;

        return `
          <div class="timeline-item">
            <div class="tl-left">
              <div class="tl-icon" style="background:${bg}">${icon}</div>
              <div>
                <p class="tl-title">${title}</p>
                <p class="tl-meta">${meta}</p>
              </div>
            </div>
            <div class="tl-right">
              <span class="tl-time">${timeLabel}</span>
              <button class="delete-btn" type="button" data-delete="${escapeHtml(e.id)}" title="حذف" aria-label="حذف السجل">🗑️</button>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => deleteEntry(btn.dataset.delete));
    });
  }

  function renderGrowthHistory() {
    const list = state.entries
      .filter((e) => e.type === 'health')
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 15);

    const container = $('#latestGrowthList');
    if (list.length === 0) {
      container.innerHTML = `<p class="card-hint">لسه مسجلناش أي قياسات أو فيتامينات. جربي تضغطي على "فيدروب" فوق أو تسجلي وزن البيبي.</p>`;
      return;
    }

    container.innerHTML = list
      .map((e) => {
        let text = escapeHtml(e.label || '');
        if (e.subType === 'measure') {
          const parts = [];
          if (e.weight) parts.push(`⚖️ ${e.weight} كجم`);
          if (e.height) parts.push(`📏 ${e.height} سم`);
          if (e.head) parts.push(`🧠 ${e.head} سم`);
          if (e.temp) parts.push(`🌡️ ${e.temp}°C`);
          if (e.note) parts.push(`(${escapeHtml(e.note)})`);
          text = parts.join(' • ');
        }
        return `
          <div class="growth-row">
            <span>${text}</span>
            <div class="growth-row-right">
              <span class="tl-time">${formatDateAr(e.timestamp)} ${formatTimeAr(e.timestamp)}</span>
              <button class="delete-btn" type="button" data-delete="${escapeHtml(e.id)}" title="حذف" aria-label="حذف السجل">🗑️</button>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => deleteEntry(btn.dataset.delete));
    });
  }

  let activeTipCat = 'all';
  function renderTips() {
    const filtered = activeTipCat === 'all' ? TIPS : TIPS.filter((t) => t.cat === activeTipCat);
    $('#tipsGrid').innerHTML = filtered
      .map(
        (t) => `
        <article class="tip-card ${t.safety ? 'safety' : ''}">
          <div class="tip-card-head">
            <span>${t.icon}</span>
            <h3>${t.title}</h3>
          </div>
          <p>${t.body}</p>
        </article>
      `
      )
      .join('');
  }

  function renderDailyTip() {
    const tip = TIPS[quickTipIndex];
    $('#dailyQuickTip').textContent = `${tip.icon} ${tip.title}: ${tip.body}`;
  }

  function renderAll() {
    sortEntries();
    applyNightMode();
    renderProfile();
    renderTimers();
    renderSummary();
    renderTimeline();
    renderGrowthHistory();
  }

  // Share Summary (WhatsApp / Doctor ready)
  function buildShareSummary() {
    const now = Date.now();
    const name = state.profile.name || 'البيبي';
    const today = state.entries.filter((e) => isSameDay(e.timestamp, now));

    const breast = today.filter((e) => e.type === 'breast');
    const bottles = today.filter((e) => e.type === 'bottle' && e.bottleType !== 'pump');
    const nursingMin = Math.round(breast.reduce((s, e) => s + (e.totalMs || 0), 0) / 60000);
    const totalMl = bottles.reduce((s, e) => s + (e.amountMl || 0), 0);
    const sleepMs = today.filter((e) => e.type === 'sleep').reduce((s, e) => s + (e.durationMs || 0), 0);
    const diapers = today.filter((e) => e.type === 'diaper');
    const wet = diapers.filter((d) => d.kind === 'wet' || d.kind === 'both').length;
    const dirty = diapers.filter((d) => d.kind === 'dirty' || d.kind === 'both').length;
    const meds = today.filter((e) => e.type === 'health' && e.subType === 'med').map((m) => m.label);
    const lastMeasure = getLatestEntry((e) => e.type === 'health' && e.subType === 'measure');

    const lines = [
      `📋 ملخص يوم ${name} (${formatDateAr(now)})`,
      `• الرضاعة الطبيعية: ${breast.length} مرات (${nursingMin} دقيقة إجمالي)`,
      bottles.length ? `• الببرونة: ${bottles.length} مرات (${totalMl} مل إجمالي)` : null,
      `• النوم: ${formatDurationShort(sleepMs)}`,
      `• الحفاضات: ${diapers.length} إجمالي (${wet} مبلولة، ${dirty} كاكا)`,
      meds.length ? `• الفيتامينات/الأدوية: ${meds.join('، ')}` : null,
      lastMeasure?.weight ? `• آخر وزن مسجل: ${lastMeasure.weight} كجم` : null,
      lastMeasure?.temp ? `• آخر حرارة مسجلة: ${lastMeasure.temp}°C` : null,
      '',
      '— تم الإرسال من تطبيق نونو 🤍',
    ].filter(Boolean);

    return lines.join('\n');
  }

  // Backup Export / Import
  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nono-backup-${toLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تحميل النسخة الاحتياطية ✅');
  }

  function importBackup(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.entries)) throw new Error('Invalid');
        state = {
          ...structuredClone(DEFAULT_STATE),
          ...parsed,
          profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
          activeFeed: { ...DEFAULT_STATE.activeFeed, ...(parsed.activeFeed || {}) },
          activeSleep: { ...DEFAULT_STATE.activeSleep, ...(parsed.activeSleep || {}) },
          entries: parsed.entries.filter((item) => item && item.id && typeof item.timestamp === 'number'),
        };
        sortEntries();
        saveState();
        renderAll();
        showToast('تم استرجاع البيانات بنجاح 🎉');
      } catch {
        showToast('الملف مش صحيح — جربي ملف نسخة احتياطية من نونو');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function loadDemoData() {
    const now = Date.now();
    const min = 60 * 1000;
    const hr = 60 * min;
    state.profile = {
      name: 'زين',
      dob: toLocalDateString(now - 26 * 24 * hr),
      feedReminderHours: 3,
    };
    state.entries = [
      { id: uid(), type: 'breast', timestamp: now - 40 * min, startedAt: now - 60 * min, rightMs: 11 * min, leftMs: 9 * min, totalMs: 20 * min, firstSide: 'right', lastSide: 'left' },
      { id: uid(), type: 'diaper', timestamp: now - 55 * min, kind: 'both' },
      { id: uid(), type: 'sleep', timestamp: now - 70 * min, startedAt: now - 2.4 * hr, durationMs: 1.2 * hr },
      { id: uid(), type: 'health', subType: 'med', timestamp: now - 3 * hr, label: 'فيتامين د (فيدروب - 4 نقط)' },
      { id: uid(), type: 'breast', timestamp: now - 3.3 * hr, startedAt: now - 3.63 * hr, rightMs: 8 * min, leftMs: 12 * min, totalMs: 20 * min, firstSide: 'left', lastSide: 'right' },
      { id: uid(), type: 'diaper', timestamp: now - 3.5 * hr, kind: 'wet' },
      { id: uid(), type: 'bottle', timestamp: now - 5.5 * hr, bottleType: 'expressed', amountMl: 60 },
      { id: uid(), type: 'health', subType: 'measure', timestamp: now - 24 * hr, weight: 3.85, height: 52, head: 36, temp: 36.7, note: 'كشف عند الدكتور' },
    ];
    sortEntries();
    saveState();
    renderAll();
    showToast('تم إضافة بيانات تجريبية لـ "زين" (26 يوم) 👶');
  }

  // Event Binding
  function bindEvents() {
    // Navigation
    $$('.nav-tab, .bottom-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Night mode
    $('#nightModeToggle').addEventListener('click', () => {
      state.nightMode = !state.nightMode;
      saveState();
      applyNightMode();
      showToast(state.nightMode ? 'وضع الليل شغال — مريح لعينيكم 🌙' : 'رجعنا لوضع النهار ☀️');
    });

    // Toast Undo
    $('#toastUndoBtn').addEventListener('click', undoLastDelete);

    // Breastfeeding buttons
    $('#btnRightBreast').addEventListener('click', () => startOrSwitchBreast('right'));
    $('#btnLeftBreast').addEventListener('click', () => startOrSwitchBreast('left'));
    $('#btnPauseFeed').addEventListener('click', pauseFeed);
    $('#btnSaveFeed').addEventListener('click', saveFeed);
    $('#btnResetFeed').addEventListener('click', resetFeed);

    // Manual / Past Entry Modal triggers
    $('#homeAddPastBtn').addEventListener('click', () => openPastEntryModal('breast'));
    $('#timelineAddPastBtn').addEventListener('click', () => openPastEntryModal('breast'));
    $('#growthAddPastMedBtn').addEventListener('click', () => openPastEntryModal('med'));
    $('#pastTypeSelect').addEventListener('change', syncPastFields);
    $('#closePastModal').addEventListener('click', closePastEntryModal);
    $('#cancelPastModalBtn').addEventListener('click', closePastEntryModal);
    $('#pastEntryModal').addEventListener('click', (e) => {
      if (e.target === $('#pastEntryModal')) closePastEntryModal();
    });
    $('#pastEntryForm').addEventListener('submit', handlePastEntrySubmit);
    $$('#pastMedQuickChips [data-pickmed]').forEach((chip) => {
      chip.addEventListener('click', () => {
        $('#pastMedName').value = chip.dataset.pickmed;
      });
    });

    // Sleep toggle
    $('#btnToggleSleep').addEventListener('click', toggleSleep);

    // Diaper quick buttons
    $$('.diaper-btn').forEach((btn) => {
      btn.addEventListener('click', () => logDiaper(btn.dataset.diaper));
    });

    // Bottle segmented control & form
    $$('.seg-btn[data-btype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedBottleType = btn.dataset.btype;
        $$('.seg-btn[data-btype]').forEach((b) => b.classList.toggle('active', b === btn));
        updateBottleTypeHint();
        saveState();
      });
    });
    $('#bottleForm').addEventListener('submit', logBottle);

    // Daily quick tip buttons
    $('#nextQuickTipBtn').addEventListener('click', () => {
      quickTipIndex = (quickTipIndex + 1) % TIPS.length;
      renderDailyTip();
    });
    $('#openTipsPopupBtn').addEventListener('click', () => {
      popupTipIndex = quickTipIndex;
      openGuideModal('baby');
    });

    // Timeline filters
    $('#timelineDateFilter').addEventListener('change', renderTimeline);
    $('#timelineTypeFilter').addEventListener('change', renderTimeline);

    // Health & meds
    $$('.med-btn').forEach((btn) => {
      btn.addEventListener('click', () => logMed(btn.dataset.med));
    });
    $('#customMedForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#customMedInput');
      if (!input.value.trim()) {
        showToast('اكتبي اسم الدواء أو الفيتامين الأول');
        return;
      }
      logMed(input.value.trim());
      input.value = '';
    });
    $('#healthForm').addEventListener('submit', logHealth);

    // Tips category chips
    $$('#tipsCategoryBar .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        activeTipCat = chip.dataset.tipcat;
        $$('#tipsCategoryBar .chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderTips();
      });
    });

    // Guide / Pop-up Tips Modal
    $('#openGuideBtn').addEventListener('click', () => openGuideModal('app'));
    $('#tipsShowGuideBtn').addEventListener('click', () => openGuideModal('app'));
    $('#closeGuideModal').addEventListener('click', closeGuideModal);
    $('#guideGotItBtn').addEventListener('click', closeGuideModal);
    $('#guideModal').addEventListener('click', (e) => {
      if (e.target === $('#guideModal')) closeGuideModal();
    });
    $$('[data-guidetab]').forEach((tab) => {
      tab.addEventListener('click', () => switchGuideTab(tab.dataset.guidetab));
    });
    $('#popupNextTipBtn').addEventListener('click', () => {
      popupTipIndex = (popupTipIndex + 1) % TIPS.length;
      renderPopupTip();
    });
    $('#popupPrevTipBtn').addEventListener('click', () => {
      popupTipIndex = (popupTipIndex - 1 + TIPS.length) % TIPS.length;
      renderPopupTip();
    });

    // Profile form
    $('#profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.profile.name = $('#babyNameInput').value.trim() || 'البيبي';
      state.profile.dob = $('#babyDobInput').value;
      state.profile.feedReminderHours = Number($('#feedReminderHours').value) || 3;
      saveState();
      renderProfile();
      renderTimers();
      showToast('تم حفظ بيانات النونو 🤍');
    });

    // Backup & clear (uses custom Confirm Modal instead of window.confirm)
    $('#exportJsonBtn').addEventListener('click', exportBackup);
    $('#importJsonInput').addEventListener('change', importBackup);
    $('#loadDemoDataBtn').addEventListener('click', loadDemoData);
    $('#clearAllDataBtn').addEventListener('click', () => {
      openConfirmModal(
        'مسح كل البيانات',
        'متأكدة إنك عايزة تمسحي كل السجلات والإعدادات نهائياً من الجهاز ده؟',
        () => {
          state = structuredClone(DEFAULT_STATE);
          saveState();
          renderAll();
          showToast('تم مسح كل البيانات');
        }
      );
    });

    // Custom Confirm Modal events
    $('#closeConfirmModal').addEventListener('click', closeConfirmModal);
    $('#confirmCancelBtn').addEventListener('click', closeConfirmModal);
    $('#confirmModal').addEventListener('click', (e) => {
      if (e.target === $('#confirmModal')) closeConfirmModal();
    });
    $('#confirmOkBtn').addEventListener('click', () => {
      const fn = pendingConfirmAction;
      closeConfirmModal();
      if (typeof fn === 'function') fn();
    });

    // Share summary modal
    const modal = $('#shareModal');
    $('#shareSummaryBtn').addEventListener('click', () => {
      $('#shareSummaryText').value = buildShareSummary();
      modal.classList.remove('hidden');
    });
    const closeModal = () => modal.classList.add('hidden');
    $('#closeShareModal').addEventListener('click', closeModal);
    $('#closeShareModalBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    $('#copySummaryBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#shareSummaryText').value);
        showToast('تم نسخ الملخص — جاهز تبعتيه على واتساب 📋');
      } catch {
        $('#shareSummaryText').select();
        document.execCommand('copy');
        showToast('تم نسخ الملخص');
      }
    });
  }

  // Automatic In-App PWA Install Prompt
  let deferredInstallPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIosSafari() {
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    return isIos && isSafari;
  }

  function initInstallPrompt() {
    const banner = $('#installBanner');
    const text = $('#installBannerText');
    const installBtn = $('#installAppBtn');
    const dismissBtn = $('#dismissInstallBtn');
    if (!banner || isStandaloneMode()) return;

    const DISMISS_KEY = 'nono_install_dismissed_at';
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      // Respect "لاحقاً" for 24 hours
      if (dismissedAt && Date.now() - dismissedAt < 24 * 3600 * 1000) return;
    } catch {}

    const showBanner = (mode) => {
      if (isStandaloneMode()) return;
      if (mode === 'ios') {
        text.textContent = 'على الآيفون: اضغط زرار المشاركة ⬆️ تحت وبعدين «Add to Home Screen».';
        installBtn.classList.add('hidden');
      } else {
        text.textContent = 'افتحه في ثانية بضغطة واحدة — ويشتغل أوفلاين من غير نت!';
        installBtn.classList.remove('hidden');
      }
      banner.classList.remove('hidden');
    };

    // Android / Chrome / Edge native install prompt capture
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      showBanner('native');
    });

    installBtn.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      banner.classList.add('hidden');
      if (outcome === 'accepted') {
        showToast('تم تثبيت «نونو» على موبايلك 🎉');
      }
    });

    dismissBtn.addEventListener('click', () => {
      banner.classList.add('hidden');
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {}
    });

    window.addEventListener('appinstalled', () => {
      banner.classList.add('hidden');
      deferredInstallPrompt = null;
      showToast('نورت شاشتك الرئيسية يا نونو 🤍');
    });

    // iOS Safari doesn't fire beforeinstallprompt, so show quick guide automatically
    if (isIosSafari()) {
      setTimeout(() => showBanner('ios'), 900);
    }
  }

  // Init
  function init() {
    renderDailyTip();
    renderAll();
    renderTips();
    bindEvents();
    initInstallPrompt();

    // Show welcome pop-up tips & app guide once for new visitors
    try {
      if (!localStorage.getItem(GUIDE_SEEN_KEY)) {
        setTimeout(() => openGuideModal('app'), 450);
      }
    } catch {}

    // Update live timers every second
    clearInterval(timerInterval);
    timerInterval = setInterval(renderTimers, 1000);

    // Register service worker for offline PWA support
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
