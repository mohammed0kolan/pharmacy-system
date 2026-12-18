export function resolveRoute(pathname, session) {
  if (pathname === "/") return session ? { name: "redirect-land", role: session.role } : { name: "redirect-login" };
  if (pathname === "/login") return session ? { name: "redirect-land", role: session.role } : { name: "login" };

  const routes = [
    { pattern: /^\/sales$/, name: "sales", roles: ["sales"] },
    { pattern: /^\/sales\/search$/, name: "search", roles: ["sales"] },
    { pattern: /^\/sales\/invoices$/, name: "invoice-history", roles: ["sales"] },
    { pattern: /^\/invoices\/([^/]+)$/, name: "invoice-detail", roles: ["sales"] },
    { pattern: /^\/inventory$/, name: "inventory", roles: ["supervisor", "manager"] },
    { pattern: /^\/inventory\/expired$/, name: "expired", roles: ["supervisor"] },
    { pattern: /^\/inventory\/add$/, name: "add-medicine", roles: ["supervisor"] },
    { pattern: /^\/inventory\/remove\/([^/]+)$/, name: "remove-medicine", roles: ["supervisor"] },
    { pattern: /^\/inventory\/returns$/, name: "returns", roles: ["supervisor"] },
    { pattern: /^\/reports$/, name: "reports", roles: ["manager"] },
  ];

  const match = routes.find(({ pattern }) => pattern.test(pathname));
  if (!match) return { name: "not-found" };
  if (!session) return { name: "redirect-login" };
  const matchResult = pathname.match(match.pattern);
  const params = match.name === "invoice-detail" || match.name === "remove-medicine"
    ? { id: matchResult[1] }
    : {};
  return match.roles.includes(session.role) ? { name: match.name, params } : { name: "access-denied" };
}

export function getRoleLanding(role) {
  return role === "manager" ? "/reports" : role === "supervisor" ? "/inventory" : "/sales";
}
