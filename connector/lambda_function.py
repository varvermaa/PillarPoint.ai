import json
import os
import time
import urllib.error
import urllib.request

from capped import MAX_BYTES, read_capped
from repo import parse_repo

MAX_REQUEST_CHARS = 2000


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    # Refuse redirects: the download must come from the one host we built the address for.
    def redirect_request(self, *args, **kwargs):
        return None


def fetch_archive(url):
    opener = urllib.request.build_opener(_NoRedirect)
    request = urllib.request.Request(url, headers={"User-Agent": "pillarpoint-connector"})
    return opener.open(request, timeout=10)


def reply(status, payload):
    headers = {"Content-Type": "application/json", "Vary": "Origin"}
    # Only the product's own site may call this from a browser; never "*".
    origin = os.environ.get("ALLOWED_ORIGIN")
    if origin:
        headers["Access-Control-Allow-Origin"] = origin
    return {"statusCode": status, "headers": headers, "body": json.dumps(payload)}


def lambda_handler(event, context, fetch=fetch_archive, s3=None):
    # --- 1. Read and validate the request. Nothing is fetched until the address is clean. ---
    raw = (event or {}).get("body") or ""
    hint = {"error": 'Send a JSON body like {"repo": "github.com/owner/repo"}.'}
    if not isinstance(raw, str) or len(raw) > MAX_REQUEST_CHARS:
        return reply(400, hint)
    try:
        body = json.loads(raw)
    except ValueError:
        return reply(400, hint)
    if not isinstance(body, dict):
        return reply(400, hint)
    try:
        repo_path = parse_repo(body.get("repo"))
    except ValueError as err:
        return reply(400, {"error": str(err)})

    # --- 2. Download the archive, never more than the cap. The address is built here, not taken from the caller. ---
    url = "https://codeload.github.com/" + repo_path + "/tar.gz/HEAD"
    try:
        response = fetch(url)
        try:
            declared = response.headers.get("Content-Length")
            if declared and declared.isdigit() and int(declared) > MAX_BYTES:
                return reply(413, {"error": "The repository is larger than 10 MB."})
            data = read_capped(response)
        finally:
            response.close()
    except ValueError:
        return reply(413, {"error": "The repository is larger than 10 MB."})
    except urllib.error.HTTPError as err:
        if err.code in (301, 302, 303, 307, 308, 404):
            return reply(404, {"error": "Repository not found, moved, or not public."})
        return reply(502, {"error": "GitHub could not be reached. Try again later."})
    except OSError:
        return reply(502, {"error": "GitHub could not be reached. Try again later."})

    # --- 3. Store the archive as is. It is never unpacked here, so a hostile archive cannot write elsewhere. ---
    key = "github/" + repo_path + "/" + time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()) + ".tar.gz"
    try:
        if s3 is None:
            import boto3

            s3 = boto3.client("s3")
        s3.put_object(
            Bucket=os.environ["BUCKET_NAME"],
            Key=key,
            Body=data,
            ContentType="application/gzip",
            ServerSideEncryption="AES256",
        )
    except Exception as err:
        # Log the type only: error text from AWS can include bucket and account details.
        print("save failed:", type(err).__name__)
        return reply(500, {"error": "Could not save the file."})
    return reply(200, {"ok": True, "repo": repo_path, "bytes": len(data)})
