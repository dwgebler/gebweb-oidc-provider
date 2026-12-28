# Going live

- [ ] **Use `https`.** Behind a proxy, tell Gebweb which proxies to trust, or it will think requests are not secure.
- [ ] **Set the real `issuer`.** Every app and token names it, so it cannot change later.
- [ ] **Keep `KEY_ENCRYPTION_SECRET` safe,** and out of the database and its backups. Without it the signing keys cannot be read.
- [ ] **Give each app its own secret,** made with `clients.newSecret()`.
- [ ] **Share sessions** if you run more than one server. `memorySessionStore` works for one only.
- [ ] **Limit requests to `/oauth2` at your proxy.** Those routes have no limit of their own, because one address can stand for many users.
  `/oauth2/authorize` and `/oauth2/logout` store a small record for up to 30 minutes. The device page uses Gebweb's auth rate limit.
- [ ] **Use a job queue** if apps must hear about every logout.
- [ ] **Return null from `findById` for disabled users,** and call `plugin.forgetUser` when you delete one.
- [ ] **Link to `/auth/apps`** from the account page.
- [ ] **Never reuse a user's ID,** and never give a client the same ID as a user.
- [ ] **Try each app,** including signing out, before you announce it.

## Report a vulnerability

Please do not open a public issue. Use "Report a vulnerability" on the repository's Security tab.
