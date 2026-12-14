import io
import json
import os
import unittest
import urllib.error
from unittest import mock

import lambda_function as lf
from capped import MAX_BYTES


class FakeResponse(io.BytesIO):
    def __init__(self, data, content_length=None):
        super().__init__(data)
        self.headers = {} if content_length is None else {"Content-Length": str(content_length)}


class FakeS3:
    def __init__(self):
        self.calls = []

    def put_object(self, **kwargs):
        self.calls.append(kwargs)


def event(repo):
    return {"body": json.dumps({"repo": repo})}


def body_of(result):
    return json.loads(result["body"])


ENV = {"BUCKET_NAME": "test-bucket", "ALLOWED_ORIGIN": "https://example.test"}


class HandlerTests(unittest.TestCase):
    def setUp(self):
        patcher = mock.patch.dict(os.environ, ENV)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.s3 = FakeS3()

    def call(self, ev, fetch):
        return lf.lambda_handler(ev, None, fetch=fetch, s3=self.s3)

    def test_good_repo_is_saved_whole_and_unpacked_never(self):
        seen = []
        def fetch(url):
            seen.append(url)
            return FakeResponse(b"archive-bytes")
        result = self.call(event("https://github.com/octocat/Hello-World.git"), fetch)
        self.assertEqual(result["statusCode"], 200)
        self.assertEqual(seen, ["https://codeload.github.com/octocat/Hello-World/tar.gz/HEAD"])
        put = self.s3.calls[0]
        self.assertEqual(put["Bucket"], "test-bucket")
        self.assertTrue(put["Key"].startswith("github/octocat/Hello-World/"))
        self.assertEqual(put["Body"], b"archive-bytes")
        self.assertEqual(put["ServerSideEncryption"], "AES256")

    def test_bad_addresses_never_reach_github_or_s3(self):
        def fetch(url):
            raise AssertionError("must not fetch")
        for repo in ("https://evil.com/a/b", "github.com/a", "http://github.com/a/b", None, 5, "169.254.169.254"):
            result = self.call(event(repo), fetch)
            self.assertEqual(result["statusCode"], 400, repr(repo))
        self.assertEqual(self.s3.calls, [])

    def test_bad_request_bodies_are_rejected(self):
        def fetch(url):
            raise AssertionError("must not fetch")
        for ev in ({}, {"body": None}, {"body": "not json"}, {"body": "[1,2]"}, {"body": "x" * 5000}, {"body": 7}, None):
            self.assertEqual(self.call(ev, fetch)["statusCode"], 400, repr(ev))

    def test_declared_size_over_limit_is_rejected_without_reading(self):
        class Boom(FakeResponse):
            def read(self, *a):
                raise AssertionError("must not read")
        result = self.call(event("github.com/a/b"), lambda url: Boom(b"", MAX_BYTES + 1))
        self.assertEqual(result["statusCode"], 413)
        self.assertEqual(self.s3.calls, [])

    def test_streamed_size_over_limit_is_rejected_when_no_size_is_declared(self):
        result = self.call(event("github.com/a/b"), lambda url: FakeResponse(b"a" * (MAX_BYTES + 1)))
        self.assertEqual(result["statusCode"], 413)
        self.assertEqual(self.s3.calls, [])

    def test_exactly_at_the_limit_is_saved(self):
        result = self.call(event("github.com/a/b"), lambda url: FakeResponse(b"a" * MAX_BYTES))
        self.assertEqual(result["statusCode"], 200)
        self.assertEqual(body_of(result)["bytes"], MAX_BYTES)

    def test_missing_private_or_moved_repos_give_404(self):
        for code in (404, 301, 302):
            def fetch(url, code=code):
                raise urllib.error.HTTPError(url, code, "x", {}, io.BytesIO())
            self.assertEqual(self.call(event("github.com/a/b"), fetch)["statusCode"], 404, code)

    def test_github_down_or_timeout_gives_502_without_details(self):
        for exc in (urllib.error.HTTPError("u", 500, "x", {}, io.BytesIO()), urllib.error.URLError("secret detail"), TimeoutError("secret detail")):
            def fetch(url, exc=exc):
                raise exc
            result = self.call(event("github.com/a/b"), fetch)
            self.assertEqual(result["statusCode"], 502)
            self.assertNotIn("secret", result["body"])

    def test_save_failure_gives_500_without_details(self):
        class Broken:
            def put_object(self, **kwargs):
                raise RuntimeError("account 123456789012 bucket secret-name")
        result = lf.lambda_handler(event("github.com/a/b"), None, fetch=lambda url: FakeResponse(b"x"), s3=Broken())
        self.assertEqual(result["statusCode"], 500)
        self.assertNotIn("123456789012", result["body"])

    def test_cors_allows_only_the_configured_origin(self):
        result = self.call(event("github.com/a/b"), lambda url: FakeResponse(b"x"))
        self.assertEqual(result["headers"]["Access-Control-Allow-Origin"], "https://example.test")
        with mock.patch.dict(os.environ, {"ALLOWED_ORIGIN": ""}):
            result = self.call(event("github.com/a/b"), lambda url: FakeResponse(b"x"))
        self.assertNotIn("Access-Control-Allow-Origin", result["headers"])

    def test_redirects_are_refused(self):
        self.assertIsNone(lf._NoRedirect().redirect_request(None, None, 301, "x", {}, "https://evil.test"))


if __name__ == "__main__":
    unittest.main()
