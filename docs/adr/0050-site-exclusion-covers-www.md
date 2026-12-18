# 0050: Site exclusion covers the www subdomain only

- **Status:** Accepted
- **Date:** 2026-12-15
- **Supersedes:** None
- **Superseded by:** None

## Context

An excluded site is stored as `*://host/*` and matched against the exact host,
so excluding `example.com` still collects `www.example.com`. The Data page
promises that Swash ignores an excluded site.

## Decision

Excluding a host also excludes the same host with or without a leading `www.`.
Other subdomains are not covered; the member adds each one separately. Matching
uses the parsed hostname, not a string wildcard, so lookalike hosts never match.

## Consequences

Typing `example.com` or `www.example.com` excludes both. `mail.example.com`
needs its own entry. Stored filters keep their format, so no migration is needed.
