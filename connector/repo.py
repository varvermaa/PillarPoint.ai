import re

# Accepts "github.com/owner/repo" with an optional scheme, ".git" suffix and trailing slash, and nothing else:
# no other host, no plain http, no credentials, no port, no query, no branch paths.
# re.ASCII matters: without it, case-insensitive matching lets look-alike letters such as the Kelvin sign pass as "k".
REPO_PATTERN = re.compile(
    r"(?:https://)?github\.com/([A-Za-z0-9][A-Za-z0-9-]{0,38})/([A-Za-z0-9._-]{1,100}?)(?:\.git)?/?",
    re.IGNORECASE | re.ASCII,
)


def parse_repo(text):
    """Return "owner/repo" for a public GitHub address, or raise ValueError with a safe message."""
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Enter a GitHub repository URL.")
    text = text.strip()
    if text.lower().startswith("http:"):
        raise ValueError("Use a secure link (https), not http.")
    # fullmatch, not match: a "$" at the end would still accept a trailing newline plus junk.
    m = REPO_PATTERN.fullmatch(text)
    # A repo name made only of dots would point at a parent folder.
    if not m or set(m.group(2)) == {"."}:
        raise ValueError("Only public GitHub repositories are supported, like github.com/owner/repo.")
    return m.group(1) + "/" + m.group(2)
