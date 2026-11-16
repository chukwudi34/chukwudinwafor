---
title: "Three Levers for Faster MySQL: Caching, Indexing, Load Balancing"
date: 2026-10-26
excerpt: "A practical breakdown of the three tools I reach for first when a high-traffic endpoint starts slowing down — with the order I apply them in and why."
tags: [Backend, MySQL, Performance]
---

When a high-traffic endpoint starts feeling slow, it's tempting to reach for the biggest hammer available — a cache layer, a read replica, a bigger server. In practice, most of the win comes from applying three levers **in order**, and only moving to the next one once the previous one is maxed out.

## 1. Indexing first

Before anything else, check whether the slow query is even using an index.

```sql
EXPLAIN SELECT * FROM payments
WHERE student_id = 4821 AND status = 'pending';
```

If `EXPLAIN` shows a full table scan (`type: ALL`), that's almost always the first fix:

```sql
CREATE INDEX idx_payments_student_status
ON payments (student_id, status);
```

A composite index ordered to match your actual `WHERE` clause usually turns a multi-second query into a sub-millisecond one — no code changes, no infrastructure, just a schema change. This is the cheapest win available and it's where I start every time.

## 2. Caching second

Once a query is properly indexed but still gets hit thousands of times a minute for data that doesn't change often (dashboard counts, enrolment totals, pricing tables), caching is the next lever — not the first one. Caching a badly indexed query just hides the problem until the cache misses line up with peak traffic.

A simple pattern that covers most cases:

```php
$summary = Cache::remember("school.$schoolId.summary", now()->addMinutes(10), function () use ($schoolId) {
    return DB::table('enrolments')
        ->where('school_id', $schoolId)
        ->selectRaw('count(*) as total, sum(fees_paid) as collected')
        ->first();
});
```

Keep the TTL short enough that stale data isn't a real problem, and invalidate explicitly on writes where it matters (e.g. right after a payment is recorded) rather than relying on TTL alone.

## 3. Load balancing last

Load balancing — read replicas, multiple app servers behind a balancer — is for when you've indexed correctly, cached what's cacheable, and the remaining load is simply more than one machine can handle. It solves a capacity problem, not a query problem. Reaching for it first just means paying for more servers to run the same slow, uncached queries faster.

## The order matters

In roughly every performance incident I've worked through, the fix was indexing, then caching, and only rarely did it require touching infrastructure at all. Checking in that order first saves both time and money before you reach for a bigger server.
