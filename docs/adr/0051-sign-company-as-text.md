# 0051: Sign the gift-card company as text

- **Status:** Accepted
- **Date:** 2026-12-15
- **Supersedes:** None
- **Superseded by:** None

## Context

Withdrawal checks are signed with Solidity types guessed from each value. A
string that parses as a number is typed `uint256`, so a company named `"123"`
or a blank company is signed as a number.

## Decision

Gift-card and voucher withdrawals sign `company` with the fixed type `string`.
Every other value keeps its guessed type, because amounts, network ids,
voucher ids and times are numbers and receivers and tokens are addresses.

## Consequences

A numeric or blank company signs the same way as any other company. The server
must verify gift-card and voucher checks with `string` for `company`; confirm
this before release.
