"""Serves a stand-in for x.com that runs the real extension code.

    python3 preview/serve.py        then open http://localhost:4173/home

Add #hour=22.5 to the address to see the room at another time of day.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        found = super().translate_path(path)
        # Anything that isn't a file is an X address, so show the stand-in.
        return found if Path(found).is_file() else str(ROOT / "preview" / "index.html")

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 4173), Handler).serve_forever()
