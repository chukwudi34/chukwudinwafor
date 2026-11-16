---
title: "Laravel Sanctum vs. Passport: Picking an API Auth Strategy"
date: 2026-10-20
excerpt: "A quick field guide to choosing between Sanctum and Passport when you're building the auth layer for a new Laravel API — and the questions that actually decide it."
tags: [Laravel, Backend, APIs]
---

Every new Laravel API project hits the same fork in the road early on: **Sanctum or Passport?** The official docs explain what each one does, but not always which one fits your actual situation. Here's the short version.

## Use Sanctum when...

- You control both the API and the client (a Vue/React SPA, a mobile app you also built, or server-to-server tokens for internal services).
- You want simple, revocable API tokens without implementing a full OAuth2 server.
- You need SPA session authentication (cookie-based, CSRF-protected) alongside token auth for mobile/third-party access.

Setup is close to zero-config:

```php
// routes/api.php
Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});
```

```php
// Issuing a token
$token = $user->createToken('mobile-app')->plainTextToken;
```

For most internal tools, admin dashboards, and client-owned mobile apps, this is the right default — it's what I reach for unless there's a specific reason not to.

## Use Passport when...

- **Third parties** need to access your API on behalf of a user, and you need a real OAuth2 flow (authorization codes, scopes, token refresh) — think "Login with [Your Platform]" for external integrators.
- You need fine-grained **scopes** per client application, not just per user.
- You're exposing a public API that other companies will build against, not just your own front end.

```php
Route::get('/user', function () {
    //
})->middleware('auth:api');
```

Passport brings the full OAuth2 server (`league/oauth2-server` under the hood), which means more moving parts: client credentials, token refresh flows, scope management. It's the right tool when you genuinely need it, and overkill when you don't.

## The question that decides it

Ask: *"Will a third party I don't control ever need to request access to a user's data through my API?"*

- **No** → Sanctum. Simpler, faster to ship, easy to reason about.
- **Yes** → Passport. You need real OAuth2 semantics, not a lighter substitute.

For the invoicing/billing API I built most recently, the answer was no — a single client application I controlled — so Sanctum was the right call, paired with role-based middleware to separate client and admin access on top of it.
