# gebweb-oidc-provider

Lets other apps sign in with your [Gebweb](https://github.com/dwgebler/gebweb) site, the way sites offer "Sign in with Google". It adds
the routes, pages and tables, and uses the accounts you already have in Gebweb's account flows.

- To sign your own users in *with* another provider, use [gebweb-auth](https://github.com/dwgebler/gebweb-auth). The two work together.
- Without Gebweb, use [geblang-oidc-provider](https://github.com/dwgebler/geblang-oidc-provider), which this is built on.

## Install

Needs Geblang 1.55.2 or later. Install all four packages in your app:

```sh
geblang install https://github.com/dwgebler/gebweb@1.19.3
geblang install https://github.com/dwgebler/geblang-auth@v1.0.0
geblang install https://github.com/dwgebler/geblang-oidc-provider@v1.0.0
geblang install https://github.com/dwgebler/gebweb-oidc-provider@v1.0.0
```

## A first look

In an app that already uses `gebweb.authFlows`:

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
            "scopes": ["openid", "email"],
        }),
    ],
    "keys": {"encryptionSecrets": [secrets.requireEnv("KEY_ENCRYPTION_SECRET")]},
    "scopes": ["email"],
}));
```

Give the other app your site's address, its ID and its secret. It finds everything else by itself.

## Try it

The [demo](examples/demo) is a site and an app that signs in with it. It needs no setup:

```sh
git clone https://github.com/dwgebler/gebweb-oidc-provider && cd gebweb-oidc-provider/examples/demo
geblang install
geblang src/demo.gb
```

Then run `geblang src/shop.gb` in a second terminal, and open <http://localhost:8081>.

## Guides

1. [Getting started](docs/01-getting-started.md): a complete site from an empty folder
2. [Apps and what they may see](docs/02-apps.md)
3. [Your own pages](docs/03-pages.md)
4. [How access ends](docs/04-ending-access.md)
5. [MCP clients](docs/05-mcp-clients.md)
6. [Reference](docs/06-reference.md): options, routes, methods and tables
7. [Going live](docs/07-going-live.md): a checklist

## What has been tested

The tests run on both Geblang backends, and the storage also on PostgreSQL and MySQL. In Chromium, the demo app signs users in and out, and a
real Keycloak server signs users in through the demo. Claude Code has signed in as an MCP client.

The protocol comes from geblang-oidc-provider. With this package, the OpenID Foundation's conformance suite finds no failures in its Basic, Config, RP-Initiated
Logout and Back-Channel Logout tests. Neither package is officially certified.

Please [open an issue](https://github.com/dwgebler/gebweb-oidc-provider/issues) if a client does not work with it.

## Development

`make GEBWEB=/path/to/gebweb` checks the code and runs the tests. It expects `geblang-auth` and `geblang-oidc-provider` beside this folder; set
`GEBAUTH` and `GEBOIDC` if they are elsewhere. `make e2e` and `make interop` also need Node and Playwright, and the second one Docker.
The [changelog](CHANGELOG.md) lists what changed.
