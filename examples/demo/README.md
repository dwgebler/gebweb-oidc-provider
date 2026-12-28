# Demo

A site that other apps sign in with, and one such app. Accounts live in memory, and the secrets are for this demo only.

1. Set `GEBLANG_PATH` to your checkouts of `gebweb`, `geblang-auth`, `geblang-oidc-provider` and this package, separated by `:`.
2. In this folder, run `geblang src/demo.gb`.
3. In a second terminal, run `geblang src/shop.gb`.
4. Open <http://localhost:8081>, choose "Sign in with the demo", and sign in as `ada@example.test` with the password `correct horse`.

Signing out of either site signs you out of both. To try sign-in on a device, ask for a code and open the address it answers with:

```sh
curl -u shop:demo-only-client-secret-0123456789abcdef -d "scope=openid email" http://localhost:8080/oauth2/device_authorization
```
