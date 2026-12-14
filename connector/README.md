# Connector Lambda

The backend for the **Connections** screen's public GitHub import. It is a small AWS Lambda behind an API Gateway REST API. It checks the repository address, downloads the repository archive (never more than 10 MB) and stores it **as is** in a private S3 bucket. It never unpacks the archive.

```
page -> API Gateway (API key required, throttled, CORS limited to the published site) -> Lambda -> S3
```

| File | What it does |
| --- | --- |
| `lambda_function.py` | The handler: validate the request, download with a size cap, save to S3, reply with a plain-English error on failure. |
| `repo.py` | `parse_repo`: accepts only `github.com/owner/repo` (optional `https://`, `.git`, trailing slash). Same rule as the page, enforced again here because the page can be bypassed. |
| `capped.py` | `read_capped`: reads a download in chunks and stops the moment it passes 10 MB. |
| `test_*.py` | Unit tests. No network or AWS needed (downloads and S3 are faked). |

## Run the tests

```bash
cd connector
python3 -m unittest
```

Standard library only. `boto3` is imported only when a real save happens, and the Lambda runtime provides it.

## Deploy settings (no secrets live in this repo)

| Setting | Value |
| --- | --- |
| Runtime / handler | Python 3.13 / `lambda_function.lambda_handler` |
| Timeout / memory | 30 seconds / 256 MB |
| Environment | `BUCKET_NAME` (the private bucket) and `ALLOWED_ORIGIN` (the published site's address, never `*`) |
| Role | Trusted by the Lambda service only. Allows `s3:PutObject` on the `github/*` prefix of that one bucket, and writing its own logs. Nothing else. |
| Package | Zip of `lambda_function.py`, `capped.py` and `repo.py` only (no tests) |
| API | REST API, `POST /import-github` requires an API key; `OPTIONS` (browser preflight) must not. Usage plan: 1 request/second, burst 2, 100 per day. |
| Bucket | Block all public access. Raw imports under `github/` expire after 14 days. |

The API key is created by API Gateway and is typed into the page; it is never stored in the repo or in the page's code.

## Not here yet

The pandas summary of the imported files, the read-back route and the saved column mappings are designed but not built or deployed.
