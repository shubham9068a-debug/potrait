import functools, http.server, os, webbrowser

folder = os.path.dirname(os.path.abspath(__file__))
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=folder)
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
url = f"http://127.0.0.1:{server.server_port}"
print("Website chal rahi hai:", url, "(band karne ke liye Ctrl+C)")
webbrowser.open(url)
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("Band ho gaya")
