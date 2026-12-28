# How access ends

Access ends by itself when:

- **a user signs out.** The apps they signed in to from that browser are told, and lose their refresh tokens, unless they were granted the
  `offline_access` scope;
- **a user changes or resets their password,** or a copied remember-me cookie is used. Every app loses access;
- **a user removes an app** at `/auth/apps`. Link to that page from their account page;
- **your `UserProvider` returns null from `findById`,** which it should for disabled users.

An app checks most tokens without asking you, so a token that it already has can work for up to 10 minutes longer. `accessTokenSeconds` changes that.

## From your own code

Keep the plugin in a variable to use its methods:

```gb
let plugin = gebweb_oidc_provider.ProviderPlugin(options);
gebweb.plugin(app, plugin);

plugin.forgetUser(userId);    # when you delete a user
plugin.disconnect(userId);    # when you disable one: the apps they chose are remembered
plugin.removeApp(userId, "shop");
```

## Telling apps about a logout

An app is told if it has a `backchannelLogoutUri`. After a sign-out the notice names the session, and in the other cases only the
user, which means all of their sessions in that app.

Notices are sent in the background, three times at most, and are lost if the server stops.

With a job queue they go through it instead, with its retries. Call `gebweb.useJobs` before you add the plugin.

If a user's session simply runs out, Gebweb does not announce that, so apps are not told. Their own sessions decide when to ask again.
