# Apps and what they may see

## Register an app

Each app is a `clients.Client`. This one is a website that also works while its user is away:

```gb
clients.Client({
    "id": "shop",
    "name": "Example Shop",
    "authMethod": "client_secret_basic",
    "secret": secrets.requireEnv("SHOP_CLIENT_SECRET"),
    "redirectUris": ["https://shop.example.com/auth/callback"],
    "backchannelLogoutUri": "https://shop.example.com/auth/logout",
    "grants": ["authorization_code", "refresh_token"],
    "scopes": ["openid", "email"],
});
```

`clients.newSecret()` makes a secret. geblang-oidc-provider's guide
[Register the apps](https://github.com/dwgebler/geblang-oidc-provider/blob/v1.0.0/docs/03-clients.md) has every option, and shows which to choose for
mobile apps, services and devices. To load apps from a table, pass your own `ClientStore` as `clients`.

## What apps learn about users

Every app learns the user's ID, as your `UserProvider` returns it from `idOf`. With the scope `email`, it also learns their address, and whether it is
verified.

For anything else, name the scope, describe it for users, and return the values:

```gb
let plugin = gebweb_oidc_provider.ProviderPlugin({
    "issuer": "https://id.example.com",
    "clients": apps,
    "keys": {"encryptionSecrets": [keySecret]},
    "scopes": ["email", "profile"],
    "permissions": {"profile": "See your name"},
    "claims": func(any user, list<string> scopes): dict<string, any> {
        dict<string, any> out = {};
        if (scopes.contains("email")) {
            out["email"] = user.email;
            out["email_verified"] = user.verified;
        }
        if (scopes.contains("profile")) {
            out["name"] = user.name;
        }
        return out;
    },
});
```

Your `claims` replaces the built-in one, so include the email address if apps need it.

## Tokens for your APIs

An app can also get tokens for an API of yours. List the API's address in the client's `resources` and its permissions in `scopes`, here and in the
client. [Tokens and APIs](https://github.com/dwgebler/geblang-oidc-provider/blob/v1.0.0/docs/05-tokens.md) explains how the API checks them.

## When users are asked

The first time, and again when an app wants more than they agreed to. Apps that return to a program on the user's own computer ask every time,
because another program could pretend to be them.

Your own apps can skip the question with `"skipConsent": true`.
