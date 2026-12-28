# Your own pages

The built-in pages are plain. To replace one, name your template in `views`:

```gb
"views": {"consent": "consent.html", "apps": "apps.html"},
```

| View | Gets | Form |
|---|---|---|
| `consent` | `clientName`, `clientHost`, `clientId`, `unverified`, `permissions`, `scopes`, `resource`, `returnTo`, `email`, `request` | `POST /oauth2/consent` with `request`, `decision` |
| `device` | `code`, `error` | `POST /device` with `user_code` |
| `deviceConfirm` | `code`, `clientName`, `permissions`, `scopes`, `resource`, `email` | `POST /device/answer` with `user_code`, `decision` |
| `logout` | `request` | `POST /oauth2/logout/confirm` with `request`, `decision` |
| `apps` | `apps`, each with `clientId`, `name`, `permissions`, `scopes`, `resource`, `since` | `POST /auth/apps/remove` with `client_id` |
| `message` | `message` | none |

Every page also gets `title` and `csrf`. Forms must include the hidden `_csrf` field, and send `decision` as `allow` or `deny`.

## A consent page

```html
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>{{ title }}</title></head>
<body>
<h1>Let {{ clientName }} in?</h1>
{% if clientHost %}<p>This app comes from <b>{{ clientHost }}</b> ({{ clientId }}). It is not registered with us.</p>{% endif %}
{% if unverified %}<p><b>The access goes to a program on your computer.</b> Continue only if you just started it yourself.</p>{% endif %}
<p>It will be able to:</p>
<ul>{% for permission in permissions %}<li>{{ permission }}</li>{% endfor %}</ul>
{% if resource %}<p>At {{ resource }}</p>{% endif %}
<p>You are signed in as {{ email }}. Next, you go to {{ returnTo }}.</p>
<form method="post" action="/oauth2/consent">
  <input type="hidden" name="_csrf" value="{{ csrf }}">
  <input type="hidden" name="request" value="{{ request }}">
  <button name="decision" value="deny">Cancel</button>
  <button name="decision" value="allow">Allow</button>
</form>
</body>
</html>
```

These parts protect your users, so keep them:

- the app's name, `returnTo` and `email`;
- `clientHost` and `clientId` when they are not empty, because then the app chose its own name;
- the warning when `unverified` is true;
- on `deviceConfirm`, a warning not to approve a code that someone else sent.

## The login page

Users who are not signed in go to your login page and come back afterwards. That works for every sign-in that completes through
`gebweb.authFlows`, including passwords, two-factor codes, and the providers and passkeys of gebweb-auth. If your login page is not at
`/auth/login`, set `loginPath`.
