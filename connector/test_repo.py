import unittest

from repo import parse_repo


class ParseRepoTests(unittest.TestCase):
    def test_accepts_the_usual_shapes(self):
        cases = {
            "github.com/octocat/hello-world": "octocat/hello-world",
            "https://github.com/octocat/Hello-World": "octocat/Hello-World",
            "https://github.com/octocat/hello.git": "octocat/hello",
            "https://github.com/octocat/hello/": "octocat/hello",
            "  github.com/a/b  ": "a/b",
            "GitHub.com/a/b": "a/b",
        }
        for text, expected in cases.items():
            self.assertEqual(parse_repo(text), expected, text)

    def test_rejects_other_hosts_tricks_and_extra_path(self):
        bad = [
            "",
            "   ",
            "http://github.com/a/b",
            "https://gitlab.com/a/b",
            "https://github.com.evil.com/a/b",
            "https://github.com@evil.com/a/b",
            "https://evil.com/github.com/a/b",
            "https://github.com:8080/a/b",
            "https://user:pass@github.com/a/b",
            "https://169.254.169.254/latest/meta-data",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "https://github.com/a",
            "https://github.com/a/b/tree/main",
            "https://github.com/a/b?x=1",
            "https://github.com/a/b#readme",
            "https://github.com/a/..",
            "https://github.com/-a/b",
            "https://github.com/" + "a" * 40 + "/b",
            "https://github.com/a/b c",
            "github.com/a/b\nhttps://evil.com",
            "github.com/a/b\n/extra",
            "https://github.com/\u212a/b",  # Kelvin sign looks like K
            "https://github.com/a/\u017f",  # long s looks like s
        ]
        for text in bad:
            with self.assertRaises(ValueError, msg=repr(text)):
                parse_repo(text)

    def test_non_text_input_is_rejected(self):
        for value in (None, 5, [], {}, b"github.com/a/b"):
            with self.assertRaises(ValueError, msg=repr(value)):
                parse_repo(value)

    def test_error_messages_are_plain_text(self):
        with self.assertRaises(ValueError) as caught:
            parse_repo("<script>")
        self.assertNotIn("<", str(caught.exception))


if __name__ == "__main__":
    unittest.main()
