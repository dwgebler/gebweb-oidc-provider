// Drives the demo and the shop in Chromium. Usage: node e2e/shop.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const site = "http://localhost:8080";
const shop = "http://localhost:8081";
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext()).newPage();
  const signIn = async () => {
    await page.fill("[name=email]", "ada@example.test");
    await page.fill("[name=password]", "correct horse");
    await page.click("button");
  };
  await page.goto(shop);
  await page.click("#in");
  await signIn();
  await page.waitForSelector("text=Example Shop would like to");
  await page.click("text=Allow >> nth=-1");
  await page.waitForURL(`${shop}/`);
  assert.equal(await page.textContent("#user"), "ada@example.test");
  console.log("signed in to the shop");

  await page.click("#out");
  await page.waitForSelector("#in");
  await page.goto(site);
  assert.equal(await page.locator("#email").count(), 0);
  console.log("the shop signed the user out of both");

  await page.goto(shop);
  await page.click("#in");
  await signIn();
  await page.waitForSelector("#user");
  await page.goto(site);
  await page.click("#out");
  await page.waitForURL(`${site}/`);
  await page.waitForTimeout(500);
  await page.goto(shop);
  assert.equal(await page.locator("#in").count(), 1);
  console.log("signing out of the demo reached the shop");

  const form = (body) => ({ method: "POST", headers: { Authorization: "Basic " + btoa("shop:demo-only-client-secret-0123456789abcdef") }, body: new URLSearchParams(body) });
  const device = await (await fetch(`${site}/oauth2/device_authorization`, form({ scope: "openid email" }))).json();
  await page.goto(device.verification_uri_complete);
  await signIn();
  assert.equal(await page.inputValue("[name=user_code]"), device.user_code);
  await page.click("text=Continue");
  await page.click("button[value=allow]");
  await page.waitForSelector("text=You can go back to your device now");
  const tokens = await (await fetch(`${site}/oauth2/token`, form({ grant_type: "urn:ietf:params:oauth:grant-type:device_code", device_code: device.device_code }))).json();
  assert.ok(tokens.id_token);
  console.log("connected a device");

  await page.goto(`${shop}/sign-in`);
  await page.waitForSelector("#user");
  await page.goto(`${site}/auth/apps`);
  await page.click("text=Remove access");
  await page.waitForSelector("text=No apps have access");
  await page.waitForTimeout(500);
  await page.goto(shop);
  assert.equal(await page.locator("#in").count(), 1);
  console.log("removed the shop's access");
} finally {
  await browser.close();
}
