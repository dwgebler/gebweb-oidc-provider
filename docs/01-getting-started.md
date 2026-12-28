# Getting started

This builds a small site from an empty folder, and an app that signs in with it. If you already have a site with `gebweb.authFlows`, install the
packages, copy the `gebweb.plugin(...)` call from step 2, and go on to the other guides.

## 1. Create the project

```sh
mkdir myid && cd myid
mkdir src templates
printf 'name: myid\nversion: 0.0.1\nsource: src\n' > geblang.yaml
geblang install https://github.com/dwgebler/gebweb@1.19.3
geblang install https://github.com/dwgebler/geblang-auth@v1.0.0
geblang install https://github.com/dwgebler/geblang-oidc-provider@v1.0.0
geblang install https://github.com/dwgebler/gebweb-oidc-provider@v1.0.0
```

Your site must list all four itself.

## 2. Write the site

`User`, `UserRepository` and `Users` tell Gebweb how to find your accounts. Its
[account flows guide](https://github.com/dwgebler/gebweb/blob/1.19.3/docs/40a-account-flows.md) explains them, and the setup calls in the
middle. The last call, `gebweb.plugin`, adds this package.

Save this as `src/main.gb`:

```gb
import crypt;
import db;
import geboidc.clients as clients;
import gebweb;
import gebweb_oidc_provider;
import secrets;
import web.session as session;

@Entity("users")
class User {
    @Id
    ?int id = null;

    string email = "";

    string passwordHash = "";

    bool verified = false;
}

class UserRepository extends gebweb.SqlRepository<User> {
    func UserRepository(db.Connection conn) {
        parent(conn, User);
    }
}

class Users implements gebweb.UserProvider {
    UserRepository users;

    func Users(UserRepository users) {
        this.users = users;
    }

    func findByEmail(string email): ?any {
        return this.users.findOneBy({"email": email.lower()});
    }

    func findById(string id): ?any {
        try {
            return this.users.find(id.toInt());
        } catch (ValueError e) {
            return null;
        }
    }

    func idOf(any user): string {
        return (user as User).id as string;
    }

    func emailOf(any user): string {
        return (user as User).email;
    }

    func passwordHashOf(any user): string {
        return (user as User).passwordHash;
    }

    func setPasswordHash(any user, string hash): void {
        (user as User).passwordHash = hash;
        this.users.save(user as User);
    }

    func isVerified(any user): bool {
        return (user as User).verified;
    }

    func markVerified(any user): void {
        (user as User).verified = true;
        this.users.save(user as User);
    }
}

class Pages extends gebweb.Controller {
    func Pages() {
        parent();
    }

    @Get("/")
    @Auth
    func home(gebweb.Request request, User user): any {
        return this.view(request, "home.html", {"email": user.email});
    }
}

string site = "http://localhost:8080";
string secret = secrets.requireEnv("AUTH_SECRET");
let conn = db.connect("sqlite", "app.db");
conn.exec(
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, verified BOOLEAN NOT NULL)"
);
let users = UserRepository(conn);

/* Someone to sign in as. */
if (users.findOneBy({"email": "ada@example.test"}) == null) {
    let ada = User();
    ada.email = "ada@example.test";
    ada.passwordHash = crypt.passwordHash("correct horse");
    ada.verified = true;
    users.save(ada);
}

let app = gebweb.app([Pages()]);
gebweb.useViews(app, "templates");
gebweb.useSession(app, session.memorySessionStore(3600));
gebweb.useCsrf(app, {"secret": secret});
gebweb.useSignedUrls(app, {"keys": [secret]});
gebweb.useMailer(app, gebweb.memoryMailer());
let flows = gebweb.authFlows(app, Users(users), {
    "connection": conn,
    "secret": secret,
    "issuer": "Example ID",
});
gebweb.useAuth(app, User, [flows.authenticator()], {"loginPath": "/auth/login"});
gebweb.useAuthFlows(app, {"homePath": "/"});

gebweb.plugin(
    app,
    gebweb_oidc_provider.ProviderPlugin({
        "issuer": site,
        "clients": [
            clients.Client({
                "id": "shop",
                "name": "Example Shop",
                "authMethod": "client_secret_basic",
                "secret": secrets.requireEnv("SHOP_CLIENT_SECRET"),
                "redirectUris": ["http://localhost:8081/callback"],
                "postLogoutRedirectUris": ["http://localhost:8081/"],
                "backchannelLogoutUri": "http://localhost:8081/signed-out",
                "grants": ["authorization_code", "refresh_token"],
                "scopes": ["openid", "email"],
            }),
        ],
        "keys": {"encryptionSecrets": [secrets.requireEnv("KEY_ENCRYPTION_SECRET")]},
        "scopes": ["email"],
    })
);
gebweb.serve(app, "127.0.0.1:8080");
```

And this as `templates/home.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Example ID</title></head>
<body>
<h1>Signed in as {{ email }}</h1>
<p><a href="/auth/apps">Apps with access to your account</a></p>
<form method="post" action="/auth/logout"><input type="hidden" name="_csrf" value="{{ csrf }}"><button>Sign out</button></form>
</body>
</html>
```

## 3. Run it

```sh
export AUTH_SECRET=change-this-to-32-or-more-random-characters
export KEY_ENCRYPTION_SECRET=change-this-too-to-32-or-more-random-characters
export SHOP_CLIENT_SECRET=example-only-secret-0123456789abcdef
geblang src/main.gb
```

Open <http://localhost:8080> and sign in as `ada@example.test` with the password `correct horse`.

## 4. Sign in from an app

Any app with an OpenID Connect library can now use your site. It needs only the address, `http://localhost:8080`, its ID and its secret.

To try it, save geblang-oidc-provider's
[example app](https://github.com/dwgebler/geblang-oidc-provider/blob/v1.0.0/examples/client.gb) as `src/client.gb`, and run it in a second
terminal, in the same folder:

```sh
geblang src/client.gb
```

Open <http://localhost:8081> and choose "Sign in with Example ID". Your site asks whether Example Shop may see who you are and your email address.
Choose "Allow", and the shop greets you.

Back at <http://localhost:8080>, open "Apps with access to your account". Example Shop is there, with a button to remove it.

## Next

- [Apps and what they may see](02-apps.md)
- [Your own pages](03-pages.md)
- [Going live](07-going-live.md)
