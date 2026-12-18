export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderStatusBadge(status) {
  return {
    available: "متوفر",
    low: "كمية محدودة",
    near_expiry: "قريب الانتهاء",
    expired: "منتهي",
  }[status] ?? status;
}

function roleLinks(role) {
  const links = [];
  if (role === "sales") {
    links.push(['href="/sales"', "المبيعات"], ['href="/sales/search"', "البحث"], ['href="/sales/invoices"', "الفواتير"]);
  }
  if (role === "supervisor") {
    links.push(['href="/inventory"', "المخزون"], ['href="/inventory/expired"', "منتهي الصلاحية"], ['href="/inventory/add"', "إضافة دواء"], ['href="/inventory/returns"', "المرتجعات"]);
  }
  if (role === "manager") {
    links.push(['href="/reports"', "التقارير"], ['href="/inventory"', "المخزون"]);
  }
  return links.map(([href, label]) => `<a ${href}>${label}</a>`).join("");
}

export function renderAppShell({ role, title, description, content, active = "" }) {
  return `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="${role === "manager" ? "/reports" : role === "supervisor" ? "/inventory" : "/sales"}" data-route>
          <span class="brand-mark">+</span><strong>نظام إدارة الصيدلية</strong>
        </a>
        <nav aria-label="التنقل الرئيسي">${roleLinks(role)}</nav>
        <div class="profile"><b>${role === "manager" ? "مدير النظام" : role === "supervisor" ? "مشرف المخزن" : "موظف المبيعات"}</b><button type="button" data-action="logout">تسجيل الخروج</button></div>
      </aside>
      <main class="workspace">
        <header class="topbar"><span>نظام إدارة الصيدلية</span><span class="status-dot">متصل</span></header>
        <section class="page-head"><div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div></section>
        <section class="page-body">${content}</section>
      </main>
    </div>`;
}

export function renderAlert(message, type = "error") {
  return `<div class="alert alert-${type}" role="alert">${escapeHtml(message)}</div>`;
}

export function renderEmptyState(message) {
  return `<div class="empty-state">${escapeHtml(message)}</div>`;
}

export function renderTable(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}

export function renderConfirmDialog(title, message, confirmLabel = "تأكيد") {
  return `<dialog open class="confirm-dialog"><form method="dialog"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(message)}</p><div class="actions"><button class="danger" value="confirm">${escapeHtml(confirmLabel)}</button><button class="outline" value="cancel" data-action="dialog-close">إلغاء</button></div></form></dialog>`;
}
