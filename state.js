export function createAppState() {
  const state = {
    session: null,
    route: { pathname: "/login", params: {} },
    page: { status: "idle", data: null, error: null },
    ui: { dialog: null, notice: "", filters: {}, forms: {} },
  };

  state.setSession = (session) => {
    state.session = session;
  };
  state.clearSession = () => {
    state.session = null;
  };
  state.setRoute = (pathname, params = {}) => {
    state.route = { pathname, params };
  };
  state.setPageLoading = () => {
    state.page = { status: "loading", data: null, error: null };
  };
  state.setPageData = (data) => {
    state.page = { status: "success", data, error: null };
  };
  state.setPageError = (error) => {
    state.page = { status: "error", data: null, error };
  };
  state.setNotice = (notice) => {
    state.ui.notice = notice;
  };
  state.setUiForm = (name, value) => {
    state.ui.forms[name] = value;
  };
  return state;
}
