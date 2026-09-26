"""Replace Japanese-contaminated strings in the English (en) translation block."""
from __future__ import annotations

import re
from pathlib import Path

path = Path(__file__).resolve().parents[1] / "src" / "lib" / "translations.ts"
text = path.read_text(encoding="utf-8")

pat = re.compile(r"const (en|ar|es|fr|de|pt|hi|zh|ja|ru|mk): Record<string, string> = \{", re.M)
starts = [(m.group(1), m.end()) for m in pat.finditer(text)]
blocks: dict[str, dict[str, str]] = {}
spans: dict[str, tuple[int, int]] = {}

for i, (name, start) in enumerate(starts):
    j = start
    depth = 1
    while j < len(text) and depth:
        ch = text[j]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
        j += 1
    body = text[start : j - 1]
    spans[name] = (start, j - 1)
    kv: dict[str, str] = {}
    for m in re.finditer(r"'([^']+)':\s*'((?:\\'|[^'])*)'", body):
        kv[m.group(1)] = m.group(2).replace("\\'", "'")
    blocks[name] = kv
    print(f"{name}: {len(kv)} keys")

jp = re.compile(r"[\u3040-\u30ff\u4e00-\u9fff]")
en = blocks["en"]
donors = ["de", "fr", "es", "pt", "hi", "ru", "zh", "ar", "mk"]
replacements: dict[str, str] = {}
misses: list[str] = []

for k, v in list(en.items()):
    if not jp.search(v):
        continue
    replacement = None
    for d in donors:
        cand = blocks.get(d, {}).get(k)
        if cand and not jp.search(cand) and re.search(r"[A-Za-z]", cand):
            replacement = cand
            break
    if replacement:
        replacements[k] = replacement
        print(f"FIX {k} -> {replacement[:70]}")
    else:
        misses.append(k)
        print(f"MISS {k}")

# Manual English fallbacks for known user/audit keys if donor missing
MANUAL = {
    "users.title": "User Management",
    "users.subtitle": "Manage team members, roles, and access permissions",
    "users.totalUsers": "Total Users",
    "users.active": "Active",
    "users.admins": "Admins",
    "users.searchPlaceholder": "Search by name or email…",
    "users.allRoles": "All Roles",
    "users.inviteUser": "Invite User",
    "users.invite": "Invite",
    "users.inviteTitle": "Invite Team Member",
    "users.fullName": "Full Name",
    "users.emailAddress": "Email Address",
    "users.role": "Role",
    "users.inviteNote": "An invitation email with a secure setup link will be sent to this address. The user will set their own password.",
    "users.cancel": "Cancel",
    "users.creating": "Creating…",
    "users.nameRequired": "Name is required",
    "users.emailRequired": "Email is required",
    "users.failedCreate": "Failed to create user",
    "users.networkError": "Network error, please try again",
    "users.resend": "Resend",
    "users.deactivate": "Deactivate",
    "users.reactivate": "Reactivate",
    "users.activeStatus": "Active",
    "users.inactiveStatus": "Inactive",
    "users.you": "You",
    "users.never": "Never",
    "users.showingOf": "Showing {count} of {total} users",
    "users.noFound": "No users found",
    "users.loading": "Loading users…",
    "users.accessRestricted": "Access restricted",
    "users.accessRestrictedDesc": "User management requires an administrator. Contact your organisation owner.",
    "users.colUser": "User",
    "users.colRole": "Role",
    "users.colStatus": "Status",
    "users.colLastLogin": "Last login",
    "users.colActions": "Actions",
    "users.lastLogin": "Last login:",
    "users.inviteResent": "Invite resent to {email}",
    "users.failedResend": "Failed to resend invite",
    "auditLog.title": "Audit Log",
    "auditLog.subtitle": "Track user actions and security events across the workspace",
    "auditLog.totalEvents": "Total events",
    "auditLog.roleChanges": "Role changes",
    "auditLog.logins": "Logins (this page)",
    "auditLog.searchPlaceholder": "Search by user or action…",
    "auditLog.allActions": "All actions",
    "auditLog.colUser": "User",
    "auditLog.colAction": "Action",
    "auditLog.colDetails": "Details",
    "auditLog.colTime": "Time",
    "auditLog.loading": "Loading logs…",
    "auditLog.noEvents": "No events found",
    "auditLog.totalEventsLabel": "{total} events total",
    "auditLog.page": "Page {page} / {pages}",
    "auditLog.accessRestricted": "Access restricted",
    "auditLog.accessRestrictedDesc": "Audit logs are available to administrators only.",
    "auditLog.via": "via",
    "auditLog.roleArrow": "Role:",
}

for k, v in MANUAL.items():
    if k in en and jp.search(en[k]):
        replacements[k] = v

print(f"\nApplying {len(replacements)} replacements; {len(misses)} misses remaining")


def esc(s: str) -> str:
    return s.replace("\\", "\\\\").replace("'", "\\'")


# Rewrite en body key-by-key for contaminated entries only (preserve formatting via regex on full text)
start, end = spans["en"]
en_body = text[start:end]
new_body = en_body
for k, new_val in replacements.items():
    # Replace only within en body: 'key': 'old'
    pattern = re.compile(rf"('{re.escape(k)}'\s*:\s*)'((?:\\'|[^'])*)'")

    def _sub(m: re.Match[str], nv: str = new_val) -> str:
        return f"{m.group(1)}'{esc(nv)}'"

    new_body2, n = pattern.subn(_sub, new_body, count=1)
    if n != 1:
        print(f"WARN could not rewrite {k}")
    new_body = new_body2

path.write_text(text[:start] + new_body + text[end:], encoding="utf-8")

# Verify
verify = path.read_text(encoding="utf-8")
en_start = verify.find("const en: Record<string, string> = {")
en_end = verify.find("const ar: Record<string, string> = {")
en_slice = verify[en_start:en_end]
remaining = [
    (i + 1, line)
    for i, line in enumerate(en_slice.splitlines())
    if jp.search(line)
]
print(f"Japanese lines remaining in en: {len(remaining)}")
for n, line in remaining[:30]:
    print(f"  still: {line.strip()[:100]}")
