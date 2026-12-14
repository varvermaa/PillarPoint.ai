import io
import unittest

from capped import MAX_BYTES, read_capped


class ReadCappedTests(unittest.TestCase):
    def test_small_file_is_returned_whole(self):
        self.assertEqual(read_capped(io.BytesIO(b"hello"), 100), b"hello")

    def test_empty_stream_returns_empty_bytes(self):
        self.assertEqual(read_capped(io.BytesIO(b""), 100), b"")

    def test_exactly_at_the_limit_is_allowed(self):
        self.assertEqual(len(read_capped(io.BytesIO(b"a" * 100), 100)), 100)

    def test_one_byte_over_the_limit_is_rejected(self):
        with self.assertRaises(ValueError):
            read_capped(io.BytesIO(b"a" * 101), 100)

    def test_limit_works_across_several_chunks(self):
        with self.assertRaises(ValueError):
            read_capped(io.BytesIO(b"a" * 1000), 100, chunk_size=7)

    def test_stops_reading_early_instead_of_loading_everything(self):
        stream = io.BytesIO(b"a" * 1000)
        with self.assertRaises(ValueError):
            read_capped(stream, 100, chunk_size=10)
        self.assertLess(stream.tell(), 1000)

    def test_default_limit_is_10_mb(self):
        self.assertEqual(MAX_BYTES, 10 * 1024 * 1024)


if __name__ == "__main__":
    unittest.main()
