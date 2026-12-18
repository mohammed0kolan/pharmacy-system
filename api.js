const STOCK = [
  { id: "MED-0014", serial: "MED-0014", name: "دواء 1", composition: "باراسيتامول", quantity: 24, expiry: "2027-12-01", price: 12, status: "available" },
  { id: "MED-2481", serial: "MED-2481", name: "دواء 2", composition: "إيبوبروفين", quantity: 12, expiry: "2026-08-01", price: 8.5, status: "available" },
  { id: "MED-3307", serial: "MED-3307", name: "دواء 3", composition: "باراسيتامول + مركب ب", quantity: 8, expiry: "2026-06-01", price: 15, status: "near_expiry" },
  { id: "MED-4190", serial: "MED-4190", name: "دواء 4", composition: "فيتامين C", quantity: 3, expiry: "2027-11-01", price: 7, status: "low" },
  { id: "MED-5102", serial: "MED-5102", name: "دواء 5", composition: "مضاد حيوي", quantity: 7, expiry: "2026-03-01", price: 18, status: "expired" },
];

function error(code, message) {
  return Object.assign(new Error(message), { code, message });
}

function wait(delay) {
  return new Promise((resolve) => setTimeout(resolve, delay));
}

export function createApiAdapter({ delay = 120, failure = null } = {}) {
  let stock = STOCK.map((item) => ({ ...item }));
  let invoices = [];
  let returns = [];

  async function run(operation) {
    await wait(delay);
    if (failure) throw error(failure, "تعذر إكمال الطلب.");
    return operation();
  }

  return {
    login(credentials) {
      return run(() => {
        const users = {
          sales: { username: "sales", displayName: "موظف المبيعات", role: "sales" },
          supervisor: { username: "supervisor", displayName: "مشرف المخزن", role: "supervisor" },
          manager: { username: "manager", displayName: "مدير النظام", role: "manager" },
        };
        const user = users[credentials.username];
        if (!user || credentials.password !== "1234") throw error("INVALID_CREDENTIALS", "اسم المستخدم أو كلمة المرور غير صحيحة.");
        return { user: { username: user.username, displayName: user.displayName }, role: user.role, sessionToken: `session-${user.role}` };
      });
    },
    getStock() {
      return run(() => stock.map((item) => ({ ...item })));
    },
    searchMedicines(query, mode) {
      return run(() => {
        const value = String(query ?? "").trim().toLowerCase();
        return stock.filter((item) => {
          const field = mode === "serial" ? item.serial : mode === "composition" ? item.composition : item.name;
          return field.toLowerCase().includes(value);
        }).map((item) => ({ ...item }));
      });
    },
    createSale(items) {
      return run(() => {
        if (!Array.isArray(items) || items.length === 0) throw error("INVALID_SALE", "أضف دواء واحدًا على الأقل.");
        const saleItems = items.map((item) => {
          const medicine = stock.find((entry) => entry.serial === item.medicineId);
          if (!medicine || item.quantity <= 0 || item.quantity > medicine.quantity) {
            throw error("INVALID_SALE", "الكمية المطلوبة غير متاحة.");
          }
          medicine.quantity -= item.quantity;
          return {
            medicineId: medicine.serial,
            name: medicine.name,
            quantity: item.quantity,
            unitPrice: medicine.price,
            lineTotal: item.quantity * medicine.price,
          };
        });
        const invoice = {
          invoiceId: `INV-${String(invoices.length + 127).padStart(5, "0")}`,
          items: saleItems,
          total: saleItems.reduce((sum, item) => sum + item.lineTotal, 0),
          createdAt: new Date().toISOString(),
        };
        invoices.push(invoice);
        return { invoiceId: invoice.invoiceId, items: invoice.items, total: invoice.total };
      });
    },
    getInvoice(id) {
      return run(() => {
        const invoice = invoices.find((item) => item.invoiceId === id);
        if (!invoice) throw error("NOT_FOUND", "الفاتورة غير موجودة.");
        return { ...invoice, items: invoice.items.map((item) => ({ ...item })) };
      });
    },
    getInvoiceHistory() {
      return run(() => invoices.map(({ invoiceId, total, createdAt }) => ({ invoiceId, total, createdAt })));
    },
    addMedicine(data) {
      return run(() => {
        const entity = {
          id: data.serial,
          serial: data.serial,
          name: data.name,
          composition: data.composition,
          quantity: Number(data.quantity),
          expiry: data.expiry,
          price: Number(data.price ?? 0),
          status: "available",
        };
        stock.push(entity);
        return { ok: true, entity: { ...entity } };
      });
    },
    removeMedicine(id) {
      return run(() => {
        const index = stock.findIndex((item) => item.serial === id);
        if (index < 0) throw error("NOT_FOUND", "الدواء غير موجود.");
        const [entity] = stock.splice(index, 1);
        return { ok: true, entity: { ...entity } };
      });
    },
    createReturn(data) {
      return run(() => {
        const medicine = stock.find((item) => item.serial === data.medicineId);
        if (!medicine) throw error("NOT_FOUND", "الدواء غير موجود.");
        const entity = {
          returnId: `RET-${returns.length + 1}`,
          medicineId: data.medicineId,
          quantity: Number(data.quantity),
          reason: data.reason ?? "",
          approvedRestock: Boolean(data.approvedRestock),
          returnedAt: new Date().toISOString(),
        };
        returns.push(entity);
        if (entity.approvedRestock) medicine.quantity += entity.quantity;
        return { ok: true, entity };
      });
    },
    getReturnEligibility(medicineId) {
      return run(() => {
        const medicine = stock.find((item) => item.serial === medicineId);
        if (!medicine) throw error("NOT_FOUND", "الدواء غير موجود.");
        return { currentStock: medicine.quantity, soldMinusReturned: 8 };
      });
    },
    getReports(range) {
      return run(() => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(range.from) || !/^\d{4}-\d{2}-\d{2}$/.test(range.to)) {
          throw error("INVALID_RANGE", "الفترة المحددة غير صحيحة.");
        }
        return {
          totalSales: 1248.5,
          salesCount: 42,
          medicinesSold: 116,
          daily: [{ date: "2026-05-01", total: 180 }, { date: "2026-05-02", total: 260 }],
          topMedicines: [{ name: "دواء 1", quantity: 28 }, { name: "دواء 3", quantity: 21 }],
        };
      });
    },
  };
}
