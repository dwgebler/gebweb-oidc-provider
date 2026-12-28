// Keycloak signs a user in through the demo, as any other client would. Run it with `make interop`.
// Usage: node e2e/keycloak.mjs keycloak-url host-address demo-port
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const [keycloak, host, port] = process.argv.slice(2);
const realm = "provider-interop";
const site = `http://localhost:${port}`;
const inside = `http://${host}:${port}`;

async function admin(method, path, body) {
  const login = await fetch(`${keycloak}/realms/master/protocol/openid-connect/token`, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "password", client_id: "admin-cli", username: "admin", password: "admin" }),
  });
  const { access_token } = await login.json();
  const reply = await fetch(`${keycloak}/admin/realms${path}`, {
    method,
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  assert.ok(reply.ok, `${method} ${path}: ${reply.status}`);
  const text = await reply.text();
  return text ? JSON.parse(text) : null;
}

await admin("POST", "", { realm, enabled: true, sslRequired: "none" });
// The browser uses `site`; Keycloak's own requests come from its container.
await admin("POST", `/${realm}/identity-provider/instances`, {
  alias: "demo", providerId: "oidc", enabled: true, trustEmail: true,
  config: {
    issuer: site, clientId: "keycloak", clientSecret: "demo-only-client-secret-0123456789abcdef", clientAuthMethod: "client_secret_post",
    authorizationUrl: `${site}/oauth2/authorize`, logoutUrl: `${site}/oauth2/logout`,
    tokenUrl: `${inside}/oauth2/token`, userInfoUrl: `${inside}/oauth2/userinfo`, jwksUrl: `${inside}/oauth2/jwks`,
    validateSignature: "true", useJwksUrl: "true", pkceEnabled: "true", pkceMethod: "S256", defaultScope: "openid email", backchannelSupported: "true",
  },
});
const sessions = async () => {
  const [found] = await admin("GET", `/${realm}/users?email=ada@example.test`);
  return found ? admin("GET", `/${realm}/users/${found.id}/sessions`) : [];
};
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${keycloak}/realms/${realm}/account`);
  await page.click("#social-demo");
  await page.fill("[name=email]", "ada@example.test");
  await page.fill("[name=password]", "correct horse");
  await page.click("button");
  await page.click("button[value=allow]");
  // Keycloak asks new users for a name, which the demo does not share.
  await page.fill("#firstName", "Ada");
  await page.fill("#lastName", "Test");
  await page.click("[type=submit]");
  await page.waitForURL(/\/account/);
  assert.equal((await sessions()).length, 1);
  console.log("Keycloak signed the user in through the demo");

  await page.goto(site);
  await page.click("#out");
  await page.waitForURL(`${site}/`);
  for (let i = 0; i < 40 && (await sessions()).length; i++) await page.waitForTimeout(250);
  assert.equal((await sessions()).length, 0);
  console.log("signing out of the demo ended Keycloak's session");
} finally {
  await browser.close();
}
