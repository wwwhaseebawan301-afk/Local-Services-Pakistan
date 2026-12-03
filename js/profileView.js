import { registerUser, loginUser, logoutUser, deleteMyAccount } from "./authService.js";

const ROLE_LABELS = {
  customer: "عام صارف (Customer)",
  business: "دکاندار / کاروباری شخص (Business Owner)",
  provider: "کاریگر / سروس فراہم کرنے والا (Service Provider)"
};

export function renderProfileSection(container, authState) {
  if (!container) return;
  container.innerHTML = "";

  if (authState && authState.user) {
    const profile = authState.profile || {};
    const roleText = ROLE_LABELS[profile.role] || ROLE_LABELS.customer;

    const card = document.createElement("section");
    card.className = "card";
    card.innerHTML = `
      <h2>میری پروفائل</h2>
      <p style="margin-bottom: 6px;"><strong>نام:</strong> ${profile.fullName || "صارف"}</p>
      <p style="margin-bottom: 6px;"><strong>ای میل:</strong> ${authState.user.email}</p>
      <p style="margin-bottom: 14px;"><strong>اکاؤنٹ کی قسم:</strong> ${roleText}</p>
      <button id="logout-btn" type="button" style="width: 100%; padding: 10px; background: #dc2626; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">
        لاگ آؤٹ کریں (Logout)
      </button>
    `;
    container.appendChild(card);

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await logoutUser();
      });
    }
    return;
  }

  const authCard = document.createElement("section");
  authCard.className = "card";
  authCard.innerHTML = `
    <h2>لاگ ان یا نیا اکاؤنٹ</h2>
    <p id="auth-message" style="margin-bottom: 10px; color: #0f766e;"></p>

    <div style="display: flex; gap: 8px; margin-bottom: 14px;">
      <button id="show-login-tab" type="button" style="flex: 1; padding: 8px; background: #0f766e; color: #fff; border: none; border-radius: 8px; cursor: pointer;">لاگ ان</button>
      <button id="show-register-tab" type="button" style="flex: 1; padding: 8px; background: #e5e7eb; color: #1f2937; border: none; border-radius: 8px; cursor: pointer;">نیا اکاؤنٹ</button>
    </div>

    <form id="login-form">
      <input id="login-email" type="email" placeholder="ای میل درج کریں" required style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />
      <input id="login-password" type="password" placeholder="پاس ورڈ درج کریں" required style="width: 100%; padding: 10px; margin-bottom: 12px; border: 1px solid #d1d5db; border-radius: 8px;" />
      <button type="submit" style="width: 100%; padding: 10px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">لاگ ان کریں</button>
    </form>

    <form id="register-form" style="display: none;">
      <input id="reg-name" type="text" placeholder="مکمل نام لکھیں" required style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />
      <select id="reg-role" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff;">
        <option value="customer">عام صارف (Customer)</option>
        <option value="business">دکاندار / کاروباری شخص (Business Owner)</option>
        <option value="provider">کاریگر / سروس فراہم کرنے والا (Service Provider)</option>
      </select>
      <input id="reg-email" type="email" placeholder="ای میل درج کریں" required style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />
      <input id="reg-password" type="password" placeholder="پاس ورڈ (کم از کم 6 حروف)" minlength="6" required style="width: 100%; padding: 10px; margin-bottom: 12px; border: 1px solid #d1d5db; border-radius: 8px;" />
      <button type="submit" style="width: 100%; padding: 10px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">اکاؤنٹ بنائیں</button>
    </form>
  `;

  container.appendChild(authCard);

  const msgEl = document.getElementById("auth-message");
  const loginTab = document.getElementById("show-login-tab");
  const regTab = document.getElementById("show-register-tab");
  const loginForm = document.getElementById("login-form");
  const regForm = document.getElementById("register-form");

  loginTab.addEventListener("click", () => {
    loginForm.style.display = "block";
    regForm.style.display = "none";
    loginTab.style.background = "#0f766e";
    loginTab.style.color = "#fff";
    regTab.style.background = "#e5e7eb";
    regTab.style.color = "#1f2937";
    msgEl.textContent = "";
  });

  regTab.addEventListener("click", () => {
    loginForm.style.display = "none";
    regForm.style.display = "block";
    regTab.style.background = "#0f766e";
    regTab.style.color = "#fff";
    loginTab.style.background = "#e5e7eb";
    loginTab.style.color = "#1f2937";
    msgEl.textContent = "";
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "لاگ ان ہو رہا ہے...";
    try {
      const email = document.getElementById("login-email").value;
      const password = document.getElementById("login-password").value;
      await loginUser(email, password);
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "لاگ ان ناکام: " + err.message;
    }
  });

  regForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "اکاؤنٹ بن رہا ہے...";
    try {
      const fullName = document.getElementById("reg-name").value;
      const role = document.getElementById("reg-role").value;
      const email = document.getElementById("reg-email").value;
      const password = document.getElementById("reg-password").value;
      await registerUser({ fullName, email, password, role });
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "رجسٹریشن ناکام: " + err.message;
    }
  });
}
