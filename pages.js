import { escapeHtml, renderAlert, renderAppShell, renderConfirmDialog, renderEmptyState, renderStatusBadge, renderTable } from "./ui.js";

export function calculateSaleTotal(items) {
  return Math.round(items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitPrice), 0) * 100) / 100;
}

export function createLoginViewModel(data) {
  return {
    valid: Boolean(String(data.username ?? "").trim() && String(data.password ?? "").trim()),
    credentials: { username: String(data.username ?? "").trim(), password: String(data.password ?? "") },
  };
}

export function createSaleViewModel(items, stockLimit = Infinity) {
  const valid = Array.isArray(items) && items.length > 0 && items.every((item) =>
    String(item.medicineId ?? "").trim() && Number(item.quantity) > 0 && Number(item.quantity) <= stockLimit
  );
  return { valid, items };
}

export function createMedicineViewModel(data) {
  const errors = {};
  if (!String(data.name ?? "").trim()) errors.name = "اسم الدواء مطلوب";
  if (!String(data.serial ?? "").trim()) errors.serial = "الرقم التسلسلي مطلوب";
  if (!String(data.composition ?? "").trim()) errors.composition = "المركب مطلوب";
  if (!(Number(data.quantity) > 0)) errors.quantity = "الكمية غير صحيحة";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.expiry ?? "") || Number.isNaN(Date.parse(data.expiry))) errors.expiry = "تاريخ الصلاحية غير صحيح";
  return { valid: Object.keys(errors).length === 0, errors, data };
}

export function createReturnViewModel(data) {
  const quantity = Number(data.quantity);
  return {
    valid: Boolean(data.medicineId) && quantity > 0 && quantity <= Number(data.currentStock) && quantity <= Number(data.soldMinusReturned),
  };
}

export function renderLogin(error = "") {
  return `<div class="login-screen"><form class="login-card" data-action="login">
    <div class="brand"><span class="brand-mark">+</span><strong>نظام إدارة الصيدلية</strong></div>
    <h1>تسجيل الدخول</h1><p>أدخل بيانات الحساب للمتابعة.</p>
    ${error ? renderAlert(error) : ""}
    <label>اسم المستخدم<input name="username" autocomplete="username" required /></label>
    <label>كلمة المرور<input name="password" type="password" autocomplete="current-password" required /></label>
    <button class="primary" type="submit">تسجيل الدخول</button>
  </form></div>`;
}

function stockRows(stock) {
  return stock.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.serial)}</td><td>${item.quantity}</td><td>${item.expiry}</td><td><span class="tag">${renderStatusBadge(item.status)}</span></td></tr>`);
}

export function renderSales(stock = [], saleItems = []) {
  const total = calculateSaleTotal(saleItems);
  const content = `<div class="sale-layout"><section class="card"><h2>إضافة دواء</h2>
    <form class="sale-add" data-action="sale-add"><label>الدواء<select name="medicineId">${stock.map((item) => `<option value="${item.serial}">${escapeHtml(item.name)} — ${item.serial}</option>`).join("")}</select></label>
    <label>الكمية<input name="quantity" type="number" min="1" value="1" required /></label><button class="primary" type="submit">إضافة إلى البيع</button></form>
    ${renderTable(["الدواء", "الكمية", "السعر", "الإجمالي"], saleItems.length ? saleItems.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${item.unitPrice.toFixed(2)}</td><td>${item.lineTotal.toFixed(2)}</td></tr>`) : [`<tr><td colspan="4">لا توجد أصناف.</td></tr>`])}
    </section><aside class="card summary"><h2>ملخص العملية</h2><strong>${total.toFixed(2)} د.ل</strong><button class="primary" type="button" data-action="confirm-sale" ${saleItems.length ? "" : "disabled"}>تأكيد البيع وإصدار الفاتورة</button></aside></div>`;
  return renderAppShell({ role: "sales", title: "إدارة المبيعات", description: "إنشاء عملية بيع وإصدار فاتورة.", content });
}

export function renderSearch(rows = [], query = "") {
  const content = `<div class="card"><form class="search-controls" data-action="search"><label>عبارة البحث<input name="query" value="${escapeHtml(query)}" required /></label><label>نوع البحث<select name="mode"><option value="name">اسم الدواء</option><option value="serial">الرقم التسلسلي</option><option value="composition">المركب</option></select></label><button class="primary" type="submit">بحث</button></form>
    ${rows.length ? renderTable(["الدواء", "الرقم", "الكمية", "السعر"], rows.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${item.serial}</td><td>${item.quantity}</td><td>${item.price.toFixed(2)}</td></tr>`)) : renderEmptyState("لا توجد نتائج.")}</div>`;
  return renderAppShell({ role: "sales", title: "البحث عن دواء", description: "البحث بالاسم أو الرقم التسلسلي أو المركب.", content });
}

export function renderInventory(stock = [], role = "supervisor") {
  const controls = role === "supervisor"
    ? `<div class="stock-actions"><a class="outline" href="/inventory/add" data-route>إضافة دواء</a><a class="outline" href="/inventory/expired" data-route>منتهي الصلاحية</a><a class="outline" href="/inventory/returns" data-route>المرتجعات</a></div>`
    : "";
  const content = `<div class="stats"><div><small>إجمالي الأصناف</small><strong>${stock.length}</strong></div><div><small>الوحدات المتوفرة</small><strong>${stock.reduce((sum, item) => sum + item.quantity, 0)}</strong></div></div><div class="card">${controls}${renderTable(["الدواء", "الرقم", "الكمية", "الصلاحية", "الحالة"], stockRows(stock))}</div>`;
  return renderAppShell({ role, title: "حالة المخزون", description: "عرض الأدوية والكميات وتواريخ الصلاحية.", content });
}

export function renderExpired(stock = []) {
  const rows = stock.filter((item) => item.status === "expired");
  const content = `<div class="alert alert-warning">يوجد ${rows.length} أدوية منتهية الصلاحية.</div><div class="card">${renderTable(["الدواء", "الرقم", "الكمية", "الصلاحية", "الحالة"], stockRows(rows))}</div>`;
  return renderAppShell({ role: "supervisor", title: "الأدوية منتهية الصلاحية", description: "مراجعة الأدوية التي تجاوزت تاريخ الصلاحية.", content });
}

export function renderAddMedicine() {
  const content = `<form class="card form-grid" data-action="add-medicine"><label>اسم الدواء *<input name="name" required /></label><label>الرقم التسلسلي *<input name="serial" required /></label><label class="wide">المركبات *<input name="composition" required /></label><label>الكمية *<input name="quantity" type="number" min="1" required /></label><label>سعر الوحدة<input name="price" type="number" min="0" step="0.01" value="0" /></label><label>تاريخ الصلاحية *<input name="expiry" type="date" required /></label><div class="wide"><button class="primary" type="submit">حفظ الدواء</button></div></form>`;
  return renderAppShell({ role: "supervisor", title: "إضافة دواء", description: "إضافة دواء جديد إلى المخزون.", content });
}

export function renderRemoveMedicine(medicine) {
  const content = renderConfirmDialog("تأكيد إزالة الدواء", `هل تريد إزالة ${medicine?.name ?? "هذا الدواء"}؟`);
  return renderAppShell({ role: "supervisor", title: "إزالة دواء", description: "تأكيد إزالة الدواء من المخزون.", content });
}

export function renderReturns(stock = [], eligibility = {}) {
  const content = `<div class="return-layout"><form class="card form-grid" data-action="return"><label class="wide">الدواء<select name="medicineId">${stock.map((item) => `<option value="${item.serial}">${escapeHtml(item.name)} — ${item.serial}</option>`).join("")}</select></label><label>الكمية<input name="quantity" type="number" min="1" required /></label><label>السبب<input name="reason" /></label><label class="wide"><input name="approvedRestock" type="checkbox" /> موافقة إعادة الدواء للمخزون</label><div class="wide"><button class="primary" type="submit">تأكيد الاسترجاع</button></div></form><aside class="card summary"><h2>حدود الاسترجاع</h2><p>المخزون الحالي: ${eligibility.currentStock ?? "-"}</p><p>الكمية القابلة للاسترجاع: ${eligibility.soldMinusReturned ?? "-"}</p></aside></div>`;
  return renderAppShell({ role: "supervisor", title: "استرجاع الأدوية", description: "تسجيل إرجاع العميل واعتماد إعادة التخزين.", content });
}

export function renderInvoiceHistory(invoices = []) {
  const content = invoices.length ? renderTable(["رقم الفاتورة", "الإجمالي", "التاريخ"], invoices.map((item) => `<tr><td><a href="/invoices/${item.invoiceId}" data-route>${item.invoiceId}</a></td><td>${item.total.toFixed(2)}</td><td>${item.createdAt}</td></tr>`)) : renderEmptyState("لا توجد فواتير.");
  return renderAppShell({ role: "sales", title: "الفواتير", description: "عرض فواتير المبيعات.", content });
}

export function renderInvoiceDetail(invoice) {
  const content = invoice ? `<div class="invoice-paper"><h2>فاتورة ${invoice.invoiceId}</h2>${renderTable(["الصنف", "الكمية", "السعر", "الإجمالي"], invoice.items.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${item.unitPrice.toFixed(2)}</td><td>${item.lineTotal.toFixed(2)}</td></tr>`))}<div class="grand-total">الإجمالي: <strong>${invoice.total.toFixed(2)} د.ل</strong></div><button class="primary" type="button" data-action="print">طباعة</button></div>` : renderEmptyState("الفاتورة غير متاحة.");
  return renderAppShell({ role: "sales", title: "تفاصيل الفاتورة", description: "عرض وطباعة الفاتورة.", content });
}

export function renderReports(report) {
  const content = `<form class="card report-filter" data-action="report-filter"><label>من تاريخ<input name="from" type="date" value="2026-05-01" /></label><label>إلى تاريخ<input name="to" type="date" value="2026-05-12" /></label><button class="primary" type="submit">تحديث التقرير</button></form><div class="stats"><div><small>إجمالي المبيعات</small><strong>${report?.totalSales?.toFixed(2) ?? "0.00"} د.ل</strong></div><div><small>عمليات البيع</small><strong>${report?.salesCount ?? 0}</strong></div><div><small>الأدوية المباعة</small><strong>${report?.medicinesSold ?? 0}</strong></div></div>`;
  return renderAppShell({ role: "manager", title: "تقرير المبيعات", description: "ملخص المبيعات للفترة المحددة.", content });
}

export function renderNotFound() {
  return `<div class="error-page"><h1>الصفحة غير موجودة</h1><p>تعذر العثور على الصفحة المطلوبة.</p><a class="primary" href="/login" data-route>العودة إلى تسجيل الدخول</a></div>`;
}

export function renderAccessDenied() {
  return `<div class="error-page"><h1>غير مصرح بالوصول</h1><p>ليس لديك صلاحية لعرض هذه الصفحة.</p><a class="primary" href="/login" data-route>العودة</a></div>`;
}
