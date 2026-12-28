# Reference

## Options

| Option | Default | Meaning |
|---|---|---|
| `issuer` | required | This site's address, without a path. It cannot change later |
| `clients` | required | A list of clients, or a `ClientStore` to load them from a table |
| `keys` | required | `encryptionSecrets`, and other [`KeyRing` options](https://github.com/dwgebler/geblang-oidc-provider/blob/v1.0.0/docs/09-storage-and-keys.md#signing-keys) |
| `scopes` | `openid` | What clients may be allowed to ask for |
| `claims` | email | `func(user, scopes)`, returning a dict of [what clients learn](02-apps.md#what-apps-learn-about-users) |
| `permissions` | built in | Scopes to the words users see, such as `{"orders": "See your orders"}` |
| `metadataClients` | off | Accept [clients that describe themselves](05-mcp-clients.md) |
| `views` | built in | [Templates](03-pages.md) to use for the pages |
| `loginPath` | `/auth/login` | Your login page |
| `homePath` | `/` | Where users go if they decide not to sign out |
| `accessTokenSeconds`, `idTokenSeconds` | 600 | How long these tokens last |
| `refreshTokenSeconds` | 30 days | How long a refresh token may lie unused |
| `sessionSeconds` | 30 days | How long a user can stay signed in to your site. Apps are told about a logout for this long |
| `transport`, `publicTransport` | the network | How other servers are reached, for tests and proxies |

## Routes

| Route | Purpose |
|---|---|
| `GET /.well-known/openid-configuration`, `GET /.well-known/oauth-authorization-server`, `GET /oauth2/jwks` | Where clients find everything |
| `GET` and `POST /oauth2/authorize` | Signs a user in for a client, and asks them the first time |
| `POST /oauth2/token` | Exchanges codes and refresh tokens |
| `GET` and `POST /oauth2/userinfo` | What the client may know about the user |
| `POST /oauth2/revoke`, `POST /oauth2/introspect` | End a token, or ask about one |
| `POST /oauth2/par` | Accepts a sign-in request ahead of time |
| `POST /oauth2/device_authorization` | Starts sign-in on a device |
| `GET /device` | Where users type a device's code |
| `GET` and `POST /oauth2/logout` | Where clients send users to sign out |
| `GET /auth/apps` | The apps a user has let in |

## Plugin methods

| Method | Use |
|---|---|
| `plugin.apps(userId)` | The apps a user has let in, for your own page |
| `plugin.removeApp(userId, clientId)` | End one app's access. It has to ask again |
| `plugin.disconnect(userId)` | End every app's access for now |
| `plugin.forgetUser(userId)` | The same, and forget what the user agreed to |

## Tables

`gebweb_oidc_keys`, `gebweb_oidc_grants`, `gebweb_oidc_tokens`, `gebweb_oidc_consents` and `gebweb_oidc_pending` are created at startup, in the
database that `gebweb.authFlows` uses. To create them in a migration instead, call `gebweb_oidc_provider.migrate(connection)`. SQLite, PostgreSQL and
MySQL work. Expired rows are deleted as you go.

Codes and tokens are stored as hashes, and signing keys are encrypted.

## Errors

Clients get standard OAuth2 errors. geblang-oidc-provider explains
[what app developers will ask you about](https://github.com/dwgebler/geblang-oidc-provider/blob/v1.0.0/docs/10-errors.md#what-app-developers-will-ask-you-about).
Wrong settings throw `ValueError` at startup.
