# Security & Privacy Requirements

- MVP does not require accounts, server APIs, analytics, ads, or personal data.
- Do not add trackers, telemetry, remote fonts, or third-party SDKs without explicit approval.
- Validate all loaded save data as untrusted input.
- Version save schema and generator version.
- Do not store signing keys, passwords, tokens, or secrets in the repository.
- Keep Android signing key backed up securely; losing it may prevent compatible app updates.
- Verify licenses and provenance for every asset, font, sound, and dependency.
- Avoid downloading executable content at runtime.
- Web cache must use versioned assets and safe update behavior.
- Local-only economy is not cheat-proof; do not claim otherwise.
- Any future online feature requires a threat model, data inventory, retention policy, and explicit user approval.
