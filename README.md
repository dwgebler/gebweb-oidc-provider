# gebweb-oidc-provider

Lets other apps sign in with your [Gebweb](https://github.com/dwgebler/gebweb) site, the way sites offer "Sign in with Google". It
adds the routes, pages and tables around `geblang-oidc-provider`, and uses the accounts you already have in Gebweb's account flows.

To sign your own users in *with* another provider, use [gebweb-auth](https://github.com/dwgebler/gebweb-auth) instead.

**Status:** in development, not yet released. Needs Geblang 1.55.2 and Gebweb 1.19.3 or later.

## Install

List all four packages in your app's `geblang.yaml`: `gebweb`, `geblang-auth`, `geblang-oidc-provider` and this one.

## Set up

Configure sessions, `gebweb.useCsrf` and `gebweb.authFlows` first, as in Gebweb's account flows guide. Then:

```gb
import geboidc.clients as clients;
import gebweb;
import gebweb_oidc_provider;
import secrets;

gebweb.plugin(app, gebweb_oidc_provider.ProviderPlugin({
    "issuer": "https://id.example.com",
    "clients": [
        clients.Client({
            "id": "shop",
            "name": "Example Shop",
            "authMethod": "client_secret_basic",
            "secret": secrets.requireEnv("SHOP_CLIENT_SECRET"),
            "redirectUris": ["https://shop.example.com/auth/callback"],
            "backchannelLogoutUri": "https://shop.example.com/auth/logout",
            "grants": ["authorization_code", "refresh_token"],
            "scopes": ["openid", "email"],
        }),
    ],
    "keys": {"encryptionSecrets": [secrets.requireEnv("KEY_ENCRYPTION_SECRET")]},
    "scopes": ["email"],
}));
```

The issuer is your site's address, without a path. It cannot change later. Give the other app that address, its ID and its secret, and
it finds everything else by itself.

| Option | Default | Meaning |
|---|---|---|
| `issuer` | required | This site's address |
| `clients` | required | A list of clients, or a `ClientStore` to load them from a table |
| `keys` | required | `encryptionSecrets`, and other `KeyRing` options |
| `metadataClients` | off | Accept [clients that describe themselves](#mcp-clients) |
| `scopes` | `openid` | What clients may be allowed to ask for |
| `claims` | email | `func(user, scopes)`, returning a dict of what clients learn about a user |
| `permissions` | built in | Scopes to the words users see, such as `{"orders": "See your orders"}` |
| `views` | built in | Templates to use for the pages below |
| `loginPath`, `homePath` | `/auth/login`, `/` | Your login page, and where users go if they decide not to sign out |

`accessTokenSeconds`, `idTokenSeconds`, `refreshTokenSeconds`, `sessionSeconds`, `transport` and `publicTransport` are passed on to
`geblang-oidc-provider`, whose README explains them, the client options and the keys.

Call `gebweb.useJobs` before adding the plugin if you use a job queue. Logout notices then go through it, with its retries. Without one
they are sent in the background, three times at most, and are lost if the server stops.

## What it adds

| Route | Purpose |
|---|---|
| `/.well-known/openid-configuration`, `/.well-known/oauth-authorization-server`, `/oauth2/jwks` | Where clients find everything |
| `/oauth2/authorize` | Signs a user in for a client, and asks them the first time |
| `/oauth2/token`, `/oauth2/userinfo`, `/oauth2/revoke`, `/oauth2/introspect`, `/oauth2/par`, `/oauth2/device_authorization` | For clients |
| `/device` | Where users type the code from a television or command line tool |
| `/oauth2/logout` | Where clients send users to sign out |
| `/auth/apps` | The apps a user has let in, with a button to remove each |

Users who are not signed in go to your login page and come back afterwards. That works with every sign-in that completes through
`gebweb.authFlows`, including gebweb-auth's.

Access ends by itself when:

- a user signs out: the apps they signed in to from that browser are told, and lose their refresh tokens, unless they were granted
  `offline_access`;
- a user changes or resets their password, or a copied remember-me cookie is used: every app loses access;
- your `UserProvider` returns null from `findById`.

Call `plugin.forgetUser(id)` when you delete a user, and `plugin.disconnect(id)` to end all access at another time.

## MCP clients

MCP clients such as Claude Code and VS Code can sign in without being registered. To accept them, add:

```gb
"metadataClients": {
    "scopes": ["openid", "email"],
    "resources": ["https://mcp.example.com"],
},
```

`scopes` and `resources` are what any such client may ask for. Anyone can be one, so users are asked every time, and see the website the
client comes from. To accept only some websites, add `"allows": func(string host): bool { return host == "claude.ai"; }`. The README of
`geblang-oidc-provider` has the details. A request to any route under `/oauth2` can make the provider read a
client's website, so limit them at your proxy.

## Pages

To use your own template for a page, name it in `views`, such as `{"consent": "consent.html"}`. Every page gets `title` and `csrf`.
Forms must include the hidden `_csrf` field, and send `decision` as `allow` or `deny`.

| View | Gets | Form |
|---|---|---|
| `consent` | `clientName`, `clientHost`, `clientId`, `unverified`, `permissions`, `scopes`, `resource`, `returnTo`, `email`, `request` | `POST /oauth2/consent` with `request`, `decision` |
| `device` | `code`, `error` | `POST /device` with `user_code` |
| `deviceConfirm` | `code`, `clientName`, `permissions`, `scopes`, `resource`, `email` | `POST /device/answer` with `user_code`, `decision` |
| `logout` | `request` | `POST /oauth2/logout/confirm` with `request`, `decision` |
| `apps` | `apps`, each with `clientId`, `name`, `permissions`, `scopes`, `resource`, `since` | `POST /auth/apps/remove` with `client_id` |
| `message` | `message` | none |

On your consent page, keep the client's name, `returnTo` and `email` visible. If `clientHost` is not empty, the client is not registered: show
that host and `clientId`. If `unverified` is true, warn that a program on the user's computer will get the access. On `deviceConfirm`, keep the warning that a code someone
else sent must not be approved.

## Going live

- Use `https`, and tell Gebweb which proxies to trust, or it will think requests are not secure.
- Keep `KEY_ENCRYPTION_SECRET` out of the database and its backups.
- The device page uses Gebweb's auth rate limit. The routes under `/oauth2` have none, because one address can stand for many
  users, so limit them at your proxy. `/oauth2/authorize` and `/oauth2/logout` store a small record for up to 30 minutes.

## Development

`make GEBWEB=/path/to/gebweb` checks the code and runs the tests on both backends. It expects `geblang-auth` and
`geblang-oidc-provider` beside this folder. `make e2e` drives the [demo](examples/demo) in Chromium, and `make interop` has a real Keycloak
sign users in through it. `tests/store_test.gb` also runs on PostgreSQL and MySQL: set `TEST_DB_DRIVER` and `TEST_DB_URL`.
