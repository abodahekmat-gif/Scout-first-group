const SUPABASE_URL = "https://yxazbcunrokpuenxiata.supabase.co";
const SUPABASE_ANON_KEY = "PUT_YOUR_SUPABASE_ANON_KEY_HERE";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// إخفاء أي صور مكسورة تلقائياً
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.style.display = "none";
    });
  });

  // تفريغ حقل الإيميل وكلمة المرور دائماً عند فتح الصفحة
  const emailInput = document.getElementById("adminEmail");
  const passInput = document.getElementById("adminPassword");
  if (emailInput) emailInput.value = "";
  if (passInput) passInput.value = "";

  checkSession();
  loadNews();
});

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

// ---------- الأخبار ----------
async function loadNews() {
  const newsList = document.getElementById("newsList");
  if (!newsList) return;

  const { data, error } = await sb
    .from("news")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    newsList.innerHTML = "<p>لا توجد أخبار منشورة حالياً.</p>";
    return;
  }

  newsList.innerHTML = data
    .map(
      (item) => `
      <div class="news-card">
        <h3>${escapeHtml(item.title || "")}</h3>
        <p>${escapeHtml(item.content || "")}</p>
      </div>
    `
    )
    .join("");
}

// ---------- تقديم طلب انتساب ----------
const joinForm = document.getElementById("joinForm");
if (joinForm) {
  joinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("joinStatus");
    const full_name = document.getElementById("joinName").value.trim();
    const phone = document.getElementById("joinPhone").value.trim();
    const unit = document.getElementById("joinUnit").value;

    const { error } = await sb.from("members").insert([
      { full_name, phone, unit }
    ]);

    if (error) {
      status.textContent = "حدث خطأ أثناء إرسال الطلب: " + error.message;
      return;
    }

    status.textContent = "تم إرسال طلب الانتساب بنجاح!";
    joinForm.reset();
  });
}

// ---------- تسجيل دخول القائد ----------
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("loginStatus");
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    status.textContent = "جاري تسجيل الدخول...";

    const { data, error } = await sb.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      status.textContent = "فشل الدخول: " + error.message;
      return;
    }

    status.textContent = "";
    loginForm.reset();
    showDashboard(true);
    loadMembers();
  });
}

// ---------- التحقق من الجلسة ----------
async function checkSession() {
  const { data } = await sb.auth.getSession();
  if (data && data.session) {
    showDashboard(true);
    loadMembers();
  } else {
    showDashboard(false);
  }
}

function showDashboard(isLoggedIn) {
  const loginSection = document.getElementById("loginSection");
  const dashboardSection = document.getElementById("dashboardSection");
  if (loginSection) loginSection.style.display = isLoggedIn ? "none" : "block";
  if (dashboardSection) dashboardSection.style.display = isLoggedIn ? "block" : "none";
}

// ---------- تسجيل الخروج ----------
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await sb.auth.signOut();
    showDashboard(false);
    const emailInput = document.getElementById("adminEmail");
    const passInput = document.getElementById("adminPassword");
    if (emailInput) emailInput.value = "";
    if (passInput) passInput.value = "";
  });
}

// ---------- عرض أعضاء الفوج ----------
async function loadMembers() {
  const tbody = document.getElementById("membersTableBody");
  if (!tbody) return;

  const { data, error } = await sb
    .from("members")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    tbody.innerHTML = `<tr><td colspan="4">تعذر تحميل الأعضاء: ${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  if (!data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4">لا يوجد أعضاء مسجلون حالياً.</td></tr>`;
    return;
  }

  tbody.innerHTML = data
    .map(
      (member) => `
      <tr>
        <td>${escapeHtml(member.full_name || member.name || "")}</td>
        <td>${escapeHtml(member.unit || "")}</td>
        <td>${escapeHtml(member.phone || "-")}</td>
        <td>
          <button
            type="button"
            class="btn-danger"
            onclick="deleteMember('${member.id}')"
          >
            إزالة من الفوج
          </button>
        </td>
      </tr>
    `
    )
    .join("");
}

// ---------- إضافة عضو جديد ----------
const addMemberForm = document.getElementById("addMemberForm");
if (addMemberForm) {
  addMemberForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const full_name = document.getElementById("memberName").value.trim();
    const phone = document.getElementById("memberPhone").value.trim();
    const unit = document.getElementById("memberUnit").value;

    const { error } = await sb.from("members").insert([
      { full_name, phone, unit }
    ]);

    if (error) {
      alert("فشل إضافة العضو: " + error.message);
      return;
    }

    addMemberForm.reset();
    loadMembers();
  });
}

// ---------- إزالة / حذف عضو من الفوج ----------
async function deleteMember(memberId) {
  const confirmed = confirm("هل أنت متأكد من إزالة هذا العضو من الفوج؟");
  if (!confirmed) return;

  const { error } = await sb
    .from("members")
    .delete()
    .eq("id", memberId);

  if (error) {
    alert("فشل إزالة العضو: " + error.message);
    return;
  }

  alert("تمت إزالة العضو من الفوج بنجاح.");
  loadMembers();
}

// حماية بسيطة ضد إدخال نصوص HTML ضارة
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
