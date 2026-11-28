# Security policy

This project is a teaching demo, not a hardened service. The README lists what it does not protect.

## Reporting a problem

Open an issue titled "Security" with no technical details. The maintainer will reply with a private way to send them.

## Known limits

- `/secret` has no authentication.
- Keys are held in server memory and cleared on restart.
- `/register-key` has no rate limiting.
- Next.js 14.2 has open advisories that are fixed only in newer major versions.

Fixes for these are welcome as pull requests.
