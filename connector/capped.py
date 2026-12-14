MAX_BYTES = 10 * 1024 * 1024  # the product limit: 10 MB


def read_capped(stream, max_bytes=MAX_BYTES, chunk_size=64 * 1024):
    """Read a file-like stream in chunks. Return the bytes, or raise ValueError once more than max_bytes arrive."""
    data = bytearray()
    while True:
        chunk = stream.read(chunk_size)
        # An empty chunk means the stream has ended.
        if not chunk:
            break
        data.extend(chunk)
        # Stop as soon as the limit is passed, so a huge file is never fully downloaded.
        if len(data) > max_bytes:
            raise ValueError("too large")
    return bytes(data)
