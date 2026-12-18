import { createApiAdapter } from "./api.js";
import { createAppState } from "./state.js";
import { getRoleLanding, resolveRoute } from "./router.js";
import {
  createLoginViewModel,
  createMedicineViewModel,
  createReturnViewModel,
  createSaleViewModel,
  renderAccessDenied,
  renderAddMedicine,
  renderExpired,
  renderInventory,
  renderInvoiceDetail,
  renderInvoiceHistory,
  renderLogin,
  renderNotFound,
  renderRemoveMedicine,
  renderReports,
  renderReturns,
  renderSales,
  renderSearch,
} from "./pages.js";

export async function runPageLoad(state, operation, validate = () => true) {
  state.setPageLoading();
  try {
    const data = await operation();
    if (!validate(data)) throw { code: "INVALID_RESPONSE", message: "استجابة البيانات غير صالحة." };
    state.setPageData(data);
  } catch (error) {
    state.setPageError(error);
  }
}

export function createRouteController({ resolveRoute: resolve = resolveRoute, navigate = () => {} } = {}) {
  const controller = {
    currentPath: "/login",
    route: { name: "login" },
    resolve(path, session) {
      return resolve(path, session);
    },
    handlePopState(path) {
      controller.currentPath = path;
      controller.route = resolve(path, controller.session);
    },
  };
  return controller;
}

const api = createApiAdapter();
const state = createAppState();
const app = typeof document !== "undefined" ? document.querySelector("#app") : null;

function navigate(path) {
  history.pushState({}, "", path);
  renderRoute();
}

function renderRoute() {
  if (!app) return;
  const pathname = location.pathname;
  const route = resolveRoute(pathname, state.session);
  state.setRoute(pathname, route.params ?? {});
  if (route.name === "redirect-login") {
    navigate("/login");
    return;
  }
  if (route.name === "redirect-land") {
    navigate(getRoleLanding(route.role));
    return;
  }
  if (route.name === "not-found") {
    app.innerHTML = renderNotFound();
    return;
  }
  if (route.name === "access-denied") {
    app.innerHTML = renderAccessDenied();
    return;
  }
  if (route.name === "login") {
    app.innerHTML = renderLogin(state.page.error?.message);
    return;
  }
  loadRoute(route);
}

async function loadRoute(route) {
  const operations = {
    sales: () => api.getStock(),
    search: () => api.searchMedicines(state.ui.forms.search?.query ?? "", state.ui.forms.search?.mode ?? "name"),
    inventory: () => api.getStock(),
    expired: () => api.getStock(),
    "add-medicine": () => Promise.resolve([]),
    "remove-medicine": () => api.getStock(),
    returns: () => api.getStock(),
    "invoice-history": () => api.getInvoiceHistory(),
    "invoice-detail": () => api.getInvoice(state.route.params.id),
    reports: () => api.getReports({ from: "2026-05-01", to: "2026-05-12" }),
  };
  await runPageLoad(state, operations[route.name]);
  if (state.page.status !== "success") {
    app.innerHTML = `<div class="error-page"><h1>تعذر تحميل البيانات</h1><p>${state.page.error?.message ?? "حدث خطأ غير متوقع."}</p><button class="primary" type="button" data-action="retry">إعادة المحاولة</button></div>`;
    return;
  }
  const data = state.page.data;
  if (route.name === "sales") app.innerHTML = renderSales(data, state.ui.forms.saleItems ?? []);
  if (route.name === "search") app.innerHTML = renderSearch(data, state.ui.forms.search?.query ?? "");
  if (route.name === "inventory") app.innerHTML = renderInventory(data, state.session.role);
  if (route.name === "expired") app.innerHTML = renderExpired(data);
  if (route.name === "add-medicine") app.innerHTML = renderAddMedicine();
  if (route.name === "remove-medicine") app.innerHTML = renderRemoveMedicine(data.find((item) => item.serial === state.route.params.id));
  if (route.name === "returns") app.innerHTML = renderReturns(data);
  if (route.name === "invoice-history") app.innerHTML = renderInvoiceHistory(data);
  if (route.name === "invoice-detail") app.innerHTML = renderInvoiceDetail(data);
  if (route.name === "reports") app.innerHTML = renderReports(data);
}

async function handleSubmit(event) {
  const form = event.target.closest("form[data-action]");
  if (!form) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const action = form.dataset.action;
  if (action === "login") {
    const view = createLoginViewModel(data);
    if (!view.valid) {
      state.setPageError({ code: "VALIDATION", message: "أدخل اسم المستخدم وكلمة المرور." });
      renderRoute();
      return;
    }
    try {
      state.setSession(await api.login(view.credentials));
      navigate(getRoleLanding(state.session.role));
    } catch (error) {
      state.setPageError(error);
      renderRoute();
    }
  } else if (action === "sale-add") {
    const stock = state.page.data ?? [];
    const medicine = stock.find((item) => item.serial === data.medicineId);
    const view = createSaleViewModel([{ medicineId: data.medicineId, quantity: Number(data.quantity) }], medicine?.quantity);
    if (!view.valid) return;
    const items = state.ui.forms.saleItems ?? [];
    items.push({ medicineId: medicine.serial, name: medicine.name, quantity: Number(data.quantity), unitPrice: medicine.price, lineTotal: Number(data.quantity) * medicine.price });
    state.setUiForm("saleItems", items);
    renderRoute();
  } else if (action === "search") {
    state.setUiForm("search", data);
    renderRoute();
  } else if (action === "add-medicine") {
    const view = createMedicineViewModel(data);
    if (!view.valid) return;
    await api.addMedicine(data);
    navigate("/inventory");
  } else if (action === "return") {
    const eligibility = await api.getReturnEligibility(data.medicineId);
    const view = createReturnViewModel({ ...data, ...eligibility });
    if (!view.valid) return;
    await api.createReturn({ ...data, approvedRestock: data.approvedRestock === "on" });
    navigate("/inventory");
  } else if (action === "report-filter") {
    state.setUiForm("report", data);
    renderRoute();
  }
}

function handleClick(event) {
  const routeLink = event.target.closest("[data-route]");
  if (routeLink) {
    event.preventDefault();
    navigate(routeLink.getAttribute("href"));
    return;
  }
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "logout") {
    state.clearSession();
    navigate("/login");
  } else if (action === "confirm-sale") {
    const items = state.ui.forms.saleItems ?? [];
    api.createSale(items.map(({ medicineId, quantity }) => ({ medicineId, quantity }))).then((invoice) => {
      state.setUiForm("saleItems", []);
      navigate(`/invoices/${invoice.invoiceId}`);
    });
  } else if (action === "retry") {
    renderRoute();
  } else if (action === "print") {
    window.print();
  }
}

if (app) {
  app.addEventListener("submit", handleSubmit);
  app.addEventListener("click", handleClick);
  window.addEventListener("popstate", renderRoute);
  renderRoute();
}
