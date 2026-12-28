# MCP clients

MCP clients such as Claude Code and VS Code can sign in without being registered. To accept them, add this to the plugin's options:

```gb
"metadataClients": {
    "scopes": ["openid", "email"],
    "resources": ["https://mcp.example.com"],
},
```

`scopes` and `resources` are what **any** such client may ask a user for. `resources` holds the address of your MCP server.

Anyone can be such a client, so users are asked every time, and see the website that the client comes from. To accept only some websites:

```gb
"metadataClients": {
    "scopes": ["openid", "email"],
    "resources": ["https://mcp.example.com"],
    "allows": func(string host): bool { return host == "claude.ai"; },
},
```

A request to any route under `/oauth2` can make your site read a client's website, so limit those routes at your proxy. Addresses inside your own
network are refused.

## Your MCP server

It checks tokens with `gebauth.bearer`, and tells clients where to sign in. geblang-auth's guide
[Protect your own API](https://github.com/dwgebler/geblang-auth/blob/v1.0.0/docs/04-protect-an-api.md) shows both. Use your site's address as
the issuer, and `/oauth2/jwks` on it for the keys.

## Connect Claude Code

```sh
claude mcp add --transport http example https://mcp.example.com/mcp
claude mcp login example
```

Your site opens in the browser, asks the user to sign in, and asks whether Claude Code may have access.

More details are in geblang-oidc-provider's
[MCP guide](https://github.com/dwgebler/geblang-oidc-provider/blob/v1.0.0/docs/08-mcp-clients.md).
