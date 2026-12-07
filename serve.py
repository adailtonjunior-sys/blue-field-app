#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
BLUE Field App — servidor estático local.

Uso:
    python serve.py            # http://localhost:8000
    python serve.py 8080       # porta personalizada
    python serve.py 8080 0.0.0.0   # acessível na rede local (celular)

Sem dependências externas. Serve os arquivos do diretório atual com
Content-Type correto e Cache-Control desativado (para facilitar edição).
"""
import http.server
import os
import socket
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HOST = sys.argv[2] if len(sys.argv) > 2 else "127.0.0.1"

os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".ico": "image/x-icon",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Service-Worker-Allowed", "/")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stdout.write("  %s\n" % (fmt % args))


def local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    url = f"http://{'localhost' if HOST in ('127.0.0.1', '0.0.0.0') else HOST}:{PORT}"
    print()
    print("  BLUE Field App")
    print(f"  Servindo: {os.getcwd()}")
    print(f"  Computador: {url}")
    if HOST == "0.0.0.0":
        ip = local_ip()
        if ip:
            print(f"  Celular (mesma rede Wi-Fi): http://{ip}:{PORT}")
    else:
        print("  Para abrir no celular na mesma rede: python serve.py %d 0.0.0.0" % PORT)
    print("  Ctrl+C para parar.")
    print()
    with Server((HOST, PORT), Handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n  Servidor encerrado.")


if __name__ == "__main__":
    main()
