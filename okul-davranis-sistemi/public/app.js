/* Davranış Takip — Okul Ödül ve Disiplin Sistemi (Multi-Tenant + Firebase Firestore + Veli Portalı) */
const SCHOOL_ID_KEY = 'davranis_takip_active_school_id';
let activeSchoolId = sanitizeSchoolId(localStorage.getItem(SCHOOL_ID_KEY) || window.FIRESTORE_SCHOOL_DOC || 'main');
function getStorageKey(schoolId = activeSchoolId) {
  return `davranis_takip_state_v2_${sanitizeSchoolId(schoolId)}`;
}
function sanitizeSchoolId(raw) {
  const s = String(raw || 'main').trim().toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'main';
}
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

// Default 21 behavior categories inspired by the reference Amel Defteri app
const DEFAULT_CATEGORIES = [
  // Ödül (10)
  { id: 'c_r1', name: 'Arkadaşına yardım', type: 'reward', points: 5, active: true },
  { id: 'c_r2', name: 'Öğretmene yardım', type: 'reward', points: 5, active: true },
  { id: 'c_r3', name: 'Temizlik ve düzen', type: 'reward', points: 5, active: true },
  { id: 'c_r4', name: 'Diğer Olumlu Davranış', type: 'reward', points: 5, active: true },
  { id: 'c_r5', name: 'Sosyal sorumluluk', type: 'reward', points: 10, active: true },
  { id: 'c_r6', name: 'Okul etkinliğine katkı', type: 'reward', points: 10, active: true },
  { id: 'c_r7', name: 'Örnek davranış', type: 'reward', points: 10, active: true },
  { id: 'c_r8', name: 'Sorumluluk alma', type: 'reward', points: 10, active: true },
  { id: 'c_r9', name: 'Liderlik', type: 'reward', points: 15, active: true },
  { id: 'c_r10', name: 'Başarı', type: 'reward', points: 15, active: true },
  // Ceza / Disiplin (11)
  { id: 'c_p1', name: 'Derse geç kalma', type: 'penalty', points: 5, active: true },
  { id: 'c_p2', name: 'Derse hazırlıksız gelme', type: 'penalty', points: 5, active: true },
  { id: 'c_p3', name: 'Diğer Olumsuz Davranış', type: 'penalty', points: 5, active: true },
  { id: 'c_p4', name: 'Ders düzenini bozma', type: 'penalty', points: 10, active: true },
  { id: 'c_p5', name: 'İzinsiz telefon kullanımı', type: 'penalty', points: 10, active: true },
  { id: 'c_p6', name: 'Kurallara uymama', type: 'penalty', points: 10, active: true },
  { id: 'c_p7', name: 'Saygısız davranış', type: 'penalty', points: 15, active: true },
  { id: 'c_p8', name: 'Arkadaşına karşı uygunsuz davranış', type: 'penalty', points: 15, active: true },
  { id: 'c_p9', name: 'Hakaret', type: 'penalty', points: 25, active: true },
  { id: 'c_p10', name: 'Okul eşyasına zarar verme', type: 'penalty', points: 25, active: true },
  { id: 'c_p11', name: 'Kavga', type: 'penalty', points: 30, active: true }
];

function buildDemoState() {
  const now = new Date();
  const daysAgo = (d, h = 10) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    dt.setHours(h, Math.floor(Math.random() * 50), 0, 0);
    return dt.toISOString();
  };

  const students = [
    { id: 's1', no: '101', firstName: 'Ahmet', lastName: 'Yılmaz', className: '9/A', field: 'Bilişim Teknolojileri', studentPhone: '0530 101 00 01', parentName: 'Mehmet Yılmaz', parentPhone: '0532 101 00 01', notes: 'Sınıf başkanlığına aday, düzenli.', photo: '', active: true },
    { id: 's2', no: '102', firstName: 'Zeynep', lastName: 'Kaya', className: '9/A', field: 'Bilişim Teknolojileri', studentPhone: '0530 102 00 02', parentName: 'Fatma Kaya', parentPhone: '0532 102 00 02', notes: 'TÜBİTAK proje ekibinde.', photo: '', active: true },
    { id: 's3', no: '103', firstName: 'Emre', lastName: 'Demir', className: '9/A', field: 'Bilişim Teknolojileri', studentPhone: '', parentName: 'Hasan Demir', parentPhone: '0532 103 00 03', notes: '', photo: '', active: true },
    { id: 's4', no: '104', firstName: 'Elif', lastName: 'Çelik', className: '9/A', field: 'Bilişim Teknolojileri', studentPhone: '', parentName: 'Zehra Çelik', parentPhone: '0532 104 00 04', notes: '', photo: '', active: true },
    { id: 's5', no: '201', firstName: 'Mehmet', lastName: 'Şahin', className: '10/A', field: 'Elektrik-Elektronik', studentPhone: '', parentName: 'Ali Şahin', parentPhone: '0532 201 00 05', notes: '', photo: '', active: true },
    { id: 's6', no: '202', firstName: 'Defne', lastName: 'Yıldız', className: '10/A', field: 'Elektrik-Elektronik', studentPhone: '', parentName: 'Selma Yıldız', parentPhone: '0532 202 00 06', notes: '', photo: '', active: true },
    { id: 's7', no: '203', firstName: 'Kerem', lastName: 'Aydın', className: '10/A', field: 'Elektrik-Elektronik', studentPhone: '', parentName: 'Murat Aydın', parentPhone: '0532 203 00 07', notes: '', photo: '', active: true },
    { id: 's8', no: '204', firstName: 'Ayşe', lastName: 'Özdemir', className: '10/A', field: 'Elektrik-Elektronik', studentPhone: '', parentName: 'Emine Özdemir', parentPhone: '0532 204 00 08', notes: '', photo: '', active: true },
    { id: 's9', no: '301', firstName: 'Yusuf', lastName: 'Arslan', className: '11/B', field: 'Çocuk Gelişimi', studentPhone: '', parentName: 'İbrahim Arslan', parentPhone: '0532 301 00 09', notes: '', photo: '', active: true },
    { id: 's10', no: '302', firstName: 'Ece', lastName: 'Doğan', className: '11/B', field: 'Çocuk Gelişimi', studentPhone: '', parentName: 'Hülya Doğan', parentPhone: '0532 302 00 10', notes: '', photo: '', active: true },
    { id: 's11', no: '303', firstName: 'Mert', lastName: 'Koç', className: '11/B', field: 'Çocuk Gelişimi', studentPhone: '', parentName: 'Kemal Koç', parentPhone: '0532 303 00 11', notes: '', photo: '', active: true },
    { id: 's12', no: '304', firstName: 'Selin', lastName: 'Kurt', className: '11/B', field: 'Çocuk Gelişimi', studentPhone: '', parentName: 'Aynur Kurt', parentPhone: '0532 304 00 12', notes: '', photo: '', active: true }
  ];

  const records = [
    { id: 'r1', studentId: 's2', type: 'reward', categoryId: 'c_r10', categoryName: 'Başarı', points: 15, note: 'TÜBİTAK proje sunumunda yüksek başarı.', teacher: 'Mustafa Ersoy', createdAt: daysAgo(0, 10) },
    { id: 'r2', studentId: 's6', type: 'reward', categoryId: 'c_r9', categoryName: 'Liderlik', points: 15, note: 'Sınıf temizlik ekibini organize etti.', teacher: 'Ayten Karahan', createdAt: daysAgo(0, 11) },
    { id: 'r3', studentId: 's3', type: 'penalty', categoryId: 'c_p5', categoryName: 'İzinsiz telefon kullanımı', points: 10, note: 'Ders sırasında telefon kullandı.', teacher: 'Hakan Güler', createdAt: daysAgo(0, 12) },
    { id: 'r4', studentId: 's10', type: 'reward', categoryId: 'c_r5', categoryName: 'Sosyal sorumluluk', points: 10, note: 'Kütüphane kitap tasnifine katıldı.', teacher: 'Fatma Uçar', createdAt: daysAgo(1, 14) },
    { id: 'r5', studentId: 's1', type: 'reward', categoryId: 'c_r1', categoryName: 'Arkadaşına yardım', points: 5, note: 'Yeni gelen öğrenciye rehberlik etti.', teacher: 'Mustafa Ersoy', createdAt: daysAgo(2, 9) },
    { id: 'r6', studentId: 's7', type: 'penalty', categoryId: 'c_p1', categoryName: 'Derse geç kalma', points: 5, note: 'İlk derse 15 dakika geç kaldı.', teacher: 'Hakan Güler', createdAt: daysAgo(2, 8) },
    { id: 'r7', studentId: 's4', type: 'reward', categoryId: 'c_r7', categoryName: 'Örnek davranış', points: 10, note: 'Okul bahçesini düzenli tuttu.', teacher: 'Ayten Karahan', createdAt: daysAgo(3, 13) },
    { id: 'r8', studentId: 's11', type: 'penalty', categoryId: 'c_p4', categoryName: 'Ders düzenini bozma', points: 10, note: 'Tekrarlayan uyarıya rağmen konuşma.', teacher: 'Hakan Güler', createdAt: daysAgo(4, 11) },
    { id: 'r9', studentId: 's2', type: 'reward', categoryId: 'c_r8', categoryName: 'Sorumluluk alma', points: 10, note: 'Pano hazırlığını zamanında tamamladı.', teacher: 'Fatma Uçar', createdAt: daysAgo(5, 15) },
    { id: 'r10', studentId: 's8', type: 'reward', categoryId: 'c_r6', categoryName: 'Okul etkinliğine katkı', points: 10, note: 'Tören sunuculuğu yaptı.', teacher: 'Mustafa Ersoy', createdAt: daysAgo(6, 10) }
  ];

  return {
    config: {
      schoolName: 'Örnek Anadolu Lisesi',
      schoolShort: 'DAVRANIŞ TAKİP',
      academicYear: '2026-2027',
      teacherName: 'Mustafa Ersoy',
      teacherRole: 'Okul Müdürü · YÖNETİCİ',
      vdsUrl: '',
      vdsApiKey: '',
      autoSync: false,
      lastSyncAt: null
    },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    classes: ['9/A', '10/A', '11/B'],
    users: [],
    students,
    records,
    auditLogs: [
      { id: 'a1', at: daysAgo(6, 9), user: 'Sistem', action: 'Kurulum', detail: 'Demo verileri yüklendi (12 öğrenci, 10 kayıt).' }
    ],
    pendingSync: 0
  };
}

let state = loadState();
let homePeriod = 'month';
let studentStatusFilter = 'active';
let classFilter = 'ALL';
let polarityFilter = 'all';
let currentReportType = 'class';
let scoreDraft = { type: 'reward', categoryId: null, points: 5 };
let parsedImportRows = [];
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbUser = null;
let fbReady = false;
let fbLastSyncAt = null;
let fbSyncTimer = null;
let fbUnsubscribe = null;
let fbSuppressLocalPush = false;
let photoMatchItems = [];
let parentViewOnly = false;

function loadState(schoolId = activeSchoolId) {
  const sid = sanitizeSchoolId(schoolId);
  try {
    const raw = localStorage.getItem(getStorageKey(sid)) ||
      (sid === 'main' ? localStorage.getItem('davranis_takip_state_v1') : null);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.categories)) {
        if (!Array.isArray(parsed.classes)) {
          parsed.classes = [...new Set(parsed.students.map((s) => s.className).filter(Boolean))];
        }
        if (!Array.isArray(parsed.users)) parsed.users = [];
        return parsed;
      }
    }
  } catch (e) {
    console.warn('State okunamadı:', e);
  }
  return buildDemoState();
}

function saveState(markPending = false) {
  if (markPending) {
    state.pendingSync = (state.pendingSync || 0) + 1;
  }
  try {
    localStorage.setItem(getStorageKey(activeSchoolId), JSON.stringify(state));
  } catch (e) {
    toast('Yerel depolama dolu olabilir! Eski fotoğrafları küçültün veya JSON yedeği alın.', 'error');
  }
  updateSyncIndicators();
  if (markPending && fbReady && state.config.fbAutoSync !== false && !parentViewOnly) {
    clearTimeout(fbSyncTimer);
    fbSyncTimer = setTimeout(() => syncFirestore('push', true), 600);
  }
  if (markPending && state.config.autoSync && state.config.vdsUrl && state.config.vdsApiKey && !parentViewOnly) {
    syncWithVds('push', true);
  }
}

function addAudit(action, detail) {
  state.auditLogs.unshift({
    id: 'a_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    at: new Date().toISOString(),
    user: state.config.teacherName || 'Yönetici',
    action,
    detail
  });
  if (state.auditLogs.length > 300) state.auditLogs.length = 300;
}

function uid(prefix = 'id') {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateTR(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast show' + (type === 'success' ? ' success' : type === 'error' ? ' error' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2900);
}

/* ==================== NAVIGATION ==================== */
function switchTab(tab) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.querySelectorAll('.nav-item').forEach((n) => {
    n.classList.toggle('active', n.dataset.tab === tab);
  });
  if (tab === 'home') renderHome();
  if (tab === 'students') renderStudents();
  if (tab === 'reports') renderReport(currentReportType);
  if (tab === 'admin') renderAdmin();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

/* ==================== HEADER & SYNC INDICATORS ==================== */
function renderHeader() {
  document.getElementById('hdrSchoolShort').textContent = state.config.schoolShort || 'DAVRANIŞ TAKİP';
  document.getElementById('hdrSchoolName').textContent = `${state.config.schoolName} — ${state.config.academicYear} Eğitim Öğretim Yılı`;
  let displayUser = state.config.teacherName;
  let displayRole = state.config.teacherRole;
  if (fbUser && fbUser.email) {
    const matched = (state.users || []).find((u) => (u.email || '').toLowerCase() === fbUser.email.toLowerCase());
    if (matched) {
      displayUser = matched.name;
      displayRole = ROLE_LABELS[matched.role] || matched.role;
    } else if (!displayUser || displayUser === 'Mustafa Ersoy') {
      displayUser = fbUser.displayName || fbUser.email.split('@')[0];
      displayRole = fbUser.email;
    }
  }
  document.getElementById('userName').textContent = displayUser;
  document.getElementById('userRole').textContent = displayRole;
  document.getElementById('userAvatar').textContent = (displayUser || 'Y')[0].toUpperCase();
  document.getElementById('heroGreeting').textContent = `Hoş Geldiniz, ${displayUser}`;
  document.getElementById('todayDateLabel').textContent = new Date().toLocaleDateString('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  updateSyncIndicators();
}

function updateSyncIndicators() {
  const dot = document.getElementById('syncStatusDot');
  const txt = document.getElementById('syncStatusText');
  const badge = document.getElementById('vdsBadgeState');
  const fbBadge = document.getElementById('fbBadgeState');
  const banner = document.getElementById('syncQueueBanner');
  const qText = document.getElementById('syncQueueText');

  const vdsConfigured = Boolean(state.config.vdsUrl && state.config.vdsApiKey);
  if (fbReady) {
    dot.className = state.pendingSync > 0 ? 'status-dot offline' : 'status-dot';
    txt.textContent = state.pendingSync > 0 ? `Firestore (${state.pendingSync} bekliyor)` : 'Firestore Bağlı';
    document.getElementById('hdrModeBadge').textContent = 'FIRESTORE';
    if (fbBadge) {
      fbBadge.textContent = fbUser ? 'Bağlı (Oturumlu)' : 'Hazır (Giriş Yok)';
      fbBadge.className = fbUser ? 'badge badge-emerald' : 'badge badge-amber';
    }
  } else if (!vdsConfigured) {
    dot.className = 'status-dot offline';
    txt.textContent = 'Yerel Mod';
    if (fbBadge) { fbBadge.textContent = 'SDK Yüklenmedi'; fbBadge.className = 'badge badge-slate'; }
    document.getElementById('hdrModeBadge').textContent = 'YEREL MOD';
  } else if (state.pendingSync > 0) {
    dot.className = 'status-dot offline';
    txt.textContent = `Eşitlenecek: ${state.pendingSync}`;
    document.getElementById('hdrModeBadge').textContent = 'VDS BAĞLI';
  } else {
    dot.className = 'status-dot';
    txt.textContent = 'VDS Senkronize';
    document.getElementById('hdrModeBadge').textContent = 'VDS BAĞLI';
  }

  if (badge) {
    if (!vdsConfigured) { badge.textContent = 'Yapılandırılmadı'; badge.className = 'badge badge-slate'; }
    else if (state.pendingSync > 0) { badge.textContent = `Bekleyen: ${state.pendingSync}`; badge.className = 'badge badge-amber'; }
    else { badge.textContent = 'VDS Bağlı'; badge.className = 'badge badge-emerald'; }
  }

  if ((fbReady || vdsConfigured) && state.pendingSync > 0) {
    banner.style.display = 'flex';
    qText.textContent = `Eşitlenmeyi bekleyen ${state.pendingSync} değişiklik var.`;
  } else {
    banner.style.display = 'none';
  }

  const notifDot = document.getElementById('notifCount');
  if (state.pendingSync > 0) {
    notifDot.style.display = 'grid';
    notifDot.textContent = state.pendingSync;
  } else {
    notifDot.style.display = 'none';
  }
}

/* ==================== SCORE HELPERS ==================== */
function getStudentStats(studentId, recordsList = state.records) {
  let reward = 0, penalty = 0, rewardCount = 0, penaltyCount = 0;
  for (const r of recordsList) {
    if (r.studentId !== studentId) continue;
    if (r.type === 'reward') { reward += r.points; rewardCount++; }
    else { penalty += r.points; penaltyCount++; }
  }
  return { reward, penalty, net: reward - penalty, rewardCount, penaltyCount };
}

function getUniqueClasses() {
  const fromStudents = state.students.filter((s) => s.active).map((s) => s.className);
  const fromList = Array.isArray(state.classes) ? state.classes : [];
  return [...new Set([...fromList, ...fromStudents].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
}

function studentAvatarHtml(s, cls = 'student-avatar') {
  if (s.photo) {
    return `<img class="${cls}" src="${esc(s.photo)}" alt="${esc(s.firstName)}" />`;
  }
  const initials = ((s.firstName || '?')[0] + (s.lastName || '')[0]).toUpperCase();
  return `<div class="${cls}">${esc(initials)}</div>`;
}

/* ==================== 1. ANA SAYFA ==================== */
function setHomePeriod(p) {
  homePeriod = p;
  document.getElementById('periodMonthBtn').classList.toggle('active', p === 'month');
  document.getElementById('periodYearBtn').classList.toggle('active', p === 'year');
  renderHome();
}

function renderHome() {
  const now = new Date();
  const todayRecs = state.records.filter((r) => isSameDay(new Date(r.createdAt), now));
  const tReward = todayRecs.filter((r) => r.type === 'reward');
  const tPenalty = todayRecs.filter((r) => r.type === 'penalty');
  document.getElementById('kpiTodayCount').textContent = todayRecs.length;
  document.getElementById('kpiTodayReward').textContent = `+${tReward.reduce((s, r) => s + r.points, 0)}p`;
  document.getElementById('kpiTodayRewardCount').textContent = `${tReward.length} işlem`;
  document.getElementById('kpiTodayPenalty').textContent = `-${tPenalty.reduce((s, r) => s + r.points, 0)}p`;
  document.getElementById('kpiTodayPenaltyCount').textContent = `${tPenalty.length} işlem`;

  const periodRecs = homePeriod === 'month'
    ? state.records.filter((r) => {
        const d = new Date(r.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
    : state.records;

  const activeStudents = state.students.filter((s) => s.active);
  const classes = getUniqueClasses();
  const totalReward = periodRecs.filter((r) => r.type === 'reward').reduce((s, r) => s + r.points, 0);
  const totalPenalty = periodRecs.filter((r) => r.type === 'penalty').reduce((s, r) => s + r.points, 0);
  const avgNet = activeStudents.length ? ((totalReward - totalPenalty) / activeStudents.length).toFixed(1) : '0.0';

  document.getElementById('kpiStudents').textContent = activeStudents.length;
  document.getElementById('kpiClasses').textContent = `${classes.length} şube`;
  document.getElementById('kpiTotalReward').textContent = `+${totalReward}p`;
  document.getElementById('kpiTotalPenalty').textContent = `-${totalPenalty}p`;
  document.getElementById('kpiAvgNet').textContent = (Number(avgNet) > 0 ? '+' : '') + avgNet;

  // Class breakdown
  const classEl = document.getElementById('classBreakdownList');
  if (!classes.length) {
    classEl.innerHTML = '<div class="empty-state">Henüz sınıf bulunmuyor.</div>';
  } else {
    const classStats = classes.map((cls) => {
      const sts = activeStudents.filter((s) => s.className === cls);
      const ids = new Set(sts.map((s) => s.id));
      let rew = 0, pen = 0;
      periodRecs.forEach((r) => {
        if (!ids.has(r.studentId)) return;
        if (r.type === 'reward') rew += r.points;
        else pen += r.points;
      });
      return { cls, count: sts.length, rew, pen, net: rew - pen };
    });
    const maxAbs = Math.max(10, ...classStats.map((c) => Math.abs(c.net)));
    classEl.innerHTML = classStats.map((c) => {
      const pct = Math.min(100, Math.round((Math.abs(c.net) / maxAbs) * 100));
      const color = c.net >= 0 ? 'var(--emerald-500)' : 'var(--rose-500)';
      return `<div class="class-row">
        <div class="class-row-top">
          <strong>${esc(c.cls)} <span class="muted">(${c.count} öğrenci)</span></strong>
          <span class="fw-700 ${c.net >= 0 ? 'text-emerald' : 'text-rose'}">${c.net >= 0 ? '+' : ''}${c.net}p</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color};"></div></div>
        <div class="muted mt-8" style="margin-top:4px;">Ödül: +${c.rew}p · Ceza: -${c.pen}p</div>
      </div>`;
    }).join('');
  }

  // Leaderboard
  const lbEl = document.getElementById('leaderboardList');
  const ranked = activeStudents
    .map((s) => ({ s, st: getStudentStats(s.id, periodRecs) }))
    .sort((a, b) => b.st.net - a.st.net)
    .slice(0, 5);
  lbEl.innerHTML = ranked.length ? ranked.map((x, i) => `
    <div class="list-item" style="cursor:pointer;" onclick="openStudentProfile('${x.s.id}')">
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="rank-num rank-${i + 1}">${i + 1}</div>
        <div>
          <div class="fw-700">${esc(x.s.firstName)} ${esc(x.s.lastName)}</div>
          <div class="muted">${esc(x.s.className)} · No: ${esc(x.s.no)}</div>
        </div>
      </div>
      <span class="badge ${x.st.net >= 0 ? 'badge-emerald' : 'badge-rose'}">${x.st.net >= 0 ? '+' : ''}${x.st.net}p</span>
    </div>`).join('') : '<div class="empty-state">Kayıtlı öğrenci yok.</div>';

  // Recent feed
  const feedEl = document.getElementById('recentFeedList');
  const recent = [...state.records].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8);
  const stMap = new Map(state.students.map((s) => [s.id, s]));
  feedEl.innerHTML = recent.length ? recent.map((r) => {
    const stu = stMap.get(r.studentId);
    const name = stu ? `${stu.firstName} ${stu.lastName} (${stu.className})` : 'Silinmiş Öğrenci';
    const isRew = r.type === 'reward';
    return `<div class="list-item">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <div class="feed-icon ${isRew ? 'reward' : 'penalty'}">${isRew ? '+' : '−'}</div>
        <div style="min-width:0;">
          <div class="fw-700">${esc(name)} — <span class="${isRew ? 'text-emerald' : 'text-rose'}">${esc(r.categoryName)}</span></div>
          <div class="muted">${r.note ? esc(r.note) + ' · ' : ''}${esc(r.teacher)} · ${formatDateTR(r.createdAt)}</div>
        </div>
      </div>
      <span class="badge ${isRew ? 'badge-emerald' : 'badge-rose'}" style="flex-shrink:0;">${isRew ? '+' : '−'}${r.points}p</span>
    </div>`;
  }).join('') : '<div class="empty-state">Henüz davranış kaydı girilmedi.</div>';
}

/* ==================== 2. ÖĞRENCİLER ==================== */
function setStudentStatusFilter(status) {
  studentStatusFilter = status;
  document.querySelectorAll('[data-ststatus]').forEach((b) => b.classList.toggle('active', b.dataset.ststatus === status));
  renderStudents();
}

function setPolarityFilter(pol) {
  polarityFilter = pol;
  document.querySelectorAll('[data-pol]').forEach((b) => b.classList.toggle('active', b.dataset.pol === pol));
  renderStudents();
}

function renderStudents() {
  const activeCount = state.students.filter((s) => s.active).length;
  const archivedCount = state.students.filter((s) => !s.active).length;
  document.getElementById('cntActive').textContent = activeCount;
  document.getElementById('cntArchived').textContent = archivedCount;
  document.getElementById('cntAll').textContent = state.students.length;

  // Class pills
  const classes = [...new Set([...(state.classes || []), ...state.students.map((s) => s.className)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const pillWrap = document.getElementById('classFilterPills');
  pillWrap.innerHTML = `<button class="pill ${classFilter === 'ALL' ? 'active' : ''}" data-cls="ALL">Tüm Sınıflar</button>` +
    classes.map((c) => `<button class="pill ${classFilter === c ? 'active' : ''}" data-cls="${esc(c)}">${esc(c)}</button>`).join('');
  pillWrap.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => { classFilter = btn.dataset.cls; renderStudents(); });
  });

  const q = (document.getElementById('studentSearch').value || '').trim().toLocaleLowerCase('tr');
  const sortMode = document.getElementById('studentSort').value;

  let list = state.students.map((s) => ({ s, st: getStudentStats(s.id) }));
  if (studentStatusFilter === 'active') list = list.filter((x) => x.s.active);
  if (studentStatusFilter === 'archived') list = list.filter((x) => !x.s.active);
  if (classFilter !== 'ALL') list = list.filter((x) => x.s.className === classFilter);
  if (polarityFilter === 'pos') list = list.filter((x) => x.st.net > 0);
  if (polarityFilter === 'neg') list = list.filter((x) => x.st.net < 0);
  if (q) {
    list = list.filter(({ s }) =>
      `${s.firstName} ${s.lastName} ${s.no} ${s.className} ${s.field || ''}`.toLocaleLowerCase('tr').includes(q)
    );
  }

  list.sort((a, b) => {
    if (sortMode === 'netDesc') return b.st.net - a.st.net;
    if (sortMode === 'rewardDesc') return b.st.reward - a.st.reward;
    if (sortMode === 'penaltyDesc') return b.st.penalty - a.st.penalty;
    if (sortMode === 'noAsc') return String(a.s.no).localeCompare(String(b.s.no), 'tr', { numeric: true });
    return `${a.s.firstName} ${a.s.lastName}`.localeCompare(`${b.s.firstName} ${b.s.lastName}`, 'tr');
  });

  const grid = document.getElementById('studentCardsGrid');
  if (!list.length) {
    grid.innerHTML = '<div class="card empty-state" style="grid-column:1/-1;">Filtreye uygun öğrenci bulunamadı.</div>';
    return;
  }

  grid.innerHTML = list.map(({ s, st }) => {
    const netClass = st.net > 0 ? 'pos' : st.net < 0 ? 'neg' : 'zero';
    return `<div class="student-card">
      <div class="student-top">
        <div style="display:flex;gap:11px;align-items:center;min-width:0;">
          ${studentAvatarHtml(s)}
          <div style="min-width:0;">
            <div class="student-name">${esc(s.firstName)} ${esc(s.lastName)} ${!s.active ? '<span class="badge badge-slate">Arşiv</span>' : ''}</div>
            <div class="student-meta">No: <strong>${esc(s.no)}</strong> · ${esc(s.className)}${s.field ? ' · ' + esc(s.field) : ''}</div>
            ${s.parentName || s.parentPhone ? `<div class="muted" style="font-size:11px;margin-top:2px;">Veli: ${esc(s.parentName || '-')}${s.parentPhone ? ' · ' + esc(s.parentPhone) : ''}</div>` : ''}
          </div>
        </div>
        <div class="student-score-box">
          <div class="student-net ${netClass}">${st.net > 0 ? '+' : ''}${st.net}p</div>
          <div class="student-sub-scores">
            <span class="text-emerald">+${st.reward}</span>
            <span class="text-rose">-${st.penalty}</span>
          </div>
        </div>
      </div>
      <div class="student-actions">
        <button class="btn btn-sm btn-outline" onclick="openStudentProfile('${s.id}')">Profili İncele</button>
        <button class="btn btn-sm btn-emerald" onclick="openScoreModal('reward','${s.id}')">+ Ödül</button>
        <button class="btn btn-sm btn-rose" onclick="openScoreModal('penalty','${s.id}')">− Ceza</button>
        <button class="btn btn-sm btn-outline" onclick="deleteStudent('${s.id}')" title="Öğrenciyi Sil">🗑️</button>
      </div>
    </div>`;
  }).join('');
}

function openStudentForm(studentId = null) {
  const s = studentId ? state.students.find((x) => x.id === studentId) : null;
  document.getElementById('studentFormTitle').textContent = s ? 'Öğrenciyi Düzenle' : 'Yeni Öğrenci Ekle';
  document.getElementById('sfId').value = s ? s.id : '';
  document.getElementById('sfNo').value = s ? s.no : '';
  document.getElementById('sfClass').value = s ? s.className : (classFilter !== 'ALL' ? classFilter : '9/A');
  document.getElementById('sfFirstName').value = s ? s.firstName : '';
  document.getElementById('sfLastName').value = s ? s.lastName : '';
  document.getElementById('sfField').value = s ? (s.field || '') : '';
  document.getElementById('sfActive').value = s ? String(s.active) : 'true';
  document.getElementById('sfStudentPhone').value = s ? (s.studentPhone || '') : '';
  document.getElementById('sfFatherPhone').value = s ? (s.fatherPhone || '') : '';
  document.getElementById('sfMotherPhone').value = s ? (s.motherPhone || '') : '';
  document.getElementById('sfParentName').value = s ? (s.parentName || '') : '';
  document.getElementById('sfParentPhone').value = s ? (s.parentPhone || '') : '';
  document.getElementById('sfNotes').value = s ? (s.notes || '') : '';
  document.getElementById('sfPhotoData').value = s ? (s.photo || '') : '';
  document.getElementById('sfPhotoInput').value = '';
  document.getElementById('studentFormModal').classList.add('open');
}

async function previewStudentFormPhoto(file) {
  if (!file) return;
  try {
    const dataUrl = await compressImageFile(file, 220, 0.72);
    document.getElementById('sfPhotoData').value = dataUrl;
    toast('Fotoğraf optimize edilip eklendi.', 'success');
  } catch (e) {
    toast('Fotoğraf okunamadı.', 'error');
  }
}

function saveStudentForm(e) {
  e.preventDefault();
  const id = document.getElementById('sfId').value;
  const no = document.getElementById('sfNo').value.trim();
  const className = document.getElementById('sfClass').value.trim().toUpperCase();
  const firstName = document.getElementById('sfFirstName').value.trim();
  const lastName = document.getElementById('sfLastName').value.trim();
  const field = document.getElementById('sfField').value.trim();
  const active = document.getElementById('sfActive').value === 'true';
  const studentPhone = document.getElementById('sfStudentPhone').value.trim();
  const fatherPhone = document.getElementById('sfFatherPhone').value.trim();
  const motherPhone = document.getElementById('sfMotherPhone').value.trim();
  const parentName = document.getElementById('sfParentName').value.trim();
  const parentPhone = document.getElementById('sfParentPhone').value.trim() || fatherPhone || motherPhone;
  const notes = document.getElementById('sfNotes').value.trim();
  const photo = document.getElementById('sfPhotoData').value || '';

  if (!Array.isArray(state.classes)) state.classes = [];
  if (className && !state.classes.includes(className)) state.classes.push(className);

  if (id) {
    const idx = state.students.findIndex((x) => x.id === id);
    if (idx >= 0) {
      state.students[idx] = { ...state.students[idx], no, className, firstName, lastName, field, active, studentPhone, fatherPhone, motherPhone, parentName, parentPhone, notes, photo };
      addAudit('Öğrenci Güncelle', `${no} - ${firstName} ${lastName}`);
      toast('Öğrenci bilgileri güncellendi.', 'success');
    }
  } else {
    state.students.push({ id: uid('s'), no, className, firstName, lastName, field, active, studentPhone, fatherPhone, motherPhone, parentName, parentPhone, notes, photo });
    addAudit('Öğrenci Ekle', `${no} - ${firstName} ${lastName} (${className})`);
    toast('Yeni öğrenci eklendi.', 'success');
  }
  saveState(true);
  closeModal('studentFormModal');
  renderStudents();
  renderHome();
}

function deleteStudent(studentId) {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;
  if (!confirm(`${s.firstName} ${s.lastName} (${s.no}) adlı öğrenciyi ve davranış kayıtlarını kalıcı olarak silmek istiyor musunuz?`)) return;
  state.students = state.students.filter((x) => x.id !== studentId);
  state.records = state.records.filter((r) => r.studentId !== studentId);
  addAudit('Öğrenci Silme', `${s.no} - ${s.firstName} ${s.lastName}`);
  saveState(true);
  closeModal('studentProfileModal');
  renderStudents();
  renderHome();
  toast('Öğrenci silindi.', 'success');
}

function openStudentProfile(studentId, readOnly = false) {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;
  const st = getStudentStats(s.id);
  const recs = state.records.filter((r) => r.studentId === s.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  document.getElementById('spTitle').textContent = `${s.firstName} ${s.lastName} — ${s.className}`;
  document.getElementById('spBody').innerHTML = `
    <div class="profile-hero">
      ${studentAvatarHtml(s, 'profile-avatar')}
      <div style="flex:1;min-width:180px;">
        <div style="font-size:19px;font-weight:800;">${esc(s.firstName)} ${esc(s.lastName)} ${readOnly ? '<span class="badge badge-blue">Veli Görünümü</span>' : ''}</div>
        <div class="muted mt-8" style="margin-top:4px;">Okul No: <strong>${esc(s.no)}</strong> · Sınıf/Şube: <strong>${esc(s.className)}</strong>${s.field ? ' · ' + esc(s.field) : ''}</div>
        ${!readOnly ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <label class="btn btn-sm btn-outline" style="cursor:pointer;">📸 Fotoğraf Değiştir<input type="file" accept="image/*" style="display:none;" onchange="updateStudentPhotoQuick('${s.id}', this.files[0])" /></label>
          ${s.photo ? `<button class="btn btn-sm btn-outline" onclick="removeStudentPhoto('${s.id}')">Fotoğrafı Kaldır</button>` : ''}
        </div>` : ''}
      </div>
    </div>

    <div class="info-chip-grid">
      <div class="info-chip">Baba Cep Telefonu${s.guardianType === 'BABA' ? ' <span class="badge badge-emerald">Veli</span>' : ''}<strong>${s.fatherPhone ? `<a href="tel:${esc(s.fatherPhone)}" style="color:var(--blue-700);text-decoration:none;">📞 ${esc(s.fatherPhone)}</a>` : 'Kayıtlı değil'}</strong></div>
      <div class="info-chip">Anne Cep Telefonu${s.guardianType === 'ANNE' ? ' <span class="badge badge-emerald">Veli</span>' : ''}<strong>${s.motherPhone ? `<a href="tel:${esc(s.motherPhone)}" style="color:var(--blue-700);text-decoration:none;">📞 ${esc(s.motherPhone)}</a>` : 'Kayıtlı değil'}</strong></div>
      <div class="info-chip">Öğrenci Cep Telefonu<strong>${s.studentPhone ? `<a href="tel:${esc(s.studentPhone)}" style="color:var(--blue-700);text-decoration:none;">📞 ${esc(s.studentPhone)}</a>` : 'Kayıtlı değil'}</strong></div>
      <div class="info-chip">Veli Bilgisi<strong>${esc(s.parentName || s.guardianType || '-')} ${s.parentPhone ? '· ' + esc(s.parentPhone) : ''}</strong></div>
    </div>

    ${!readOnly ? `<div class="field mb-12">
      <label>Öğrenci Notu (Rehberlik / Özel Açıklama)</label>
      <div style="display:flex;gap:8px;">
        <textarea id="spNotesInput" class="textarea" rows="2" style="flex:1;">${esc(s.notes || '')}</textarea>
        <button class="btn btn-navy btn-sm" onclick="saveStudentNoteQuick('${s.id}')">Notu Kaydet</button>
      </div>
    </div>` : (s.notes ? `<div class="info-chip mb-12">Öğretmen / Rehberlik Notu<strong>${esc(s.notes)}</strong></div>` : '')}

    <div class="grid-3 mb-12">
      <div class="kpi blue"><div class="kpi-label">Net Puan</div><div class="kpi-value">${st.net > 0 ? '+' : ''}${st.net}p</div><div class="kpi-sub">Okul No: ${esc(s.no)}</div></div>
      <div class="kpi emerald"><div class="kpi-label">Toplam Ödül</div><div class="kpi-value">+${st.reward}p</div><div class="kpi-sub">${st.rewardCount} kayıt</div></div>
      <div class="kpi rose"><div class="kpi-label">Toplam Ceza</div><div class="kpi-value">-${st.penalty}p</div><div class="kpi-sub">${st.penaltyCount} kayıt</div></div>
    </div>

    ${!readOnly ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      <button class="btn btn-sm btn-emerald" onclick="closeModal('studentProfileModal');openScoreModal('reward','${s.id}')">+ Ödül Ver</button>
      <button class="btn btn-sm btn-rose" onclick="closeModal('studentProfileModal');openScoreModal('penalty','${s.id}')">− Ceza Ver</button>
      <button class="btn btn-sm btn-outline" onclick="closeModal('studentProfileModal');openStudentForm('${s.id}')">✏️ Düzenle</button>
      <button class="btn btn-sm btn-outline" onclick="toggleArchiveStudent('${s.id}')">${s.active ? 'Arşivle' : 'Aktifleştir'}</button>
      <button class="btn btn-sm btn-rose" onclick="deleteStudent('${s.id}')">🗑️ Sil</button>
    </div>` : ''}

    <h4 style="font-size:13px;font-weight:800;margin-bottom:8px;">Davranış Geçmişi (${recs.length})</h4>
    ${recs.length ? `<div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Kategori</th><th>Puan</th><th>Not</th><th>Öğretmen</th>${!readOnly ? '<th></th>' : ''}</tr></thead><tbody>
      ${recs.map((r) => `<tr>
        <td>${formatDateTR(r.createdAt)}</td>
        <td><span class="badge ${r.type === 'reward' ? 'badge-emerald' : 'badge-rose'}">${esc(r.categoryName)}</span></td>
        <td class="fw-700 ${r.type === 'reward' ? 'text-emerald' : 'text-rose'}">${r.type === 'reward' ? '+' : '−'}${r.points}p</td>
        <td>${esc(r.note || '-')}</td>
        <td>${esc(r.teacher)}</td>
        ${!readOnly ? `<td><button class="btn btn-sm btn-outline" onclick="deleteRecord('${r.id}','${s.id}')">Sil</button></td>` : ''}
      </tr>`).join('')}
    </tbody></table></div>` : '<div class="empty-state">Bu öğrenciye ait davranış kaydı yok.</div>'}
  `;
  document.getElementById('studentProfileModal').classList.add('open');
}

async function updateStudentPhotoQuick(studentId, file) {
  if (!file) return;
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;
  try {
    s.photo = await compressImageFile(file, 220, 0.72);
    saveState(true);
    openStudentProfile(studentId);
    renderStudents();
    toast('Fotoğraf güncellendi.', 'success');
  } catch {
    toast('Fotoğraf yüklenemedi.', 'error');
  }
}

function removeStudentPhoto(studentId) {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;
  s.photo = '';
  saveState(true);
  openStudentProfile(studentId);
  renderStudents();
  toast('Fotoğraf kaldırıldı.');
}

function saveStudentNoteQuick(studentId) {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;
  s.notes = document.getElementById('spNotesInput').value.trim();
  addAudit('Öğrenci Notu', `${s.no} - ${s.firstName} ${s.lastName}`);
  saveState(true);
  toast('Not kaydedildi.', 'success');
}

function toggleArchiveStudent(studentId) {
  const s = state.students.find((x) => x.id === studentId);
  if (!s) return;
  s.active = !s.active;
  addAudit(s.active ? 'Aktifleştirme' : 'Arşivleme', `${s.no} - ${s.firstName} ${s.lastName}`);
  saveState(true);
  closeModal('studentProfileModal');
  renderStudents();
  toast(s.active ? 'Öğrenci aktifleştirildi.' : 'Öğrenci arşivlendi.', 'success');
}

function deleteRecord(recordId, studentId) {
  if (!confirm('Bu davranış kaydını silmek istediğinize emin misiniz?')) return;
  state.records = state.records.filter((r) => r.id !== recordId);
  addAudit('Kayıt Silme', `Kayıt ID: ${recordId}`);
  saveState(true);
  openStudentProfile(studentId);
  renderHome();
  toast('Kayıt silindi.', 'success');
}

/* ==================== HIZLI PUAN VER MODAL ==================== */
function openScoreModal(type = 'reward', studentId = null) {
  const activeStudents = state.students.filter((s) => s.active)
    .sort((a, b) => a.className.localeCompare(b.className, 'tr') || a.firstName.localeCompare(b.firstName, 'tr'));
  if (!activeStudents.length) {
    toast('Önce öğrenci ekleyin veya e-Okul listesi yükleyin.', 'error');
    return;
  }
  const sel = document.getElementById('scoreStudentSelect');
  sel.innerHTML = activeStudents.map((s) =>
    `<option value="${s.id}" ${s.id === studentId ? 'selected' : ''}>${esc(s.className)} · ${esc(s.no)} — ${esc(s.firstName)} ${esc(s.lastName)}</option>`
  ).join('');
  document.getElementById('scoreNote').value = '';
  setScoreType(type);
  document.getElementById('scoreModal').classList.add('open');
}

function setScoreType(type) {
  scoreDraft.type = type;
  document.getElementById('scoreTypeRewardBtn').classList.toggle('active', type === 'reward');
  document.getElementById('scoreTypePenaltyBtn').classList.toggle('active', type === 'penalty');
  document.getElementById('scoreSubmitBtn').className = 'btn ' + (type === 'reward' ? 'btn-emerald' : 'btn-rose');
  document.getElementById('scoreSubmitBtn').textContent = type === 'reward' ? 'Ödül Puanını Kaydet' : 'Ceza Puanını Kaydet';

  const cats = state.categories.filter((c) => c.active && c.type === type);
  scoreDraft.categoryId = cats[0] ? cats[0].id : null;
  scoreDraft.points = cats[0] ? cats[0].points : 5;
  renderScoreCategories();
  renderScorePoints();
}

function renderScoreCategories() {
  const cats = state.categories.filter((c) => c.active && c.type === scoreDraft.type);
  document.getElementById('scoreCategoryGrid').innerHTML = cats.map((c) => `
    <button type="button" class="cat-btn ${c.id === scoreDraft.categoryId ? 'selected ' + scoreDraft.type : ''}"
      onclick="selectScoreCategory('${c.id}', ${c.points})">
      <span>${esc(c.name)}</span>
      <strong>${scoreDraft.type === 'reward' ? '+' : '−'}${c.points}</strong>
    </button>
  `).join('');
}

function selectScoreCategory(catId, pts) {
  scoreDraft.categoryId = catId;
  scoreDraft.points = pts;
  renderScoreCategories();
  renderScorePoints();
}

function renderScorePoints() {
  const options = [...new Set([5, 10, 15, 20, 25, 30, scoreDraft.points])].sort((a, b) => a - b);
  document.getElementById('scorePointsRow').innerHTML = options.map((p) => `
    <button type="button" class="pts-btn ${p === scoreDraft.points ? 'active ' + scoreDraft.type : ''}"
      onclick="scoreDraft.points=${p};renderScorePoints()">
      ${scoreDraft.type === 'reward' ? '+' : '−'}${p}
    </button>
  `).join('');
}

function submitScore() {
  const studentId = document.getElementById('scoreStudentSelect').value;
  const student = state.students.find((s) => s.id === studentId);
  const cat = state.categories.find((c) => c.id === scoreDraft.categoryId);
  if (!student || !cat) {
    toast('Lütfen öğrenci ve kategori seçin.', 'error');
    return;
  }
  const note = document.getElementById('scoreNote').value.trim();
  const rec = {
    id: uid('r'),
    studentId,
    type: scoreDraft.type,
    categoryId: cat.id,
    categoryName: cat.name,
    points: Number(scoreDraft.points),
    note,
    teacher: state.config.teacherName || 'Öğretmen',
    createdAt: new Date().toISOString()
  };
  state.records.unshift(rec);
  addAudit(scoreDraft.type === 'reward' ? 'Ödül Puanı' : 'Ceza Puanı', `${student.firstName} ${student.lastName}: ${scoreDraft.type === 'reward' ? '+' : '-'}${rec.points}p (${cat.name})`);
  saveState(true);
  closeModal('scoreModal');
  renderHome();
  renderStudents();
  toast(`${student.firstName} ${student.lastName}: ${rec.type === 'reward' ? '+' : '−'}${rec.points}p kaydedildi.`, 'success');
}

/* ==================== e-OKUL EXCEL / CSV / PDF İMPORT ==================== */
function openImportModal() {
  resetImportWizard();
  document.getElementById('importModal').classList.add('open');
}

function resetImportWizard() {
  parsedImportRows = [];
  document.getElementById('impFileInput').value = '';
  document.getElementById('impStep1').style.display = 'block';
  document.getElementById('impStep2').style.display = 'none';
  document.getElementById('impStep3').style.display = 'none';
  document.getElementById('impStep1Chip').className = 'step-chip active';
  document.getElementById('impStep2Chip').className = 'step-chip';
  document.getElementById('impStep3Chip').className = 'step-chip';
}

function normalizeTr(s) {
  return String(s ?? '').trim().toLocaleLowerCase('tr')
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

function splitFullName(fullName) {
  const parts = String(fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] || '', lastName: '' };
  const lastName = parts.pop();
  return { firstName: parts.join(' '), lastName };
}

async function handleImportFile(file) {
  if (!file) return;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const defaultClass = (document.getElementById('impDefaultClass').value || '9/A').trim().toUpperCase();
  const defaultField = (document.getElementById('impDefaultField').value || '').trim();

  try {
    let rows = [];
    if (ext === 'pdf') {
      rows = await parseEokulPdf(file, defaultClass, defaultField);
    } else if (ext === 'csv') {
      const text = await file.text();
      rows = parseCsvText(text, defaultClass, defaultField);
    } else if (ext === 'xlsx' || ext === 'xls') {
      rows = await parseEokulExcel(file, defaultClass, defaultField);
    } else {
      toast('Desteklenmeyen dosya türü. (.xlsx, .xls, .csv veya .pdf yükleyin)', 'error');
      return;
    }

    if (!rows.length) {
      toast('Dosyada uygun öğrenci satırı bulunamadı. Şablonu veya PDF formatını kontrol edin.', 'error');
      return;
    }

    const existingNos = new Set(state.students.map((s) => String(s.no).trim()));
    parsedImportRows = rows.map((r) => ({
      ...r,
      duplicate: existingNos.has(String(r.no).trim()),
      valid: Boolean(r.no && r.firstName)
    }));

    showImportPreview();
  } catch (err) {
    console.error(err);
    toast('Dosya okunurken hata oluştu: ' + (err.message || err), 'error');
  }
}

async function parseEokulExcel(file, defaultClass, defaultField) {
  if (typeof XLSX === 'undefined') {
    throw new Error('Excel okuma kütüphanesi yüklenemedi. İnternet bağlantısını kontrol edin veya CSV yükleyin.');
  }
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  return parseTableMatrix(matrix, defaultClass, defaultField);
}

function parseCsvText(text, defaultClass, defaultField) {
  const clean = text.replace(/^\uFEFF/, '');
  const lines = clean.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = lines[0].includes(';') ? ';' : ',';
  const matrix = lines.map((line) => line.split(sep).map((c) => c.replace(/^"|"$/g, '').trim()));
  return parseTableMatrix(matrix, defaultClass, defaultField);
}

function parseTableMatrix(matrix, defaultClass, defaultField) {
  if (!matrix.length) return [];

  function detectHeaderCols(rawRow) {
    const row = rawRow.map(normalizeTr);
    const hasNo = row.findIndex((c) => c.includes('ogrenci no') || c.includes('okul no') || c === 'no');
    const hasAd = row.findIndex((c) => c === 'ad' || c === 'adi' || c.includes('adi soyadi') || c.includes('ad soyad'));
    if (hasNo >= 0 && hasAd >= 0) {
      return {
        no: hasNo,
        fullName: row.findIndex((c) => c.includes('adi soyadi') || c.includes('ad soyad')),
        firstName: row.findIndex((c) => c === 'ad' || c === 'adi'),
        lastName: row.findIndex((c) => c === 'soyad' || c === 'soyadi'),
        className: row.findIndex((c) => c === 'sinif' || c === 'sinif sube' || c.includes('sinif/sube')),
        sube: row.findIndex((c) => c === 'sube'),
        field: row.findIndex((c) => c.includes('alan') || c.includes('bolum')),
        gender: row.findIndex((c) => c.includes('cinsiyet')),
        boarding: row.findIndex((c) => c.includes('pansiyon'))
      };
    }
    return null;
  }

  function extractShortField(fullField) {
    const f = normalizeTr(fullField);
    if (f.includes('cocuk gelisimi')) return 'Çocuk Gelişimi';
    if (f.includes('moda tasarim')) return 'Moda Tasarım';
    if (f.includes('saglik hizmet')) return 'Sağlık Hizmetleri';
    if (f.includes('yiyecek icecek')) return 'Yiyecek İçecek';
    if (f.includes('bilisim')) return 'Bilişim';
    if (f.includes('elektrik')) return 'Elektrik-Elektronik';
    return fullField.replace(/\s+ALANI\s*$/i, '').trim();
  }

  const out = [];
  let colMap = null;
  let currentClass = defaultClass;
  let currentField = defaultField;
  let currentTeacher = '';
  let currentVicePrincipal = '';

  for (let i = 0; i < matrix.length; i++) {
    const row = matrix[i].map((c) => String(c ?? '').trim());
    if (row.every((c) => !c)) continue;
    const joined = row.filter(Boolean).join(' ');
    const normJoined = normalizeTr(joined);

    // 1. e-Okul çoklu sınıf bloğu başlığını algıla (ör. OOG01001R020):
    // "AMP - 9. Sınıf / A Şubesi (ÇOCUK GELİŞİMİ VE EĞİTİMİ ALANI) Sınıf Listesi"
    const eokulBlock = joined.match(/\b(9|10|11|12)\s*[\.\/-]?\s*S[ıiİI]n[ıiİI]f\s*\/\s*([A-ZÇĞİÖŞÜ])\s*[ŞşSs]ubesi(?:\s*\(([^)]+)\))?/i);
    if (eokulBlock) {
      const grade = eokulBlock[1];
      const section = eokulBlock[2].toUpperCase();
      const rawField = (eokulBlock[3] || '').trim();
      currentField = rawField || defaultField;
      // Aynı harfte farklı alanlar olduğu için (ör. 9/A Çocuk Gelişimi, 9/A Sağlık Hizmetleri)
      // sınıf adını alan kısa adıyla birlikte benzersiz tut!
      currentClass = rawField ? `${grade}/${section} (${extractShortField(rawField)})` : `${grade}/${section}`;
      currentTeacher = '';
      currentVicePrincipal = '';
      colMap = null;
      continue;
    }

    // 2. Sınıf Öğretmeni ve Müdür Yardımcısı satırları
    if (normJoined.startsWith('sinif ogretmeni')) {
      currentTeacher = joined.replace(/^S[ıiİI]n[ıiİI]f\s*[ÖöOo][ğgĞG]retmeni\s*:\s*/i, '').replace(/S[ıiİI]n[ıiİI]f\s*Ba[şsŞS]kan.*$/i, '').trim();
      continue;
    }
    if (normJoined.startsWith('sinif mudur yrd')) {
      currentVicePrincipal = joined.replace(/^S[ıiİI]n[ıiİI]f\s*M[üuÜU]d[üuÜU]r\s*Yrd\s*:\s*/i, '').replace(/S[ıiİI]n[ıiİI]f\s*Ba[şsŞS]kan.*$/i, '').trim();
      continue;
    }

    // 3. Alt toplam ve rapor dipnot satırlarını atla
    if (normJoined.includes('kiz ogrenci sayisi') || normJoined.includes('toplam ogrenci sayisi') || /^oog\d+/i.test(joined.trim())) {
      continue;
    }

    // 4. Tekrarlanan sütun başlık satırlarını algıla (S.No | Öğrenci No | Adı | Soyadı ...)
    const detected = detectHeaderCols(row);
    if (detected) {
      colMap = detected;
      continue;
    }

    // 5. Öğrenci satırını çıkar
    let no = '', firstName = '', lastName = '', className = currentClass, field = currentField;
    let gender = '', boarding = '';

    if (colMap) {
      no = String(row[colMap.no] || '').trim();
      if (colMap.fullName >= 0) {
        const split = splitFullName(row[colMap.fullName]);
        firstName = split.firstName;
        lastName = split.lastName;
      } else {
        firstName = colMap.firstName >= 0 ? (row[colMap.firstName] || '').trim() : '';
        lastName = colMap.lastName >= 0 ? (row[colMap.lastName] || '').trim() : '';
      }
      if (colMap.className >= 0 && row[colMap.className]) {
        className = row[colMap.className].replace(/\s+/g, '');
        if (colMap.sube >= 0 && row[colMap.sube] && !className.includes('/')) {
          className = `${className}/${row[colMap.sube]}`;
        }
      }
      if (colMap.field >= 0 && row[colMap.field]) field = row[colMap.field];
      if (colMap.gender >= 0 && row[colMap.gender]) gender = row[colMap.gender];
      if (colMap.boarding >= 0 && row[colMap.boarding]) boarding = row[colMap.boarding];
    } else {
      const nonEmpty = row.filter(Boolean);
      if (nonEmpty.length >= 2 && /^\d{1,6}$/.test(nonEmpty[0])) {
        no = nonEmpty[0];
        const split = splitFullName(nonEmpty[1]);
        firstName = split.firstName;
        lastName = split.lastName;
      }
    }

    if (no && /^\d+$/.test(no) && firstName) {
      out.push({
        no,
        firstName,
        lastName,
        className,
        field,
        gender,
        boarding,
        classTeacher: currentTeacher,
        vicePrincipal: currentVicePrincipal
      });
    }
  }
  return out;
}

async function parseEokulPdf(file, defaultClass, defaultField) {
  if (typeof pdfjsLib === 'undefined') {
    throw new Error('PDF okuma kütüphanesi (PDF.js) yüklenemedi. İnternet bağlantısını kontrol edin.');
  }
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;

  const lines = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const byY = new Map();
    for (const item of content.items) {
      const text = (item.str || '').trim();
      if (!text) continue;
      const y = Math.round(item.transform[5] / 4) * 4;
      if (!byY.has(y)) byY.set(y, []);
      byY.get(y).push({ x: item.transform[4], text });
    }
    const sortedY = [...byY.keys()].sort((a, b) => b - a);
    for (const y of sortedY) {
      const items = byY.get(y).sort((a, b) => a.x - b.x);
      lines.push(items.map((it) => it.text).join(' ').replace(/\s+/g, ' ').trim());
    }
  }

  // Parse e-Okul PDF lines
  const out = [];
  let currentClass = defaultClass;
  const ignoreRe = /(MİLLÎ EĞİTİM|MİLLİ EĞİTİM|T\.C\.|SINIF LİSTESİ|ÖĞRENCİ NO|SAYFA|İMZA|MÜDÜRÜ|TOPLAM|CİNSİYET|ERKEK|KIZ|TOPLAM)/i;

  for (const line of lines) {
    const clsMatch = line.match(/\b(9|10|11|12)\s*[\.\/-]?\s*(?:Sınıf)?\s*[\.\/-]?\s*([A-ZÇĞİÖŞÜ])\s*(?:Şubesi)?\b/i);
    if (clsMatch && (line.toUpperCase().includes('SINIF') || line.toUpperCase().includes('ŞUBE'))) {
      currentClass = `${clsMatch[1]}/${clsMatch[2].toUpperCase()}`;
      continue;
    }
    if (ignoreRe.test(line) && !/^\d{1,3}\s+\d{2,6}\s+[A-ZÇĞİÖŞÜ]/i.test(line)) continue;

    // Pattern 1: "1 1042 AHMET YILMAZ E" (Sıra No + Okul No + Ad Soyad)
    let m = line.match(/^(?:\d{1,3}\s+)?(\d{2,6})\s+([A-ZÇĞİÖŞÜa-zçğıöşü]+(?:\s+[A-ZÇĞİÖŞÜa-zçğıöşü]+){1,4})(?:\s+(?:E|K|Erkek|Kız))?\b/);
    if (m) {
      const no = m[1];
      const nameRaw = m[2].replace(/\b(Erkek|Kız|E|K)\b$/i, '').trim();
      if (nameRaw.length >= 3 && !/^\d+$/.test(nameRaw)) {
        const split = splitFullName(nameRaw);
        out.push({ no, firstName: split.firstName, lastName: split.lastName, className: currentClass, field: defaultField });
      }
    }
  }
  return out;
}

function showImportPreview() {
  document.getElementById('impStep1').style.display = 'none';
  document.getElementById('impStep2').style.display = 'block';
  document.getElementById('impStep1Chip').className = 'step-chip done';
  document.getElementById('impStep2Chip').className = 'step-chip active';

  const dupCount = parsedImportRows.filter((r) => r.duplicate).length;
  const validCount = parsedImportRows.filter((r) => r.valid).length;
  const classCount = new Set(parsedImportRows.map((r) => r.className)).size;
  document.getElementById('impSummaryAlert').innerHTML =
    `<span>Toplam <strong>${parsedImportRows.length}</strong> satır okundu · <strong>${classCount}</strong> şube algılandı · Geçerli: <strong>${validCount}</strong> · Mükerrer: <strong>${dupCount}</strong></span>`;

  document.getElementById('impPreviewBody').innerHTML = parsedImportRows.slice(0, 700).map((r) => `
    <tr>
      <td>${r.duplicate ? '<span class="badge badge-amber">Mükerrer</span>' : r.valid ? '<span class="badge badge-emerald">Yeni</span>' : '<span class="badge badge-rose">Hatalı</span>'}</td>
      <td>${esc(r.no)}</td>
      <td>${esc(r.firstName)}</td>
      <td>${esc(r.lastName)}</td>
      <td>${esc(r.className)}</td>
      <td>${esc(r.field || '-')}</td>
    </tr>
  `).join('');
}

function confirmImportStudents() {
  const skipDup = document.getElementById('impSkipDuplicates').checked;
  let added = 0, skipped = 0;
  if (!Array.isArray(state.classes)) state.classes = [];
  const existingMap = new Map(state.students.map((s) => [String(s.no).trim(), s]));

  for (const r of parsedImportRows) {
    if (!r.valid) { skipped++; continue; }
    if (r.className && !state.classes.includes(r.className)) {
      state.classes.push(r.className);
    }
    const noKey = String(r.no).trim();
    if (existingMap.has(noKey)) {
      if (skipDup) { skipped++; continue; }
      const existing = existingMap.get(noKey);
      existing.firstName = r.firstName;
      existing.lastName = r.lastName;
      existing.className = r.className;
      if (r.field) existing.field = r.field;
      if (r.gender) existing.gender = r.gender;
      if (r.boarding) existing.boarding = r.boarding;
      if (r.classTeacher) existing.classTeacher = r.classTeacher;
      if (r.vicePrincipal) existing.vicePrincipal = r.vicePrincipal;
      existing.active = true;
      added++;
    } else {
      state.students.push({
        id: uid('s'),
        no: noKey,
        firstName: r.firstName,
        lastName: r.lastName,
        className: r.className,
        field: r.field || '',
        gender: r.gender || '',
        boarding: r.boarding || '',
        classTeacher: r.classTeacher || '',
        vicePrincipal: r.vicePrincipal || '',
        studentPhone: '',
        parentName: '',
        parentPhone: '',
        notes: '',
        photo: '',
        active: true
      });
      existingMap.set(noKey, state.students[state.students.length - 1]);
      added++;
    }
  }

  addAudit('e-Okul İçe Aktar', `${added} öğrenci aktarıldı, ${skipped} satır atlandı.`);
  saveState(true);

  document.getElementById('impStep2').style.display = 'none';
  document.getElementById('impStep3').style.display = 'block';
  document.getElementById('impStep2Chip').className = 'step-chip done';
  document.getElementById('impStep3Chip').className = 'step-chip done';
  document.getElementById('impResultBody').innerHTML = `
    <div style="font-size:44px;margin-bottom:8px;">✅</div>
    <h3 style="font-size:18px;font-weight:800;margin-bottom:6px;">İçe Aktarım Tamamlandı</h3>
    <p class="muted"><strong>${added}</strong> öğrenci sisteme eklendi/güncellendi · <strong>${skipped}</strong> satır atlandı.</p>
  `;
  renderHome();
  renderStudents();
  toast(`${added} öğrenci başarıyla aktarıldı.`, 'success');
}

function downloadExcelTemplate() {
  const csv = '\uFEFFÖğrenci No;Ad;Soyad;Sınıf;Şube;Alan\n' +
    '1001;Ali;Kaya;9;A;Bilişim Teknolojileri\n' +
    '1002;Ayşe;Demir;9;A;Bilişim Teknolojileri\n' +
    '1003;Mehmet;Yılmaz;10;B;Elektrik-Elektronik\n';
  downloadBlob(csv, 'e-okul-ogrenci-sablonu.csv', 'text/csv;charset=utf-8');
}

/* ==================== 3. RAPORLAR ==================== */
function showReportView(type) {
  currentReportType = type;
  renderReport(type);
}

function renderReport(type) {
  const titleEl = document.getElementById('reportOutputTitle');
  const bodyEl = document.getElementById('reportOutputBody');
  const activeStudents = state.students.filter((s) => s.active);

  if (type === 'student') {
    titleEl.textContent = 'Öğrenci Bazlı Davranış Raporu';
    const rows = activeStudents.map((s) => ({ s, st: getStudentStats(s.id) })).sort((a, b) => b.st.net - a.st.net);
    bodyEl.innerHTML = `<div class="table-wrap"><table><thead><tr><th>No</th><th>Ad Soyad</th><th>Sınıf</th><th>Ödül (+)</th><th>Ceza (−)</th><th>Net</th></tr></thead><tbody>
      ${rows.map(({ s, st }) => `<tr><td>${esc(s.no)}</td><td class="fw-700">${esc(s.firstName)} ${esc(s.lastName)}</td><td>${esc(s.className)}</td><td class="text-emerald">+${st.reward}p</td><td class="text-rose">-${st.penalty}p</td><td class="fw-700 ${st.net >= 0 ? 'text-emerald' : 'text-rose'}">${st.net >= 0 ? '+' : ''}${st.net}p</td></tr>`).join('')}
    </tbody></table></div>`;
  } else if (type === 'class') {
    titleEl.textContent = 'Sınıf / Şube Raporu';
    const classes = getUniqueClasses();
    bodyEl.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Sınıf/Şube</th><th>Öğrenci Sayısı</th><th>Toplam Ödül</th><th>Toplam Ceza</th><th>Net Puan</th><th>Ortalama</th></tr></thead><tbody>
      ${classes.map((cls) => {
        const sts = activeStudents.filter((s) => s.className === cls);
        const ids = new Set(sts.map((s) => s.id));
        const rew = state.records.filter((r) => ids.has(r.studentId) && r.type === 'reward').reduce((a, b) => a + b.points, 0);
        const pen = state.records.filter((r) => ids.has(r.studentId) && r.type === 'penalty').reduce((a, b) => a + b.points, 0);
        const net = rew - pen;
        return `<tr><td class="fw-700">${esc(cls)}</td><td>${sts.length}</td><td class="text-emerald">+${rew}p</td><td class="text-rose">-${pen}p</td><td class="fw-700">${net >= 0 ? '+' : ''}${net}p</td><td>${sts.length ? (net / sts.length).toFixed(1) : '0.0'}</td></tr>`;
      }).join('')}
    </tbody></table></div>`;
  } else if (type === 'school') {
    titleEl.textContent = 'Okul Genel Raporu';
    const rew = state.records.filter((r) => r.type === 'reward').reduce((a, b) => a + b.points, 0);
    const pen = state.records.filter((r) => r.type === 'penalty').reduce((a, b) => a + b.points, 0);
    bodyEl.innerHTML = `<div class="grid-4">
      <div class="kpi"><div class="kpi-label">Aktif Öğrenci</div><div class="kpi-value">${activeStudents.length}</div></div>
      <div class="kpi"><div class="kpi-label">Toplam Kayıt</div><div class="kpi-value">${state.records.length}</div></div>
      <div class="kpi emerald"><div class="kpi-label">Toplam Ödül</div><div class="kpi-value">+${rew}p</div></div>
      <div class="kpi rose"><div class="kpi-label">Toplam Ceza</div><div class="kpi-value">-${pen}p</div></div>
    </div>`;
  } else if (type === 'teacher') {
    titleEl.textContent = 'Öğretmen Aktivite Raporu';
    const map = new Map();
    state.records.forEach((r) => {
      const k = r.teacher || 'Bilinmiyor';
      if (!map.has(k)) map.set(k, { teacher: k, reward: 0, penalty: 0, total: 0 });
      const o = map.get(k);
      o.total++;
      if (r.type === 'reward') o.reward++; else o.penalty++;
    });
    const rows = [...map.values()].sort((a, b) => b.total - a.total);
    bodyEl.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Öğretmen</th><th>Ödül İşlemi</th><th>Ceza İşlemi</th><th>Toplam Giriş</th></tr></thead><tbody>
      ${rows.map((o) => `<tr><td class="fw-700">${esc(o.teacher)}</td><td class="text-emerald">${o.reward}</td><td class="text-rose">${o.penalty}</td><td class="fw-700">${o.total}</td></tr>`).join('')}
    </tbody></table></div>`;
  } else if (type === 'category') {
    titleEl.textContent = 'Davranış Kategori / Kural Analizi';
    const map = new Map();
    state.records.forEach((r) => {
      const k = r.categoryName;
      if (!map.has(k)) map.set(k, { name: k, type: r.type, count: 0, points: 0 });
      const o = map.get(k);
      o.count++;
      o.points += r.points;
    });
    const rows = [...map.values()].sort((a, b) => b.count - a.count);
    bodyEl.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Kategori</th><th>Tür</th><th>Adet</th><th>Toplam Puan</th></tr></thead><tbody>
      ${rows.map((o) => `<tr><td class="fw-700">${esc(o.name)}</td><td><span class="badge ${o.type === 'reward' ? 'badge-emerald' : 'badge-rose'}">${o.type === 'reward' ? 'Ödül' : 'Ceza'}</span></td><td>${o.count}</td><td class="fw-700">${o.type === 'reward' ? '+' : '−'}${o.points}p</td></tr>`).join('')}
    </tbody></table></div>`;
  } else if (type === 'date') {
    titleEl.textContent = 'Son Kayıtlar (Tarih Sıralı)';
    const stMap = new Map(state.students.map((s) => [s.id, s]));
    const rows = [...state.records].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 100);
    bodyEl.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Öğrenci</th><th>Kategori</th><th>Puan</th><th>Öğretmen</th></tr></thead><tbody>
      ${rows.map((r) => {
        const s = stMap.get(r.studentId);
        return `<tr><td>${formatDateTR(r.createdAt)}</td><td>${s ? esc(s.firstName + ' ' + s.lastName + ' (' + s.className + ')') : '-'}</td><td>${esc(r.categoryName)}</td><td class="fw-700 ${r.type === 'reward' ? 'text-emerald' : 'text-rose'}">${r.type === 'reward' ? '+' : '−'}${r.points}p</td><td>${esc(r.teacher)}</td></tr>`;
      }).join('')}
    </tbody></table></div>`;
  }
}

function openBulkPrint() {
  const activeStudents = state.students.filter((s) => s.active);
  document.getElementById('printPreviewArea').innerHTML = `
    <p class="muted mb-12">${esc(state.config.schoolName)} — ${esc(state.config.academicYear)} Toplu Öğrenci Davranış Özeti (${activeStudents.length} öğrenci)</p>
    <div class="table-wrap"><table><thead><tr><th>No</th><th>Ad Soyad</th><th>Sınıf</th><th>Ödül</th><th>Ceza</th><th>Net</th></tr></thead><tbody>
      ${activeStudents.map((s) => {
        const st = getStudentStats(s.id);
        return `<tr><td>${esc(s.no)}</td><td>${esc(s.firstName)} ${esc(s.lastName)}</td><td>${esc(s.className)}</td><td>+${st.reward}p</td><td>-${st.penalty}p</td><td class="fw-700">${st.net >= 0 ? '+' : ''}${st.net}p</td></tr>`;
      }).join('')}
    </tbody></table></div>
  `;
  document.getElementById('printModal').classList.add('open');
}

function printBulkReport() {
  closeModal('printModal');
  switchTab('reports');
  renderReport('student');
  setTimeout(() => window.print(), 200);
}

/* ==================== CSV EXPORTS ==================== */
function exportStudentsCsv() {
  const lines = ['\uFEFFÖğrenci No;Ad;Soyad;Sınıf;Alan;Ödül;Ceza;Net;Durum'];
  for (const s of state.students) {
    const st = getStudentStats(s.id);
    lines.push([s.no, s.firstName, s.lastName, s.className, s.field || '', st.reward, st.penalty, st.net, s.active ? 'Aktif' : 'Arşiv'].join(';'));
  }
  downloadBlob(lines.join('\n'), 'ogrenci-davranis-ozeti.csv', 'text/csv;charset=utf-8');
}

function exportRecordsCsv() {
  const stMap = new Map(state.students.map((s) => [s.id, s]));
  const lines = ['\uFEFFTarih;Öğrenci No;Ad Soyad;Sınıf;Tür;Kategori;Puan;Not;Öğretmen'];
  for (const r of state.records) {
    const s = stMap.get(r.studentId);
    lines.push([
      formatDateTR(r.createdAt),
      s ? s.no : '',
      s ? `${s.firstName} ${s.lastName}` : '',
      s ? s.className : '',
      r.type === 'reward' ? 'Ödül' : 'Ceza',
      r.categoryName,
      r.type === 'reward' ? r.points : -r.points,
      (r.note || '').replace(/[;\n]/g, ' '),
      r.teacher
    ].join(';'));
  }
  downloadBlob(lines.join('\n'), 'davranis-kayitlari.csv', 'text/csv;charset=utf-8');
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ==================== 4. YÖNETİM & VDS API ==================== */
function setAdminTab(tab) {
  document.querySelectorAll('#adminSubtabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.admin === tab));
  document.querySelectorAll('.admin-panel').forEach((p) => p.style.display = 'none');
  document.getElementById('admin-' + tab).style.display = 'block';
  renderAdmin();
}

function openVdsSettings() {
  switchTab('admin');
  setAdminTab('vds');
}

function openNotifications() {
  if (state.pendingSync > 0) {
    toast(`VDS eşitlemesi bekleyen ${state.pendingSync} değişiklik var.`);
  } else {
    toast('Okunmamış bildirim bulunmuyor.');
  }
}

function renderAdmin() {
  const fbAuto = document.getElementById('fbAutoSync');
  if (fbAuto) fbAuto.checked = state.config.fbAutoSync !== false;
  const fbUserEl = document.getElementById('fbAuthUserLabel');
  if (fbUserEl) fbUserEl.textContent = fbUser ? (fbUser.email || 'Oturum Açık') : 'Giriş Yapılmadı';
  const fbSignInBtn = document.getElementById('fbSignInBtn');
  const fbSignOutBtn = document.getElementById('fbSignOutBtn');
  const fbLoginBox = document.getElementById('fbLoginBox');
  if (fbSignInBtn && fbSignOutBtn && fbLoginBox) {
    fbSignInBtn.style.display = fbUser ? 'none' : 'inline-flex';
    fbLoginBox.style.display = fbUser ? 'none' : 'grid';
    fbSignOutBtn.style.display = fbUser ? 'inline-flex' : 'none';
  }
  const fbLastEl = document.getElementById('fbLastSyncLabel');
  if (fbLastEl) fbLastEl.textContent = fbLastSyncAt ? 'Son eşitleme: ' + formatDateTR(fbLastSyncAt) : 'Son eşitleme: -';

  document.getElementById('vdsUrlInput').value = state.config.vdsUrl || '';
  document.getElementById('vdsApiKeyInput').value = state.config.vdsApiKey || '';
  document.getElementById('vdsAutoSync').checked = Boolean(state.config.autoSync);
  document.getElementById('vdsSyncLog').textContent = state.config.lastSyncAt
    ? 'Son eşitleme: ' + formatDateTR(state.config.lastSyncAt)
    : 'Son eşitleme: Henüz yapılmadı.';

  document.getElementById('cfgSchoolName').value = state.config.schoolName;
  document.getElementById('cfgSchoolShort').value = state.config.schoolShort;
  document.getElementById('cfgAcademicYear').value = state.config.academicYear;
  document.getElementById('cfgTeacherName').value = state.config.teacherName;
  const cfgId = document.getElementById('cfgSchoolId');
  if (cfgId) cfgId.value = activeSchoolId;
  const usrCode = document.getElementById('usrSchoolCodeLabel');
  if (usrCode) usrCode.textContent = activeSchoolId;

  renderUsersAdmin();
  renderClassesAdmin();

  // Categories
  document.getElementById('catTotalCount').textContent = state.categories.length;
  document.getElementById('categoriesAdminList').innerHTML = state.categories.map((c) => `
    <div class="toggle-row">
      <div>
        <span class="badge ${c.type === 'reward' ? 'badge-emerald' : 'badge-rose'}">${c.type === 'reward' ? '+' : '−'}${c.points}p</span>
        <strong style="margin-left:8px;">${esc(c.name)}</strong>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <button class="btn btn-sm ${c.active ? 'btn-emerald' : 'btn-outline'}" onclick="toggleCategory('${c.id}')">${c.active ? 'Aktif' : 'Pasif'}</button>
      </div>
    </div>
  `).join('');

  // Audit logs
  document.getElementById('auditCountLabel').textContent = `${state.auditLogs.length} kayıt`;
  document.getElementById('auditTableBody').innerHTML = state.auditLogs.slice(0, 60).map((a) => `
    <tr><td>${formatDateTR(a.at)}</td><td>${esc(a.user)}</td><td><span class="badge badge-slate">${esc(a.action)}</span></td><td>${esc(a.detail)}</td></tr>
  `).join('');
}

function addCategory(e) {
  e.preventDefault();
  const name = document.getElementById('newCatName').value.trim();
  const type = document.getElementById('newCatType').value;
  const points = Math.max(1, Number(document.getElementById('newCatPoints').value) || 5);
  state.categories.push({ id: uid('c'), name, type, points, active: true });
  document.getElementById('newCatName').value = '';
  addAudit('Kategori Ekle', `${name} (${type === 'reward' ? '+' : '-'}${points}p)`);
  saveState(true);
  renderAdmin();
  toast('Kategori eklendi.', 'success');
}

function toggleCategory(catId) {
  const c = state.categories.find((x) => x.id === catId);
  if (!c) return;
  c.active = !c.active;
  saveState(true);
  renderAdmin();
}

function saveSchoolConfig() {
  state.config.schoolName = document.getElementById('cfgSchoolName').value.trim() || 'Anadolu Lisesi';
  state.config.schoolShort = document.getElementById('cfgSchoolShort').value.trim() || 'DAVRANIŞ TAKİP';
  state.config.academicYear = document.getElementById('cfgAcademicYear').value.trim() || '2026-2027';
  state.config.teacherName = document.getElementById('cfgTeacherName').value.trim() || 'Yönetici';
  addAudit('Okul Ayarları', 'Okul bilgileri güncellendi.');
  saveState(true);
  renderHeader();
  toast('Okul bilgileri kaydedildi.', 'success');
}

function saveVdsSettings() {
  state.config.vdsUrl = document.getElementById('vdsUrlInput').value.trim().replace(/\/+$/, '');
  state.config.vdsApiKey = document.getElementById('vdsApiKeyInput').value.trim();
  state.config.autoSync = document.getElementById('vdsAutoSync').checked;
  saveState(false);
  updateSyncIndicators();
  toast('VDS API ayarları kaydedildi.', 'success');
}

async function testVdsConnection() {
  saveVdsSettings();
  if (!state.config.vdsUrl) {
    toast('Önce VDS Sunucu URL adresini girin.', 'error');
    return;
  }
  try {
    const res = await fetch(`${state.config.vdsUrl}/api/health`, {
      headers: state.config.vdsApiKey ? { Authorization: `Bearer ${state.config.vdsApiKey}` } : {}
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    toast(`VDS bağlantısı başarılı! (${data.status || 'ok'})`, 'success');
  } catch (e) {
    toast('VDS bağlantı hatası: ' + e.message, 'error');
  }
}

async function syncWithVds(direction = 'push', silent = false) {
  if (!state.config.vdsUrl || !state.config.vdsApiKey) {
    if (!silent) toast('VDS URL ve API Anahtarını yapılandırın.', 'error');
    return;
  }
  try {
    if (direction === 'push') {
      const res = await fetch(`${state.config.vdsUrl}/api/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.config.vdsApiKey}`
        },
        body: JSON.stringify({
          config: { ...state.config, vdsApiKey: undefined },
          categories: state.categories,
          students: state.students,
          records: state.records,
          auditLogs: state.auditLogs.slice(0, 200)
        })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      state.pendingSync = 0;
      state.config.lastSyncAt = new Date().toISOString();
      saveState(false);
      if (!silent) toast('Tüm veriler VDS sunucusuna kaydedildi.', 'success');
    } else {
      const res = await fetch(`${state.config.vdsUrl}/api/sync`, {
        headers: { Authorization: `Bearer ${state.config.vdsApiKey}` }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (Array.isArray(data.students)) state.students = data.students;
      if (Array.isArray(data.records)) state.records = data.records;
      if (Array.isArray(data.categories) && data.categories.length) state.categories = data.categories;
      if (Array.isArray(data.auditLogs)) state.auditLogs = data.auditLogs;
      state.pendingSync = 0;
      state.config.lastSyncAt = new Date().toISOString();
      saveState(false);
      renderHome();
      renderStudents();
      renderAdmin();
      if (!silent) toast('Güncel veriler VDS sunucusundan alındı.', 'success');
    }
  } catch (e) {
    if (!silent) toast('VDS eşitleme hatası: ' + e.message, 'error');
  }
}

/* ==================== BACKUP ==================== */
function downloadJsonBackup() {
  const safe = { ...state, config: { ...state.config, vdsApiKey: '' } };
  downloadBlob(JSON.stringify(safe, null, 2), `davranis-takip-yedek-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
}

function restoreJsonBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed.students) || !Array.isArray(parsed.records)) {
        throw new Error('Geçersiz yedek dosyası');
      }
      state = {
        ...parsed,
        config: { ...state.config, ...(parsed.config || {}), vdsApiKey: state.config.vdsApiKey || '' },
        pendingSync: 1
      };
      saveState(false);
      renderHeader();
      renderHome();
      renderStudents();
      renderAdmin();
      toast('Yedek başarıyla geri yüklendi.', 'success');
    } catch (e) {
      toast('Yedek okunamadı: ' + e.message, 'error');
    }
  };
  reader.readAsText(file);
}

function resetDemoData() {
  if (!confirm('Tüm yerel veriler sıfırlanıp demo verileri yüklenecek. Emin misiniz?')) return;
  const vdsUrl = state.config.vdsUrl;
  const vdsApiKey = state.config.vdsApiKey;
  state = buildDemoState();
  state.config.vdsUrl = vdsUrl;
  state.config.vdsApiKey = vdsApiKey;
  saveState(false);
  renderHeader();
  renderHome();
  renderStudents();
  renderAdmin();
  toast('Demo verileri yüklendi.', 'success');
}

/* ==================== DRAG & DROP + INIT ==================== */
function setupDropzone() {
  const dz = document.getElementById('impDropzone');
  if (!dz) return;
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => {
    e.preventDefault();
    dz.classList.add('dragover');
  }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
  }));
  dz.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.files[0]) {
      handleImportFile(e.dataTransfer.files[0]);
    }
  });
}

/* ==================== FIREBASE FIRESTORE (amelul-defterul) ==================== */
function initFirebase() {
  if (typeof firebase === 'undefined' || !window.FIREBASE_CONFIG) {
    updateSyncIndicators();
    return;
  }
  try {
    fbApp = firebase.apps && firebase.apps.length
      ? firebase.app()
      : firebase.initializeApp(window.FIREBASE_CONFIG);
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();
    fbReady = true;

    const projEl = document.getElementById('fbProjectIdLabel');
    if (projEl) projEl.textContent = window.FIREBASE_CONFIG.projectId;

    // Çevrimdışı kalıcılık (yalnızca http/https üzerinde — file:// üzerinde takılmayı önler)
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      fbDb.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    }

    fbAuth.onAuthStateChanged((user) => {
      fbUser = user || null;
      renderHeader();
      updateSyncIndicators();
      if (fbUser) {
        startFirestoreRealtimeListener();
      } else if (fbUnsubscribe) {
        fbUnsubscribe();
        fbUnsubscribe = null;
      }
      if (document.getElementById('tab-admin').classList.contains('active')) {
        renderAdmin();
      }
    });

    updateSyncIndicators();
  } catch (err) {
    console.warn('Firebase başlatılamadı:', err);
    fbReady = false;
    updateSyncIndicators();
  }
}

function getSchoolDocRef(schoolId = activeSchoolId) {
  return fbDb.collection('schools').doc(sanitizeSchoolId(schoolId));
}

function saveFbAutoSync() {
  state.config.fbAutoSync = document.getElementById('fbAutoSync').checked;
  saveState(false);
}

function showFbStatusBox(message, variant = 'info') {
  const box = document.getElementById('fbSyncStatusBox');
  if (!box) return;
  box.style.display = 'flex';
  if (variant === 'success') {
    box.style.background = 'var(--emerald-50)';
    box.style.borderColor = 'var(--emerald-100)';
    box.style.color = 'var(--emerald-700)';
  } else if (variant === 'error') {
    box.style.background = 'var(--rose-50)';
    box.style.borderColor = 'var(--rose-100)';
    box.style.color = 'var(--rose-700)';
  } else {
    box.style.background = 'var(--blue-50)';
    box.style.borderColor = 'var(--blue-100)';
    box.style.color = 'var(--blue-700)';
  }
  box.innerHTML = message;
}

function explainFirestoreError(e) {
  const code = e && e.code ? e.code : '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'E-posta veya şifre hatalı (ya da bu hesap Firebase Authentication → Users listesinde henüz ekli değil). Yeni hesap için "İlk Yönetici Hesabımı Oluştur" butonunu kullanın.';
  }
  if (code === 'auth/invalid-email') {
    return 'Geçersiz e-posta adresi formatı. Lütfen kontrol edin.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Bu e-posta zaten kayıtlı! Lütfen "🔑 Giriş Yap" butonunu kullanın.';
  }
  if (code === 'auth/weak-password') {
    return 'Şifre çok kısa. En az 6 karakter girin.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password girişi Firebase Console → Authentication → Sign-in method bölümünde kapalı.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Çok fazla başarısız deneme yapıldı. Birkaç dakika bekleyip tekrar deneyin.';
  }
  if (code === 'auth/network-request-failed') {
    return 'İnternet bağlantısı hatası. Bağlantınızı kontrol edip tekrar deneyin.';
  }
  if (code === 'permission-denied') {
    return 'Firestore yetki reddedildi (permission-denied)! Firebase Console → Firestore Database → Rules sekmesinde "allow read, write: if request.auth != null;" kuralını yayınlayın.';
  }
  if (code === 'not-found') {
    return 'Firestore veritabanı henüz oluşturulmamış. Firebase Console → Build → Firestore Database → Create database deyin.';
  }
  if (code === 'unavailable') {
    return 'İnternet veya Firebase sunucusuna ulaşılamadı. Bağlantınızı kontrol edin.';
  }
  return (e && (e.message || e.code)) || 'Bilinmeyen hata';
}

function recordLoginInfo(email, authUid) {
  const now = new Date().toISOString();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!Array.isArray(state.users)) state.users = [];
  const existing = state.users.find((u) => (u.email || '').toLowerCase() === cleanEmail);
  const fallbackName = cleanEmail ? cleanEmail.split('@')[0] : 'Yönetici';
  if (existing) {
    existing.lastLoginAt = now;
    existing.authSynced = true;
    existing.uid = authUid || existing.uid || '';
    state.config.teacherName = existing.name;
    state.config.teacherRole = ROLE_LABELS[existing.role] || existing.role;
  } else if (cleanEmail) {
    const newName = (state.config.teacherName && state.config.teacherName !== 'Mustafa Ersoy')
      ? state.config.teacherName
      : fallbackName;
    state.users.push({
      id: uid('u'),
      name: newName,
      email: cleanEmail,
      role: 'admin',
      schoolId: activeSchoolId,
      authSynced: true,
      uid: authUid || '',
      lastLoginAt: now,
      createdAt: now
    });
    state.config.teacherName = newName;
    state.config.teacherRole = cleanEmail;
  }
  state.config.lastLoginAt = now;
  state.config.lastLoginEmail = cleanEmail;
  addAudit('Giriş Yapıldı', `${cleanEmail} (${activeSchoolId})`);
  saveState(false);
}

async function firebaseSignIn() {
  if (!fbReady) { toast('Firebase SDK yüklenemedi. İnternet bağlantısını kontrol edin.', 'error'); return; }
  const email = document.getElementById('fbEmailInput').value.trim().toLowerCase();
  const pass = document.getElementById('fbPasswordInput').value;
  if (!email || !pass) { toast('E-posta ve şifre girin.', 'error'); return; }
  const btn = document.getElementById('fbSignInBtn');
  try {
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Giriş yapılıyor...'; }
    showFbStatusBox('⏳ Giriş yapılıyor...', 'info');
    const cred = await fbAuth.signInWithEmailAndPassword(email, pass);
    fbUser = cred.user;
    document.getElementById('fbPasswordInput').value = '';
    recordLoginInfo(email, cred.user && cred.user.uid);
    updateSyncIndicators();
    renderHeader();
    renderAdmin();
    // Giriş ekranı açıksa hemen kapat
    const overlay = document.getElementById('authOverlay');
    if (overlay) overlay.classList.remove('open');
    toast('Giriş başarılı! Veriler Firestore ile eşitleniyor...', 'success');
    await syncFirestore('push', false);
  } catch (e) {
    const msg = explainFirestoreError(e);
    showFbStatusBox('❌ Giriş hatası: ' + esc(msg), 'error');
    toast('Giriş hatası: ' + msg, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔑 Giriş Yap'; }
  }
}

async function firebaseSignOut() {
  if (!fbAuth) return;
  await fbAuth.signOut();
  showFbStatusBox('ℹ️ Oturum kapatıldı.', 'info');
  toast('Oturum kapatıldı.', 'info');
  renderAdmin();
}

async function testFirestoreConnection() {
  if (!fbReady) { toast('Firebase hazır değil.', 'error'); return; }
  try {
    showFbStatusBox('⏳ Firestore bağlantısı test ediliyor...', 'info');
    const snap = await getSchoolDocRef().get();
    if (snap.exists) {
      const d = snap.data() || {};
      const msg = `✅ Firestore bağlantısı başarılı! (<code>schools/${esc(activeSchoolId)}</code> — ${(d.students || []).length} öğrenci, ${(d.records || []).length} kayıt, ${(d.users || []).length} kullanıcı)`;
      showFbStatusBox(msg, 'success');
      toast('Firestore bağlantısı başarılı! Kayıtlı veri bulundu.', 'success');
    } else {
      showFbStatusBox(`✅ Firestore bağlantısı başarılı! (<code>schools/${esc(activeSchoolId)}</code> henüz boş — <strong>Firestore'a Gönder</strong> butonuna basın.)`, 'info');
      toast('Firestore bağlantısı başarılı! Henüz veri gönderilmemiş.', 'success');
    }
  } catch (e) {
    const msg = explainFirestoreError(e);
    showFbStatusBox('❌ Firestore erişim hatası: ' + esc(msg), 'error');
    toast('Firestore erişim hatası: ' + msg, 'error');
  }
}

function startFirestoreRealtimeListener() {
  if (!fbReady || !fbDb) return;
  if (fbUnsubscribe) { fbUnsubscribe(); fbUnsubscribe = null; }
  const ref = getSchoolDocRef();
  fbUnsubscribe = ref.onSnapshot((snap) => {
    if (!snap.exists || snap.metadata.hasPendingWrites) return;
    const data = snap.data();
    if (!data) return;
    if (fbLastSyncAt && data.updatedAt && data.updatedAt === fbLastSyncAt) return;

    fbSuppressLocalPush = true;
    try {
      if (data.config && typeof data.config === 'object') {
        state.config = { ...state.config, ...data.config };
      }
      if (Array.isArray(data.categories) && data.categories.length) state.categories = data.categories;
      if (Array.isArray(data.classes)) state.classes = data.classes;
      if (Array.isArray(data.users)) state.users = data.users;
      if (Array.isArray(data.students)) {
        // Yerelde önbellekte bulunan fotoğrafları koru
        const oldPhotos = new Map(state.students.map((s) => [String(s.no).trim(), s.photo || '']));
        state.students = data.students.map((s) => ({
          ...s,
          photo: s.photo || oldPhotos.get(String(s.no).trim()) || ''
        }));
      }
      if (Array.isArray(data.records)) state.records = data.records;
      if (Array.isArray(data.auditLogs)) state.auditLogs = data.auditLogs;
      state.pendingSync = 0;
      fbLastSyncAt = data.updatedAt || new Date().toISOString();
      try { localStorage.setItem(getStorageKey(activeSchoolId), JSON.stringify(state)); } catch {}
      renderHeader();
      renderHome();
      renderStudents();
      if (document.getElementById('tab-admin').classList.contains('active')) renderAdmin();
      updateSyncIndicators();
    } finally {
      fbSuppressLocalPush = false;
    }
  }, (err) => {
    console.warn('Firestore gerçek zamanlı dinleme hatası:', err);
  });
}

async function uploadStudentPhotosToFirestore(photoEntries) {
  if (!fbReady || !fbDb || !photoEntries.length) return 0;
  const col = getSchoolDocRef().collection('photos');
  let uploaded = 0;
  const nowIso = new Date().toISOString();
  // Firestore batch max 500 -> güvenli 150'lik paketler
  for (let i = 0; i < photoEntries.length; i += 150) {
    const batch = fbDb.batch();
    const slice = photoEntries.slice(i, i + 150);
    for (const p of slice) {
      const docId = String(p.no || '').trim();
      if (!docId || !p.dataUrl) continue;
      batch.set(col.doc(docId), { no: docId, dataUrl: p.dataUrl, updatedAt: nowIso }, { merge: true });
      uploaded++;
    }
    await batch.commit();
  }
  return uploaded;
}

async function fetchStudentPhotosFromFirestore() {
  if (!fbReady || !fbDb) return 0;
  const snap = await getSchoolDocRef().collection('photos').get();
  if (snap.empty) return 0;
  const map = new Map();
  snap.forEach((doc) => {
    const d = doc.data();
    if (d && d.dataUrl) map.set(String(doc.id).trim(), d.dataUrl);
  });
  let applied = 0;
  state.students.forEach((s) => {
    const p = map.get(String(s.no).trim());
    if (p) { s.photo = p; applied++; }
  });
  return applied;
}

async function syncFirestore(direction = 'push', silent = false) {
  if (!fbReady || fbSuppressLocalPush) {
    if (!silent && !fbReady) toast('Firebase Firestore hazır değil.', 'error');
    return false;
  }
  const pushBtn = document.getElementById('fbPushBtn');
  const pullBtn = document.getElementById('fbPullBtn');
  if (!silent) {
    if (direction === 'push' && pushBtn) { pushBtn.disabled = true; pushBtn.textContent = '⏳ Gönderiliyor...'; }
    if (direction === 'pull' && pullBtn) { pullBtn.disabled = true; pullBtn.textContent = '⏳ Çekiliyor...'; }
    showFbStatusBox(direction === 'push' ? '⏳ Veriler Firestore\'a gönderiliyor...' : '⏳ Veriler Firestore\'dan alınıyor...', 'info');
  }

  try {
    const ref = getSchoolDocRef();
    if (direction === 'push') {
      const nowIso = new Date().toISOString();
      // Fotoğrafları ana dokümandan ayır (1 MB sınırına asla takılmasın)
      const photosToUpload = state.students
        .filter((s) => s.photo && s.photo.startsWith('data:image'))
        .map((s) => ({ no: s.no, dataUrl: s.photo }));
      const lightStudents = state.students.map((s) => ({
        ...s,
        hasPhoto: Boolean(s.photo),
        photo: ''
      }));

      const payload = {
        schoolId: activeSchoolId,
        config: {
          schoolName: state.config.schoolName,
          schoolShort: state.config.schoolShort,
          academicYear: state.config.academicYear,
          teacherName: state.config.teacherName,
          teacherRole: state.config.teacherRole,
          fbAutoSync: state.config.fbAutoSync !== false,
          lastLoginAt: state.config.lastLoginAt || nowIso,
          lastLoginEmail: state.config.lastLoginEmail || (fbUser ? fbUser.email : '')
        },
        categories: state.categories,
        classes: state.classes || [],
        users: state.users || [],
        students: lightStudents,
        records: state.records,
        auditLogs: state.auditLogs.slice(0, 200),
        updatedAt: nowIso,
        updatedBy: fbUser ? (fbUser.email || fbUser.uid) : (state.config.teacherName || 'yerel')
      };

      const sizeBytes = new Blob([JSON.stringify(payload)]).size;
      if (sizeBytes > 950 * 1024) {
        throw new Error(`Ana veri boyutu (${Math.round(sizeBytes / 1024)} KB) Firestore 1 MB sınırına çok yakın.`);
      }

      await ref.set(payload, { merge: true });
      let uploadedPhotos = 0;
      if (photosToUpload.length) {
        uploadedPhotos = await uploadStudentPhotosToFirestore(photosToUpload).catch(() => 0);
      }

      state.pendingSync = 0;
      fbLastSyncAt = nowIso;
      state.config.lastSyncAt = fbLastSyncAt;
      try { localStorage.setItem(getStorageKey(activeSchoolId), JSON.stringify(state)); } catch {}
      updateSyncIndicators();

      const okHtml = `✅ <strong>Firestore'a aktarıldı (Gerçek Zamanlı)!</strong> · Yol: <code>schools/${esc(activeSchoolId)}</code> · ` +
        `${lightStudents.length} öğrenci · ${state.records.length} kayıt · ${uploadedPhotos} fotoğraf · ${Math.round(sizeBytes / 1024)} KB · ${formatDateTR(nowIso)}`;
      showFbStatusBox(okHtml, 'success');
      if (document.getElementById('tab-admin').classList.contains('active')) renderAdmin();
      if (!silent) toast('Tüm veriler amelul-defterul Firestore veritabanına kaydedildi!', 'success');
      return true;
    } else {
      const snap = await ref.get({ source: 'server' }).catch(() => ref.get());
      if (!snap.exists) {
        showFbStatusBox(`ℹ️ <code>schools/${esc(activeSchoolId)}</code> altında henüz kayıtlı veri yok.`, 'info');
        if (!silent) toast('Firestore içinde henüz kayıtlı veri yok.', 'info');
        return false;
      }
      const data = snap.data();
      if (data.config && typeof data.config === 'object') {
        state.config = { ...state.config, ...data.config };
      }
      if (Array.isArray(data.categories) && data.categories.length) state.categories = data.categories;
      if (Array.isArray(data.classes)) state.classes = data.classes;
      if (Array.isArray(data.users)) state.users = data.users;
      if (Array.isArray(data.students)) state.students = data.students;
      if (Array.isArray(data.records)) state.records = data.records;
      if (Array.isArray(data.auditLogs)) state.auditLogs = data.auditLogs;
      const loadedPhotos = await fetchStudentPhotosFromFirestore().catch(() => 0);

      state.pendingSync = 0;
      fbLastSyncAt = data.updatedAt || new Date().toISOString();
      try { localStorage.setItem(getStorageKey(activeSchoolId), JSON.stringify(state)); } catch {}
      renderHeader();
      renderHome();
      renderStudents();
      renderAdmin();
      showFbStatusBox(`✅ <strong>Firestore'dan alındı!</strong> · ${state.students.length} öğrenci · ${state.records.length} kayıt · ${loadedPhotos} fotoğraf`, 'success');
      if (!silent) toast('Veriler Firestore veritabanından başarıyla alındı!', 'success');
      return true;
    }
  } catch (e) {
    console.error('Firestore eşitleme hatası:', e);
    const msg = explainFirestoreError(e);
    showFbStatusBox('❌ <strong>Firestore Hatası:</strong> ' + esc(msg), 'error');
    if (!silent) toast('Firestore hatası: ' + msg, 'error');
    return false;
  } finally {
    if (pushBtn) { pushBtn.disabled = false; pushBtn.textContent = "⬆️ Firestore'a Gönder"; }
    if (pullBtn) { pullBtn.disabled = false; pullBtn.textContent = "⬇️ Firestore'dan Çek"; }
  }
}

/* ==================== FOTOĞRAF SIKIŞTIRMA & TOPLU EŞLEŞTİRME ==================== */
function compressImageFile(file, maxSize = 220, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function openPhotoMatchModal() {
  photoMatchItems = [];
  document.getElementById('photoMatchInput').value = '';
  document.getElementById('photoMatchPreviewList').innerHTML = '';
  document.getElementById('photoMatchApplyBtn').style.display = 'none';
  document.getElementById('photoMatchModal').classList.add('open');
}

/* e-Okul Fotoğraflı Sınıf Listesi PDF sayfalarındaki portre kutularını otomatik kırp & öğrenci no ile eşleştir */
async function extractPhotosFromEokulPdf(file, statusCb) {
  if (typeof pdfjsLib === 'undefined') {
    throw new Error('PDF.js kütüphanesi yüklenemedi. İnternet bağlantısını kontrol edin.');
  }
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const extracted = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    if (statusCb) statusCb(`${file.name}: Sayfa ${p}/${pdf.numPages} taranıyor...`);
    const page = await pdf.getPage(p);
    const scale = 2.0;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    await page.render({ canvasContext: ctx, viewport }).promise;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const textContent = await page.getTextContent();
    // Her öğrenci numarasını bul (alt bilgi satırını hariç tut)
    const numItems = [];
    for (const item of textContent.items) {
      const s = String(item.str || '').trim();
      if (!/^\d{1,6}$/.test(s)) continue;
      const pdfX = item.transform[4];
      const pdfY = item.transform[5];
      if (pdfY < 90 || pdfY > viewport.height / scale - 90) continue; // başlık ve alt bilgiyi atla
      const cx = (pdfX + (item.width || 12) / 2) * scale;
      const cy = viewport.height - pdfY * scale;
      numItems.push({ no: s, cx, cy });
    }

    const colW = Math.round(viewport.width * 0.105);
    const boxH = Math.round(colW * 1.24);

    for (const ni of numItems) {
      // Numaranın üstündeki siyah çerçeveli fotoğraf kutusunu bul
      const crop = cropPortraitAboveAnchor(imgData, canvas.width, canvas.height, ni.cx, ni.cy, colW, boxH);
      const outCanvas = document.createElement('canvas');
      outCanvas.width = 150;
      outCanvas.height = 180;
      outCanvas.getContext('2d').drawImage(canvas, crop.x, crop.y, crop.w, crop.h, 0, 0, 150, 180);
      extracted.push({
        fileName: `${file.name} (s.${p}) — No: ${ni.no}`,
        no: ni.no,
        dataUrl: outCanvas.toDataURL('image/jpeg', 0.72)
      });
    }
  }
  return extracted;
}

function isDarkPixel(data, w, x, y) {
  const i = (y * w + x) * 4;
  return (data[i] + data[i + 1] + data[i + 2]) < 240;
}

function cropPortraitAboveAnchor(imgData, W, H, cx, cy, approxW, approxH) {
  const data = imgData.data;
  const xCenter = Math.max(10, Math.min(W - 10, Math.round(cx)));
  const searchStartY = Math.max(10, Math.min(H - 5, Math.round(cy - 18)));
  const searchEndY = Math.max(5, searchStartY - Math.round(approxH * 0.65));

  // Alt kenar çizgisini bul (yatay koyu piksel yoğunluğu yüksek satır)
  let bottomY = -1;
  for (let y = searchStartY; y >= searchEndY; y--) {
    let dark = 0;
    const half = Math.round(approxW * 0.32);
    for (let x = Math.max(0, xCenter - half); x < Math.min(W, xCenter + half); x += 2) {
      if (isDarkPixel(data, W, x, y)) dark++;
    }
    if (dark > half * 0.65) { bottomY = y; break; }
  }

  if (bottomY > 0) {
    // Alt çizginin sol ve sağ sınırlarını takip et
    let leftX = xCenter;
    while (leftX > 0 && isDarkPixel(data, W, leftX, bottomY)) leftX--;
    let rightX = xCenter;
    while (rightX < W - 1 && isDarkPixel(data, W, rightX, bottomY)) rightX++;
    const detectedW = rightX - leftX;
    if (detectedW > approxW * 0.65 && detectedW < approxW * 1.45) {
      // Üst kenarı bul
      let topY = bottomY - Math.round(detectedW * 1.24);
      const midX = Math.round((leftX + rightX) / 2);
      for (let y = bottomY - Math.round(detectedW * 1.0); y >= Math.max(0, bottomY - Math.round(detectedW * 1.55)); y--) {
        let dark = 0;
        const half = Math.round(detectedW * 0.32);
        for (let x = Math.max(0, midX - half); x < Math.min(W, midX + half); x += 2) {
          if (isDarkPixel(data, W, x, y)) dark++;
        }
        if (dark > half * 0.65) { topY = y; break; }
      }
      return {
        x: Math.max(0, leftX + 2),
        y: Math.max(0, topY + 2),
        w: Math.max(20, rightX - leftX - 4),
        h: Math.max(20, bottomY - topY - 4)
      };
    }
  }

  // Fallback: numaradan yukarı standart oranlı kutu
  const fallbackY = Math.max(0, Math.round(cy - approxH - 36));
  const fallbackX = Math.max(0, Math.round(xCenter - approxW / 2));
  return {
    x: fallbackX,
    y: fallbackY,
    w: Math.min(W - fallbackX, approxW),
    h: Math.min(H - fallbackY, approxH)
  };
}

async function handlePhotoMatchFiles(fileList) {
  const files = [...(fileList || [])];
  if (!files.length) return;
  photoMatchItems = [];
  const listEl = document.getElementById('photoMatchPreviewList');
  const setStatus = (msg) => { listEl.innerHTML = `<div class="empty-state">${esc(msg)}</div>`; };
  setStatus('Dosyalar işleniyor ve öğrenci numaraları/isimleri eşleştiriliyor...');

  const byNo = new Map(state.students.map((s) => [String(s.no).trim(), s]));

  for (const file of files) {
    try {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'pdf') {
        const pdfPhotos = await extractPhotosFromEokulPdf(file, setStatus);
        for (const item of pdfPhotos) {
          const match = byNo.get(String(item.no).trim());
          photoMatchItems.push({
            fileName: item.fileName,
            dataUrl: item.dataUrl,
            studentId: match ? match.id : '',
            matchBy: match ? 'PDF Numara' : ''
          });
        }
      } else {
        const dataUrl = await compressImageFile(file, 180, 0.72);
        const baseName = file.name.replace(/\.[^.]+$/, '');
        const normName = normalizeTr(baseName);
        const nums = baseName.match(/\d{1,6}/g) || [];
        let match = state.students.find((s) => nums.includes(String(s.no).trim()));
        let matchBy = match ? 'Numara' : '';
        if (!match) {
          match = state.students.find((s) => {
            const full = normalizeTr(`${s.firstName} ${s.lastName}`);
            return full && (normName.includes(full) || full.includes(normName));
          });
          if (match) matchBy = 'İsim';
        }
        photoMatchItems.push({
          fileName: file.name,
          dataUrl,
          studentId: match ? match.id : '',
          matchBy
        });
      }
    } catch (e) {
      console.warn('Dosya işlenemedi:', file.name, e);
      toast(`${file.name} okunamadı: ${e.message || e}`, 'error');
    }
  }

  const matchedCount = photoMatchItems.filter((x) => x.studentId).length;
  const optionsHtml = '<option value="">— Eşleştirme (Atla) —</option>' +
    state.students.map((s) => `<option value="${s.id}">${esc(s.no)} · ${esc(s.firstName)} ${esc(s.lastName)} (${esc(s.className)})</option>`).join('');

  listEl.innerHTML = `<div class="notice-banner" style="margin-top:0;margin-bottom:10px;">
    <span>Toplam <strong>${photoMatchItems.length}</strong> fotoğraf çıkarıldı · Eşleşen: <strong>${matchedCount}</strong> · Eşleşmeyen: <strong>${photoMatchItems.length - matchedCount}</strong></span>
  </div>` + photoMatchItems.slice(0, 250).map((item, idx) => `
    <div class="photo-match-row">
      <img class="photo-match-thumb" src="${item.dataUrl}" alt="" />
      <div style="flex:1;min-width:140px;">
        <div class="fw-700" style="font-size:12px;">${esc(item.fileName)}</div>
        <span class="badge ${item.studentId ? 'badge-emerald' : 'badge-amber'}">${item.studentId ? 'Eşleşti (' + item.matchBy + ')' : 'Eşleşme Bulunamadı'}</span>
      </div>
      <select class="select" style="max-width:260px;" onchange="photoMatchItems[${idx}].studentId=this.value;">
        ${optionsHtml.replace(`value="${item.studentId}"`, `value="${item.studentId}" selected`)}
      </select>
    </div>
  `).join('') + (photoMatchItems.length > 250 ? `<p class="muted mt-8">... ve ${photoMatchItems.length - 250} fotoğraf daha hazır (hepsi kaydedilecek).</p>` : '');

  document.getElementById('photoMatchApplyBtn').style.display = photoMatchItems.length ? 'inline-flex' : 'none';
}

/* ==================== CEP TELEFONU EŞLEŞTİRME (BABA / ANNE / ÖĞRENCİ) ==================== */
let phoneImportItems = [];

function cleanPhoneCell(val) {
  const s = String(val ?? '').trim();
  if (!s || /bo[şs]/i.test(s) || s === '-' || s === '--') return '';
  const digits = s.replace(/\D+/g, '');
  if (digits.length < 10) return '';
  return digits.length === 10 && digits.startsWith('5') ? '0' + digits : digits.slice(-11);
}

function openPhoneImportModal() {
  phoneImportItems = [];
  document.getElementById('phoneImportInput').value = '';
  document.getElementById('phoneImportSummary').style.display = 'none';
  document.getElementById('phoneImportPreviewWrap').style.display = 'none';
  document.getElementById('phoneImportPreviewBody').innerHTML = '';
  document.getElementById('phoneImportApplyBtn').style.display = 'none';
  document.getElementById('phoneImportModal').classList.add('open');
}

async function handlePhoneImportFile(file) {
  if (!file) return;
  try {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    let matrix = [];
    if (ext === 'csv') {
      const text = (await file.text()).replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const sep = lines[0] && lines[0].includes(';') ? ';' : ',';
      matrix = lines.map((l) => l.split(sep).map((c) => c.replace(/^"|"$/g, '').trim()));
    } else {
      if (typeof XLSX === 'undefined') throw new Error('Excel kütüphanesi yüklenemedi.');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    }

    // Başlık satırını bul
    let headerIdx = -1;
    let col = { first: -1, last: -1, full: -1, no: -1, guardian: -1, father: -1, mother: -1, student: -1 };
    for (let i = 0; i < Math.min(10, matrix.length); i++) {
      const r = matrix[i].map(normalizeTr);
      const hasTel = r.some((c) => c.includes('telefon') || c.includes('cep') || c.includes('baba') || c.includes('anne'));
      const hasNoOrName = r.some((c) => c.includes('numara') || c === 'no' || c.includes('adi'));
      if (hasTel && hasNoOrName) {
        headerIdx = i;
        col.first = r.findIndex((c) => c === 'adi' || c === 'ad');
        col.last = r.findIndex((c) => c === 'soyadi' || c === 'soyad');
        col.full = r.findIndex((c) => c.includes('adi soyadi') || c.includes('ad soyad'));
        col.no = r.findIndex((c) => c.includes('numara') || c.includes('ogrenci no') || c.includes('okul no') || c === 'no');
        col.guardian = r.findIndex((c) => c.includes('velisi') || c === 'veli');
        col.father = r.findIndex((c) => c.includes('baba'));
        col.mother = r.findIndex((c) => c.includes('anne'));
        col.student = r.findIndex((c) => c.includes('ogrenci cep') || (c.includes('ogrenci') && c.includes('tel')));
        break;
      }
    }
    if (headerIdx < 0) throw new Error('Telefon sütun başlıkları bulunamadı (Adı, Soyadı, Numarası, Baba/Anne/Öğrenci Cep Telefonu).');

    const byNo = new Map(state.students.map((s) => [String(s.no).trim(), s]));
    const byName = new Map(state.students.map((s) => [normalizeTr(`${s.firstName} ${s.lastName}`), s]));

    phoneImportItems = [];
    for (let i = headerIdx + 1; i < matrix.length; i++) {
      const row = matrix[i];
      if (!row || row.every((c) => !String(c ?? '').trim())) continue;
      let firstName = '', lastName = '';
      if (col.full >= 0) {
        const sp = splitFullName(row[col.full]);
        firstName = sp.firstName; lastName = sp.lastName;
      } else {
        firstName = col.first >= 0 ? String(row[col.first] || '').trim() : '';
        lastName = col.last >= 0 ? String(row[col.last] || '').trim() : '';
      }
      const no = col.no >= 0 ? String(row[col.no] || '').trim() : '';
      if (!firstName && !no) continue;

      const guardianType = col.guardian >= 0 ? String(row[col.guardian] || '').trim().toUpperCase() : '';
      const fatherPhone = col.father >= 0 ? cleanPhoneCell(row[col.father]) : '';
      const motherPhone = col.mother >= 0 ? cleanPhoneCell(row[col.mother]) : '';
      const studentPhone = col.student >= 0 ? cleanPhoneCell(row[col.student]) : '';

      // Önce numara ile, bulunamazsa Adı + Soyadı ile eşleştir
      let match = no ? byNo.get(no) : null;
      let matchBy = match ? 'Numara' : '';
      if (!match && firstName) {
        match = byName.get(normalizeTr(`${firstName} ${lastName}`));
        if (match) matchBy = 'İsim';
      }

      phoneImportItems.push({
        no,
        fullName: `${firstName} ${lastName}`.trim(),
        guardianType,
        fatherPhone,
        motherPhone,
        studentPhone,
        studentId: match ? match.id : '',
        matchBy
      });
    }

    const matchedCount = phoneImportItems.filter((x) => x.studentId).length;
    const sumEl = document.getElementById('phoneImportSummary');
    sumEl.style.display = 'flex';
    sumEl.innerHTML = `<span>Toplam <strong>${phoneImportItems.length}</strong> satır okundu · Eşleşen: <strong>${matchedCount}</strong> · Eşleşmeyen: <strong>${phoneImportItems.length - matchedCount}</strong></span>`;
    document.getElementById('phoneImportPreviewWrap').style.display = 'block';
    document.getElementById('phoneImportPreviewBody').innerHTML = phoneImportItems.slice(0, 250).map((it) => `
      <tr>
        <td><span class="badge ${it.studentId ? 'badge-emerald' : 'badge-amber'}">${it.studentId ? 'Eşleşti (' + it.matchBy + ')' : 'Eşleşmedi'}</span></td>
        <td>${esc(it.no)}</td>
        <td class="fw-700">${esc(it.fullName)}</td>
        <td>${esc(it.guardianType || '-')}</td>
        <td>${esc(it.fatherPhone || '-')}</td>
        <td>${esc(it.motherPhone || '-')}</td>
        <td>${esc(it.studentPhone || '-')}</td>
      </tr>
    `).join('');
    document.getElementById('phoneImportApplyBtn').style.display = matchedCount ? 'inline-flex' : 'none';
  } catch (e) {
    toast('Telefon listesi okunamadı: ' + (e.message || e), 'error');
  }
}

async function applyPhoneImport() {
  let updated = 0;
  const stMap = new Map(state.students.map((s) => [s.id, s]));
  for (const it of phoneImportItems) {
    if (!it.studentId) continue;
    const s = stMap.get(it.studentId);
    if (!s) continue;
    if (it.fatherPhone) s.fatherPhone = it.fatherPhone;
    if (it.motherPhone) s.motherPhone = it.motherPhone;
    if (it.studentPhone) s.studentPhone = it.studentPhone;
    if (it.guardianType) s.guardianType = it.guardianType;
    // Veli Girişi portalı için ana veli telefonunu güncelle
    if (it.guardianType === 'ANNE' && it.motherPhone) s.parentPhone = it.motherPhone;
    else if (it.fatherPhone) s.parentPhone = it.fatherPhone;
    else if (it.motherPhone) s.parentPhone = it.motherPhone;
    updated++;
  }
  addAudit('Telefon Eşleştirme', `${updated} öğrencinin baba/anne/öğrenci cep telefonu güncellendi.`);
  saveState(true);
  closeModal('phoneImportModal');
  renderStudents();
  if (fbReady) {
    await syncFirestore('push', true);
    toast(`✅ ${updated} öğrencinin telefon bilgileri kaydedildi ve Firestore'a aktarıldı!`, 'success');
  } else {
    toast(`✅ ${updated} öğrencinin telefon bilgileri kaydedildi.`, 'success');
  }
}

async function applyPhotoMatches() {
  let count = 0;
  const entries = [];
  for (const item of photoMatchItems) {
    if (!item.studentId) continue;
    const s = state.students.find((x) => x.id === item.studentId);
    if (!s) continue;
    s.photo = item.dataUrl;
    entries.push({ no: s.no, dataUrl: item.dataUrl });
    count++;
  }
  addAudit('Toplu Fotoğraf', `${count} öğrencinin fotoğrafı eşleştirildi.`);
  try { localStorage.setItem(getStorageKey(activeSchoolId), JSON.stringify(state)); } catch {}
  closeModal('photoMatchModal');
  renderStudents();

  if (fbReady && entries.length) {
    toast(`${count} fotoğraf kaydedildi, Firestore'a aktarılıyor...`, 'info');
    try {
      const uploaded = await uploadStudentPhotosToFirestore(entries);
      toast(`✅ ${uploaded} fotoğraf gerçek zamanlı olarak Firestore'a aktarıldı!`, 'success');
    } catch (e) {
      toast('Fotoğraflar yerele kaydedildi ama Firestore hatası: ' + explainFirestoreError(e), 'error');
    }
  } else {
    toast(`${count} öğrencinin fotoğrafı kaydedildi.`, 'success');
  }
}

/* ==================== ŞUBE & SINIF YÖNETİMİ ==================== */
function renderClassesAdmin() {
  const tbody = document.getElementById('classesAdminTableBody');
  const badge = document.getElementById('classCountBadge');
  if (!tbody) return;
  const classes = [...new Set([...(state.classes || []), ...state.students.map((s) => s.className)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  state.classes = classes;
  if (badge) badge.textContent = `${classes.length} şube`;
  tbody.innerHTML = classes.length ? classes.map((cls) => {
    const cnt = state.students.filter((s) => s.className === cls).length;
    return `<tr>
      <td class="fw-700">${esc(cls)}</td>
      <td>${cnt} öğrenci</td>
      <td><button class="btn btn-sm btn-rose" data-rmcls="${esc(cls)}">Şubeyi Sil</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="3" class="empty-state">Henüz şube eklenmedi.</td></tr>';
  tbody.querySelectorAll('[data-rmcls]').forEach((btn) => {
    btn.addEventListener('click', () => removeClassItem(btn.dataset.rmcls));
  });
}

function addClassItem(e) {
  e.preventDefault();
  const inp = document.getElementById('newClassNameInput');
  const name = inp.value.trim().toUpperCase();
  if (!name) return;
  if (!Array.isArray(state.classes)) state.classes = [];
  if (state.classes.includes(name)) { toast('Bu şube zaten mevcut.', 'error'); return; }
  state.classes.push(name);
  inp.value = '';
  addAudit('Şube Ekle', name);
  saveState(true);
  renderClassesAdmin();
  renderStudents();
  toast(`${name} şubesi eklendi.`, 'success');
}

function removeClassItem(clsName) {
  const affected = state.students.filter((s) => s.className === clsName);
  const msg = affected.length
    ? `${clsName} şubesinde ${affected.length} öğrenci var. Şubeyi ve bu öğrencileri silmek istiyor musunuz?`
    : `${clsName} şubesini silmek istiyor musunuz?`;
  if (!confirm(msg)) return;
  state.classes = (state.classes || []).filter((c) => c !== clsName);
  if (affected.length) {
    const delIds = new Set(affected.map((s) => s.id));
    state.students = state.students.filter((s) => !delIds.has(s.id));
    state.records = state.records.filter((r) => !delIds.has(r.studentId));
  }
  if (classFilter === clsName) classFilter = 'ALL';
  addAudit('Şube Sil', `${clsName} (${affected.length} öğrenci etkilendi)`);
  saveState(true);
  renderClassesAdmin();
  renderStudents();
  renderHome();
  toast(`${clsName} şubesi silindi.`, 'success');
}

/* ==================== KULLANICI & ROL YÖNETİMİ ==================== */
const ROLE_LABELS = { admin: 'Yönetici (Admin)', manager: 'İdareci / Müdür Yrd.', teacher: 'Öğretmen' };

function renderUsersAdmin() {
  const tbody = document.getElementById('staffUsersTableBody');
  const badge = document.getElementById('userCountBadge');
  if (!tbody) return;
  const users = Array.isArray(state.users) ? state.users : [];
  if (badge) badge.textContent = `${users.length} kullanıcı`;
  tbody.innerHTML = users.length ? users.map((u) => `
    <tr>
      <td class="fw-700">${esc(u.name)}</td>
      <td>${esc(u.email)}</td>
      <td><span class="badge ${u.role === 'admin' ? 'badge-amber' : u.role === 'manager' ? 'badge-blue' : 'badge-emerald'}">${ROLE_LABELS[u.role] || u.role}</span></td>
      <td><span class="badge badge-emerald">${u.authSynced ? 'Firebase Auth' : 'Kayıtlı'}</span></td>
      <td><button class="btn btn-sm btn-outline" onclick="removeStaffUser('${u.id}')">Kaldır</button></td>
    </tr>
  `).join('') : '<tr><td colspan="5" class="empty-state">Henüz ek kullanıcı oluşturulmadı.</td></tr>';
}

async function createStaffUser(e) {
  e.preventDefault();
  const name = document.getElementById('newUsrName').value.trim();
  const role = document.getElementById('newUsrRole').value;
  const email = document.getElementById('newUsrEmail').value.trim().toLowerCase();
  const password = document.getElementById('newUsrPassword').value;

  let authSynced = false;
  if (fbReady && window.FIREBASE_CONFIG) {
    try {
      const secApp = firebase.apps.find((a) => a.name === 'adminCreator') ||
        firebase.initializeApp(window.FIREBASE_CONFIG, 'adminCreator');
      await secApp.auth().createUserWithEmailAndPassword(email, password);
      await secApp.auth().signOut();
      authSynced = true;
    } catch (err) {
      toast('Firebase Auth hesabı oluşturulamadı: ' + (err.message || err.code), 'error');
      return;
    }
  }

  if (!Array.isArray(state.users)) state.users = [];
  state.users.push({ id: uid('u'), name, email, role, schoolId: activeSchoolId, authSynced, createdAt: new Date().toISOString() });
  addAudit('Kullanıcı Oluştur', `${name} (${email} — ${ROLE_LABELS[role]})`);
  saveState(true);
  document.getElementById('newUsrName').value = '';
  document.getElementById('newUsrEmail').value = '';
  document.getElementById('newUsrPassword').value = '';
  renderUsersAdmin();
  toast(authSynced ? `${name} için Firebase Auth hesabı ve yetki oluşturuldu!` : `${name} yerel kullanıcı listesine eklendi.`, 'success');
}

function removeStaffUser(userId) {
  const u = (state.users || []).find((x) => x.id === userId);
  if (!u || !confirm(`${u.name} (${u.email}) kullanıcısını listeden kaldırmak istiyor musunuz?`)) return;
  state.users = state.users.filter((x) => x.id !== userId);
  addAudit('Kullanıcı Kaldır', `${u.name} (${u.email})`);
  saveState(true);
  renderUsersAdmin();
  toast('Kullanıcı listeden kaldırıldı.');
}

/* ==================== GİRİŞ / ÇOKLU OKUL / VELİ PORTALI ==================== */
function openAuthOverlay() {
  document.getElementById('authSchoolCode').value = activeSchoolId;
  document.getElementById('authErrorMsg').textContent = '';
  document.getElementById('authParentErrorMsg').textContent = '';
  document.getElementById('authOverlay').classList.add('open');
}

function setAuthTab(tab) {
  document.getElementById('authTabStaffBtn').classList.toggle('active', tab === 'staff');
  document.getElementById('authTabParentBtn').classList.toggle('active', tab === 'parent');
  document.getElementById('authStaffForm').style.display = tab === 'staff' ? 'block' : 'none';
  document.getElementById('authParentForm').style.display = tab === 'parent' ? 'block' : 'none';
}

function switchActiveSchool(newSchoolId) {
  activeSchoolId = sanitizeSchoolId(newSchoolId);
  localStorage.setItem(SCHOOL_ID_KEY, activeSchoolId);
  state = loadState(activeSchoolId);
  classFilter = 'ALL';
  renderHeader();
  renderHome();
  renderStudents();
  renderAdmin();
}

function switchSchoolFromConfig() {
  const code = document.getElementById('cfgSchoolId').value.trim();
  if (!code) { toast('Geçerli bir okul kodu girin.', 'error'); return; }
  switchActiveSchool(code);
  if (fbReady && fbUser) syncFirestore('pull', false);
  toast(`Aktif okul değiştirildi: ${activeSchoolId}`, 'success');
}

async function authStaffLogin() {
  const errEl = document.getElementById('authErrorMsg');
  const btn = document.getElementById('authStaffLoginBtn');
  errEl.textContent = '';
  const schoolCode = sanitizeSchoolId(document.getElementById('authSchoolCode').value);
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const pass = document.getElementById('authPassword').value;
  if (!email || !pass) { errEl.textContent = 'Lütfen e-posta ve şifre girin.'; return; }
  if (!fbReady) { errEl.textContent = 'Firebase SDK yüklenmedi. İnternet bağlantısını kontrol edin.'; return; }
  try {
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Giriş yapılıyor...'; }
    const cred = await fbAuth.signInWithEmailAndPassword(email, pass);
    fbUser = cred.user;
    parentViewOnly = false;
    switchActiveSchool(schoolCode);
    recordLoginInfo(email, cred.user && cred.user.uid);
    // Giriş ekranını HEMEN kapat — Firestore senkronizasyonu arkada bekletmeden çalışsın
    document.getElementById('authOverlay').classList.remove('open');
    document.getElementById('authPassword').value = '';
    updateSyncIndicators();
    renderHeader();
    renderHome();
    renderStudents();
    renderAdmin();
    toast(`Giriş başarılı! (${email})`, 'success');

    // Arka planda Firestore ile eşitle
    const pulled = await syncFirestore('pull', true);
    const matched = (state.users || []).find((u) => (u.email || '').toLowerCase() === email);
    if (matched) {
      state.config.teacherName = matched.name;
      state.config.teacherRole = ROLE_LABELS[matched.role] || matched.role;
      saveState(false);
      renderHeader();
    }
    await syncFirestore('push', true);
    if (pulled) toast(`Veriler Firestore'dan eşitlendi (${activeSchoolId}).`, 'success');
  } catch (e) {
    errEl.textContent = 'Giriş hatası: ' + explainFirestoreError(e);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔑 Giriş Yap'; }
  }
}

async function authCreateFirstAdmin() {
  const errEl = document.getElementById('authErrorMsg');
  const btn = document.getElementById('authCreateAdminBtn');
  errEl.textContent = '';
  const schoolCode = sanitizeSchoolId(document.getElementById('authSchoolCode').value);
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const pass = document.getElementById('authPassword').value;
  if (!email || pass.length < 6) { errEl.textContent = 'Geçerli e-posta ve en az 6 karakterli şifre girin.'; return; }
  if (!fbReady) { errEl.textContent = 'Firebase SDK yüklenmedi. İnternet bağlantısını kontrol edin.'; return; }
  try {
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Hesap oluşturuluyor...'; }
    const cred = await fbAuth.createUserWithEmailAndPassword(email, pass);
    fbUser = cred.user;
    parentViewOnly = false;
    switchActiveSchool(schoolCode);
    recordLoginInfo(email, cred.user && cred.user.uid);
    state.config.teacherName = email.split('@')[0];
    state.config.teacherRole = ROLE_LABELS.admin;
    saveState(false);
    // Giriş ekranını HEMEN kapat
    document.getElementById('authOverlay').classList.remove('open');
    document.getElementById('authPassword').value = '';
    updateSyncIndicators();
    renderHeader();
    renderHome();
    renderStudents();
    renderAdmin();
    toast('Yönetici hesabınız oluşturuldu!', 'success');
    await syncFirestore('push', false);
  } catch (e) {
    errEl.textContent = 'Hesap oluşturulamadı: ' + explainFirestoreError(e);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🆕 İlk Yönetici (Admin) Hesabımı Oluştur'; }
  }
}

async function authParentLogin() {
  const errEl = document.getElementById('authParentErrorMsg');
  errEl.textContent = '';
  const schoolCode = sanitizeSchoolId(document.getElementById('authSchoolCode').value);
  const pName = normalizeTr(document.getElementById('authParentName').value);
  const pPhone = normalizePhone(document.getElementById('authParentPhone').value);
  if (!pName || pPhone.length < 10) {
    errEl.textContent = 'Lütfen veli adı soyadı ve 10 haneli telefon numarasını girin.';
    return;
  }

  switchActiveSchool(schoolCode);
  if (fbReady) {
    try {
      const snap = await getSchoolDocRef(schoolCode).get();
      if (snap.exists) {
        const d = snap.data();
        if (Array.isArray(d.students)) state.students = d.students;
        if (Array.isArray(d.records)) state.records = d.records;
      }
    } catch {
      // Firestore rule giriş gerektiriyorsa yerel veriye düş
    }
  }

  const matched = state.students.find((s) =>
    normalizeTr(s.parentName) === pName && normalizePhone(s.parentPhone) === pPhone
  );
  if (!matched) {
    errEl.textContent = 'Bu okul kodunda isim ve telefon numarasıyla eşleşen öğrenci bulunamadı.';
    return;
  }
  parentViewOnly = true;
  document.getElementById('authOverlay').classList.remove('open');
  openStudentProfile(matched.id, true);
  toast(`Hoş geldiniz! ${matched.firstName} ${matched.lastName} profili açıldı.`, 'success');
}

function enterLocalDemoMode() {
  parentViewOnly = false;
  const schoolCode = sanitizeSchoolId(document.getElementById('authSchoolCode').value);
  switchActiveSchool(schoolCode);
  document.getElementById('authOverlay').classList.remove('open');
  toast(`Yerel mod aktif (${activeSchoolId}).`, 'info');
}

document.addEventListener('DOMContentLoaded', () => {
  initFirebase();
  renderHeader();
  renderHome();
  renderStudents();
  setupDropzone();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
