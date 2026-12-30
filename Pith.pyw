"""Start Pith: serve this folder on this computer only (if it isn't already) and open the app window.

Pith is a static web app, so the server just hands out its files. It keeps running in the
background after you close the window (it uses almost nothing), and the next launch reuses it.
Your data lives in the browser (Edge), not in this folder.
"""
import ctypes
import functools
import http.server
import os
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORT = int(os.environ.get("PITH_PORT", "5206"))
URL = f"http://localhost:{PORT}/"          # keep one address: the browser keeps data per address
CHECK = f"http://127.0.0.1:{PORT}/manifest.webmanifest"


def status():
    """'pith' if Pith is already being served, 'other' if something else has the port, None if free."""
    try:
        with urllib.request.urlopen(CHECK, timeout=1) as r:
            return "pith" if b"Pith" in r.read(4096) else "other"
    except urllib.error.HTTPError:
        return "other"
    except OSError:
        return None


def open_window():
    for edge in (r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"):
        if os.path.exists(edge):
            subprocess.Popen([edge, f"--app={URL}", "--profile-directory=Default", "--window-size=1100,780"])  # Edge keeps data per profile, so always use the same one
            return
    webbrowser.open(URL)


def say(msg):
    ctypes.windll.user32.MessageBoxW(None, msg, "Pith", 0x40)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html",
        ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # always check for a newer file; the service worker handles offline
        super().end_headers()

    def log_message(self, *args):  # pythonw has no console to write to
        pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 64  # a page asks for many files at once; the usual 5 turns some away and the window stays blank


if __name__ == "__main__":
    s = status()
    if s == "pith":
        open_window()
        sys.exit(0)
    if s == "other":
        say(f"Something else on this computer is using port {PORT}, so Pith can't start.\n\nClose that program and try again.")
        sys.exit(1)
    try:
        server = Server(("127.0.0.1", PORT), functools.partial(Handler, directory=str(HERE)))
    except OSError as e:
        say(f"Pith couldn't start its local server on port {PORT}.\n\n{e}")
        sys.exit(1)

    def later():
        for _ in range(50):
            if status() == "pith":
                break
            time.sleep(0.1)
        open_window()
    threading.Thread(target=later, daemon=True).start()
    server.serve_forever()
