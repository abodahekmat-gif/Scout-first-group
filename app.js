const SUPABASE_URL = "https://yxazbcunrokpuenxiata.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_oJN4Wup3MEZeHcN2-XkSiQ_DO1f4fTb";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const UNITS = ["الكل", "أشبال", "فتيان", "متقدم", "جوالة", "زهرات", "مرشدات", "دليلات", "قياديين"];
const REMOVED_STORAGE_KEY = "scout_removed_members_archive_v1";

let allApps = [], allMusic = [], allMembers = [], allRemovedMembers = [], allAttendance = [], allActivities = [], allNews = [];
let selectedUnit = "الكل";

const today = new Date().toISOString().split("T")[0];
document.getElementById("finDate").value = today;
document.getElementById("attDate").value = today;
document.getElementById("actDate").value = today;

// تفريغ حقول الدخول دائماً
const emailInput = document.getElementById("adminEmail");
const passInput = document.getElementById("adminPass");
if (emailInput) emailInput.value = "";
if (passInput) passInput.value = "";

// بديل نظيف لـ onerror بالصور بدون كود inline
document.querySelectorAll("img").forEach(img => {
  img.addEventListener("error", () => {
    img.style.display = "none";
    if (img.parentElement && img.parentElement.classList.contains("hero-emblem")) {
      img.parentElement.innerHTML = "<b>ف1</b>";
    } else if (img.parentElement && img.parentElement.classList.contains("logo-box")) {
      img.parentElement.textContent = "ف1";
    }
  });
});

document.querySelectorAll("[data-action]").forEach(el => {
  el.addEventListener("click", () => {
    const act = el.dataset.action;
    if (act === "about") scrollToAbout();
    else showSection(act);
  });
});

function showSection(name) {
  ["home", "apply", "music", "admin"].forEach(sec => {
    document.getElementById("sec-" + sec).classList.toggle("hidden", name !== sec);
    const navBtn = document.getElementById("nav-" + sec);
    if (navBtn) navBtn.classList.toggle("active", name === sec);
  });
  if (name === "home") loadNews();
  if (name === "admin") checkSession();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function scrollToAbout() {
  showSection("home");
  setTimeout(() => {
    document.getElementById("about-section")?.scrollIntoView({ behavior: "smooth" });
  }, 60);
}

function openNewsModal(index) {
  const n = allNews[index];
  if (!n) return;
  const img = document.getElementById("modalImg");
  if (n.image_url) { img.src = n.image_url; img.style.display = "block"; img.classList.remove("hidden"); }
  else { img.classList.add("hidden"); }
  document.getElementById("modalTitle").textContent = n.title || "إعلان";
  document.getElementById("modalBody").textContent = n.body || "";
  document.getElementById("modalDate").textContent = (n.created_at || "").split("T")[0];
  document.getElementById("newsModal").classList.add("open");
}

function closeNewsModal() {
  document.getElementById("newsModal").classList.remove("open");
}

document.getElementById("newsModal").addEventListener("click", (e) => {
  if (e.target.id === "newsModal") closeNewsModal();
});
document.getElementById("closeModalBtn").addEventListener("click", closeNewsModal);

async function loadNews() {
  const box = document.getElementById("newsList");
  const { data, error } = await sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(9);
  allNews = data || [];
  if (error || !allNews.length) {
    box.innerHTML = `<div class="news-item"><div class="news-body"><span class="news-tag">الفوج الأول</span><h4>أهلاً بكم في بوابة الفوج الأول</h4><p>لا توجد أخبار منشورة حالياً. يمكنك تقديم طلب انتساب أو الانضمام للفرقة الموسيقية من الأعلى.</p></div></div>`;
    renderNewsAdmin();
    return;
  }
  box.innerHTML = allNews.map((n, i) => `
    <div class="news-item" data-news-index="${i}">
      ${n.image_url ? `<img class="news-img" src="${n.image_url}" alt="${escapeHtml(n.title || 'خبر')}" />` : ""}
      <div class="news-body">
        <div class="news-meta">
          <span class="news-tag">الفوج الأول</span>
          <small class="muted">${(n.created_at || "").split("T")[0]}</small>
        </div>
        <h4>${escapeHtml(n.title || "إعلان")}</h4>
        <p>${escapeHtml(n.body || "")}</p>
        <span class="news-read">اقرأ التفاصيل ←</span>
      </div>
    </div>
  `).join("");
  box.querySelectorAll("[data-news-index]").forEach(el => {
    el.addEventListener("click", () => openNewsModal(Number(el.dataset.newsIndex)));
  });
  renderNewsAdmin();
}

function renderNewsAdmin() {
  const tbody = document.getElementById("newsAdminTable");
  if (!tbody) return;
  if (!allNews.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="center-empty">لا توجد أخبار منشورة</td></tr>`;
    return;
  }
  tbody.innerHTML = allNews.map(n => `
    <tr>
      <td><b>${escapeHtml(n.title || "-")}</b></td>
      <td>${n.image_url ? `<a href="${escapeHtml(n.image_url)}" target="_blank" rel="noopener">عرض الصورة</a>` : "بدون صورة"}</td>
      <td>${(n.created_at || "").split("T")[0]}</td>
      <td><button class="btn-danger btn-xs" data-del-news="${n.id}">حذف</button></td>
    </tr>
  `).join("");
  tbody.querySelectorAll("[data-del-news]").forEach(btn => {
    btn.addEventListener("click", () => deleteNews(btn.dataset.delNews));
  });
}

async function deleteNews(id) { await sb.from("announcements").delete().eq("id", id); loadNews(); }

document.getElementById("applyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    full_name: fd.get("full_name"), birth_date: fd.get("birth_date") || null,
    phone: fd.get("phone"), guardian_phone: fd.get("guardian_phone") || null,
    unit: fd.get("unit"), prev_scout: fd.get("prev_scout") === "true",
    health_notes: fd.get("health_notes") || null, status: "pending"
  };
  const { error } = await sb.from("applications").insert(payload);
  const msg = document.getElementById("applyMsg");
  msg.style.color = error ? "#8b1e24" : "#16422d";
  msg.textContent = error ? "صار خطأ: " + error.message : "تم إرسال طلب انتسابك بنجاح إلى فرقة (" + payload.unit + ").";
  if (!error) e.target.reset();
});

document.getElementById("musicForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    full_name: fd.get("full_name"), phone: fd.get("phone"), unit: fd.get("unit"),
    instrument: fd.get("instrument").trim(), experience: fd.get("experience"),
    notes: fd.get("notes") || null, status: "pending"
  };
  const { error } = await sb.from("music_applications").insert(payload);
  const msg = document.getElementById("musicMsg");
  msg.style.color = error ? "#8b1e24" : "#16422d";
  msg.textContent = error ? "صار خطأ: " + error.message : "تم تسجيل طلبك في الفرقة الموسيقية بنجاح.";
  if (!error) e.target.reset();
});

document.getElementById("loginBtn").addEventListener("click", loginAdmin);
document.getElementById("logoutBtn").addEventListener("click", logoutAdmin);
document.getElementById("personSearch").addEventListener("input", renderPersonProfile);
document.getElementById("attUnit").addEventListener("change", () => { renderAttendanceForm(); renderAttendanceHistory(); });
document.getElementById("attDate").addEventListener("change", renderAttendanceHistory);
document.getElementById("saveAttBtn").addEventListener("click", saveAttendance);

async function loginAdmin() {
  const { error } = await sb.auth.signInWithPassword({
    email: document.getElementById("adminEmail").value.trim(),
    password: document.getElementById("adminPass").value
  });
  const msg = document.getElementById("loginMsg");
  if (error) { msg.style.color = "#8b1e24"; msg.textContent = "فشل الدخول: " + error.message; }
  else {
    msg.textContent = "";
    if (emailInput) emailInput.value = "";
    if (passInput) passInput.value = "";
    checkSession();
  }
}

async function logoutAdmin() {
  await sb.auth.signOut();
  if (emailInput) emailInput.value = "";
  if (passInput) passInput.value = "";
  checkSession();
}

async function checkSession() {
  const { data: { session } } = await sb.auth.getSession();
  const loggedIn = !!session;
  document.getElementById("loginBox").classList.toggle("hidden", loggedIn);
  document.getElementById("dashboardBox").classList.toggle("hidden", !loggedIn);
  if (loggedIn) loadDashboard();
}

function renderFilters() {
  const bar = document.getElementById("unitFilters");
  bar.innerHTML = UNITS.map(u => {
    const count = u === "الكل" ? allApps.length : allApps.filter(a => a.unit === u).length;
    return `<button class="btn-filter ${selectedUnit === u ? "active" : ""}" data-unit="${u}">${u} (${count})</button>`;
  }).join("");
  bar.querySelectorAll("[data-unit]").forEach(btn => {
    btn.addEventListener("click", () => { selectedUnit = btn.dataset.unit; renderFilters(); renderApps(); });
  });
}

function renderApps() {
  const filtered = selectedUnit === "الكل" ? allApps : allApps.filter(a => a.unit === selectedUnit);
  const tbody = document.getElementById("appsTable");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="center-empty">لا توجد طلبات في فرقة ${selectedUnit}</td></tr>`;
    return;
  }
  const statusLabel = { pending: "قيد المراجعة", approved: "مقبول", rejected: "مرفوض" };
  tbody.innerHTML = filtered.map(a => {
    const actions = a.status === "pending"
      ? `<button class="btn-green btn-sm" data-app="${a.id}" data-st="approved">قبول</button>
         <button class="btn-danger btn-sm" data-app="${a.id}" data-st="rejected">رفض</button>`
      : `<button class="btn-filter" data-app="${a.id}" data-st="pending">إعادة للمراجعة</button>`;
    return `<tr><td>${escapeHtml(a.full_name)}</td><td><span class="badge badge-purple">${escapeHtml(a.unit)}</span></td><td>${escapeHtml(a.phone)}</td>
            <td><span class="badge badge-${a.status}">${statusLabel[a.status] || a.status}</span></td><td>${actions}</td></tr>`;
  }).join("");
  tbody.querySelectorAll("[data-app]").forEach(btn => {
    btn.addEventListener("click", () => decideApp(btn.dataset.app, btn.dataset.st));
  });
}

function renderMusic() {
  const tbody = document.getElementById("musicTable");
  if (!allMusic.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="center-empty">لا توجد طلبات موسيقى بعد</td></tr>`;
    return;
  }
  const statusLabel = { pending: "قيد المراجعة", approved: "مقبول", rejected: "رفوض" };
  tbody.innerHTML = allMusic.map(m => {
    const actions = m.status === "pending"
      ? `<button class="btn-green btn-sm" data-music="${m.id}" data-st="approved">قبول</button>
         <button class="btn-danger btn-sm" data-music="${m.id}" data-st="rejected">رفض</button>`
      : `<button class="btn-filter" data-music="${m.id}" data-st="pending">إعادة للمراجعة</button>`;
    return `<tr><td>${escapeHtml(m.full_name)}</td><td><span class="badge badge-purple">${escapeHtml(m.unit)}</span></td><td>${escapeHtml(m.instrument)}</td>
            <td>${escapeHtml(m.phone)}</td><td><span class="badge badge-${m.status}">${statusLabel[m.status] || m.status}</span></td><td>${actions}</td></tr>`;
  }).join("");
  tbody.querySelectorAll("[data-music]").forEach(btn => {
    btn.addEventListener("click", () => decideMusic(btn.dataset.music, btn.dataset.st));
  });
}

function renderMembers() {
  const tbody = document.getElementById("membersTable");
  if (!tbody) return;
  if (!allMembers.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="center-empty">لا يوجد أعضاء في الفوج حالياً</td></tr>`;
    return;
  }
  tbody.innerHTML = allMembers.map(m => `
    <tr>
      <td><b>${escapeHtml(m.full_name || "-")}</b></td>
      <td><span class="badge badge-purple">${escapeHtml(m.unit || "-")}</span></td>
      <td>${escapeHtml(m.phone || "-")}</td>
      <td>${escapeHtml(m.birth_date || "-")}</td>
      <td><button class="btn-danger btn-xs" data-remove-member="${m.id}">إزالة من الفوج</button></td>
    </tr>
  `).join("");
  tbody.querySelectorAll("[data-remove-member]").forEach(btn => {
    btn.addEventListener("click", () => removeMemberFromGroup(btn.dataset.removeMember));
  });
}

function getLocalRemovedMembers() {
  try {
    const raw = localStorage.getItem(REMOVED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalRemovedMembers(list) {
  try {
    localStorage.setItem(REMOVED_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

async function loadRemovedMembers() {
  const localList = getLocalRemovedMembers();
  try {
    const { data, error } = await sb
      .from("removed_members")
      .select("*")
      .order("removed_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      const merged = [...data];
      localList.forEach(item => {
        if (!merged.some(d => String(d.member_id || d.id) === String(item.member_id || item.id) && d.removed_at === item.removed_at)) {
          merged.push(item);
        }
      });
      allRemovedMembers = merged;
      return;
    }
  } catch {}
  allRemovedMembers = localList;
}

function renderRemovedMembers() {
  const tbody = document.getElementById("removedMembersTable");
  if (!tbody) return;
  if (!allRemovedMembers.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="center-empty">لا يوجد أعضاء مُزالون في الأرشيف</td></tr>`;
    return;
  }
  tbody.innerHTML = allRemovedMembers.map(r => `
    <tr>
      <td><b>${escapeHtml(r.full_name || "-")}</b></td>
      <td><span class="badge badge-purple">${escapeHtml(r.unit || "-")}</span></td>
      <td>${escapeHtml(r.phone || "-")}</td>
      <td>${escapeHtml(r.birth_date || "-")}</td>
      <td>${escapeHtml((r.removed_at || "").split("T")[0] || "-")}</td>
      <td>${escapeHtml(r.reason || "-")}</td>
    </tr>
  `).join("");
}

async function removeMemberFromGroup(memberId) {
  const member = allMembers.find(m => String(m.id) === String(memberId));
  if (!member) return;

  const confirmed = confirm(`هل أنت متأكد من إزالة (${member.full_name}) من الفوج مع حفظ بياناته في الأرشيف؟`);
  if (!confirmed) return;

  const reason = (prompt("سبب الإزالة (اختياري):", "") || "").trim() || "إزالة من الفوج";
  const removedRecord = {
    member_id: member.id,
    full_name: member.full_name || "",
    unit: member.unit || "",
    phone: member.phone || "",
    birth_date: member.birth_date || null,
    reason,
    removed_at: new Date().toISOString()
  };

  // حفظ البيانات في أرشيف Supabase إن وجد الجدول، وإلا حفظ محلياً كنسخة احتياطية
  try {
    await sb.from("removed_members").insert(removedRecord);
  } catch {}
  const localList = getLocalRemovedMembers();
  localList.unshift(removedRecord);
  saveLocalRemovedMembers(localList);

  const { error } = await sb.from("members").delete().eq("id", member.id);
  if (error) {
    alert("تم حفظ البيانات في الأرشيف لكن فشل حذف العضو من جدول الفوج: " + error.message);
    return;
  }

  alert("تمت إزالة العضو وحفظ بياناته في قائمة المنشالين.");
  loadDashboard();
}

function renderAttendanceForm() {
  const unit = document.getElementById("attUnit").value;
  const members = allMembers.filter(m => m.unit === unit);
  const box = document.getElementById("attMembersList");
  if (!members.length) {
    box.innerHTML = `<p class="muted">لا يوجد أعضاء مقبولون في فرقة ${unit} بعد.</p>`;
    return;
  }
  box.innerHTML = members.map(m => `
    <div class="att-row">
      <b>${escapeHtml(m.full_name)}</b>
      <select class="att-status att-select" data-id="${m.id}" data-name="${escapeHtml(m.full_name)}">
        <option value="present">حاضر</option>
        <option value="late">متأخر</option>
        <option value="absent">غائب</option>
      </select>
    </div>
  `).join("");
}

async function saveAttendance() {
  const unit = document.getElementById("attUnit").value;
  const session_date = document.getElementById("attDate").value;
  const notes = document.getElementById("attNotes").value || null;
  const rows = Array.from(document.querySelectorAll(".att-status")).map(el => ({
    member_id: el.dataset.id, member_name: el.dataset.name,
    unit, session_date, status: el.value, notes
  }));
  if (!rows.length) return;
  const { error } = await sb.from("attendance").insert(rows);
  if (error) alert("خطأ بحفظ الحضور: " + error.message);
  else { document.getElementById("attNotes").value = ""; loadDashboard(); }
}

function renderAttendanceHistory() {
  const unit = document.getElementById("attUnit").value;
  const list = allAttendance.filter(a => a.unit === unit).slice(0, 30);
  const map = { present: "حاضر", absent: "غائب", late: "متأخر" };
  const tbody = document.getElementById("attHistoryTable");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="center-empty">لا يوجد سجل حضور لفرقة ${unit}</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(a => `
    <tr><td>${escapeHtml(a.member_name)}</td><td>${escapeHtml(a.unit)}</td><td>${a.session_date}</td>
    <td><span class="badge badge-${a.status}">${map[a.status] || a.status}</span></td><td>${escapeHtml(a.notes || "-")}</td></tr>
  `).join("");
}

function renderActivities() {
  const tbody = document.getElementById("activitiesTable");
  if (!allActivities.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="center-empty">لا توجد أنشطة مسجلة</td></tr>`;
    return;
  }
  tbody.innerHTML = allActivities.map(act => `
    <tr><td><b>${escapeHtml(act.title)}</b></td><td><span class="badge badge-purple">${escapeHtml(act.unit)}</span></td>
    <td>${act.activity_date}</td><td>${escapeHtml(act.description || "-")}</td>
    <td><button class="btn-danger btn-xs" data-del-act="${act.id}">حذف</button></td></tr>
  `).join("");
  tbody.querySelectorAll("[data-del-act]").forEach(btn => {
    btn.addEventListener("click", () => deleteActivity(btn.dataset.delAct));
  });
}

function renderPersonProfile() {
  const q = document.getElementById("personSearch").value.trim().toLowerCase();
  const box = document.getElementById("personProfile");
  if (!q) { box.innerHTML = "اكتب اسماً للبحث وعرض كافة بياناته، فرقته، الموسيقى، وسجل حضوره."; return; }
  const app = allApps.find(a => (a.full_name || "").toLowerCase().includes(q) || (a.phone || "").includes(q));
  const music = allMusic.filter(m => (m.full_name || "").toLowerCase().includes(q) || (m.phone || "").includes(q));
  const att = allAttendance.filter(x => (x.member_name || "").toLowerCase().includes(q));
  if (!app && !music.length && !att.length) { box.innerHTML = "لم يتم العثور على نتائج مطابقة."; return; }
  const presentCount = att.filter(x => x.status === "present").length;
  const absentCount = att.filter(x => x.status === "absent").length;
  box.innerHTML = `
    <div><b>الاسم:</b> ${escapeHtml(app ? app.full_name : att[0]?.member_name || music[0]?.full_name)}</div>
    <div><b>الفرقة:</b> ${escapeHtml(app?.unit || music[0]?.unit || att[0]?.unit || "-")} | <b>الهاتف:</b> ${escapeHtml(app?.phone || music[0]?.phone || "-")}</div>
    <div><b>حالة الانتساب:</b> ${escapeHtml(app?.status || "غير مسجل")} | <b>ملاحظات صحية:</b> ${escapeHtml(app?.health_notes || "لا يوجد")}</div>
    <div><b>الموسيقى:</b> ${music.length ? music.map(m => `${escapeHtml(m.instrument)} (${escapeHtml(m.status)})`).join("، ") : "لا يوجد"}</div>
    <div class="actions-sm"><b>سجل الحضور:</b> حاضر (${presentCount}) — غائب (${absentCount}) — إجمالي (${att.length})</div>
  `;
}

async function loadDashboard() {
  const [{ data: apps }, { data: members }, { data: finances }, { data: music }, { data: att }, { data: acts }] = await Promise.all([
    sb.from("applications").select("*").order("created_at", { ascending: false }),
    sb.from("members").select("*").order("full_name", { ascending: true }),
    sb.from("finances").select("*").order("created_at", { ascending: false }),
    sb.from("music_applications").select("*").order("created_at", { ascending: false }),
    sb.from("attendance").select("*").order("session_date", { ascending: false }),
    sb.from("activities").select("*").order("activity_date", { ascending: false })
  ]);
  allApps = apps || []; allMembers = members || []; allMusic = music || [];
  allAttendance = att || []; allActivities = acts || [];
  await loadRemovedMembers();

  document.getElementById("statMembers").textContent = allMembers.length;
  document.getElementById("statPending").textContent = allApps.filter(a => a.status === "pending").length;
  document.getElementById("statMusic").textContent = allMusic.filter(m => m.status === "pending").length;
  renderFilters(); renderApps(); renderMusic(); renderMembers(); renderRemovedMembers();
  renderAttendanceForm(); renderAttendanceHistory(); renderActivities(); renderPersonProfile(); renderNewsAdmin();

  const finList = finances || [];
  let totalIn = 0, totalOut = 0;
  finList.forEach(f => f.entry_type === "income" ? totalIn += Number(f.amount) : totalOut += Number(f.amount));
  document.getElementById("statIncome").textContent = totalIn.toFixed(2);
  document.getElementById("statExpense").textContent = totalOut.toFixed(2);
  document.getElementById("statBalance").textContent = (totalIn - totalOut).toFixed(2);

  const finBody = document.getElementById("financesTable");
  finBody.innerHTML = finList.length ? finList.map(f => {
    const isIn = f.entry_type === "income";
    const dateTxt = f.entry_date || (f.created_at ? f.created_at.split("T")[0] : "-");
    return `<tr><td><span class="badge ${isIn ? "badge-in" : "badge-out"}">${isIn ? "مدخول" : "مصروف"}</span></td>
            <td class="bold-num">${Number(f.amount).toFixed(2)}</td><td>${dateTxt}</td><td>${escapeHtml(f.category || "-")}</td>
            <td><button class="btn-danger btn-xs" data-del-fin="${f.id}">حذف</button></td></tr>`;
  }).join("") : `<tr><td colspan="5" class="center-empty">لا توجد حركات مالية بعد</td></tr>`;
  finBody.querySelectorAll("[data-del-fin]").forEach(btn => {
    btn.addEventListener("click", () => deleteFinance(btn.dataset.delFin));
  });
}

async function decideApp(id, status) {
  const app = allApps.find(a => a.id === id);
  if (!app) return;
  const wasApproved = app.status === "approved";
  await sb.from("applications").update({ status }).eq("id", id);
  if (status === "approved" && !wasApproved) {
    const { data: existing } = await sb.from("members").select("id").eq("full_name", app.full_name).eq("phone", app.phone).limit(1);
    if (!existing || !existing.length) {
      await sb.from("members").insert({ full_name: app.full_name, birth_date: app.birth_date, phone: app.phone, unit: app.unit });
    }
  }
  loadDashboard();
}

async function decideMusic(id, status) { await sb.from("music_applications").update({ status }).eq("id", id); loadDashboard(); }

document.getElementById("activityForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { error } = await sb.from("activities").insert({
    title: document.getElementById("actTitle").value, unit: document.getElementById("actUnit").value,
    activity_date: document.getElementById("actDate").value, description: document.getElementById("actDesc").value || null
  });
  if (error) alert("خطأ: " + error.message);
  else { e.target.reset(); document.getElementById("actDate").value = today; loadDashboard(); }
});

async function deleteActivity(id) { await sb.from("activities").delete().eq("id", id); loadDashboard(); }

document.getElementById("newsForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("newsTitle").value;
  const body = document.getElementById("newsBody").value;
  const fileInput = document.getElementById("newsImage");
  let image_url = null;
  if (fileInput.files && fileInput.files[0]) {
    const file = fileInput.files[0];
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error: upErr } = await sb.storage.from("news-images").upload(path, file);
    if (upErr) { alert("خطأ برفع الصورة: " + upErr.message); return; }
    const { data: pub } = sb.storage.from("news-images").getPublicUrl(path);
    image_url = pub.publicUrl;
  }
  const { error } = await sb.from("announcements").insert({ title, body, image_url });
  if (error) alert("خطأ بنشر الخبر: " + error.message);
  else { e.target.reset(); loadNews(); loadDashboard(); }
});

document.getElementById("financeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { error } = await sb.from("finances").insert({
    entry_type: document.getElementById("finType").value, amount: Number(document.getElementById("finAmount").value),
    category: document.getElementById("finCategory").value, entry_date: document.getElementById("finDate").value
  });
  if (error) alert("خطأ: " + error.message);
  else { e.target.reset(); document.getElementById("finDate").value = today; loadDashboard(); }
});

async function deleteFinance(id) { await sb.from("finances").delete().eq("id", id); loadDashboard(); }

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

loadNews();
