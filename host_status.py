"""Read-only host metrics. Never interpolate a user request into a command."""
import os
import platform
import re
import shutil
import subprocess
import threading
import time
from pathlib import Path

from agent import ERRORS, MODEL, Ollama


def parse_top(text):
    # macOS top's first sample covers boot-to-now. Only use the second.
    samples = re.findall(r'CPU usage:.*?([\d.]+)% idle', text)
    memory = re.findall(r'PhysMem:\s*([\d.]+)([KMGT]) used', text)
    cpu = round(100 - float(samples[-1]), 1) if len(samples) >= 2 else None
    used = None
    if memory:
        amount, unit = memory[-1]
        used = round(float(amount) * 1024 ** ('KMGT'.index(unit) - 2), 2)
    return cpu, used


def read_mac():
    def run(*args):
        return subprocess.check_output(args, timeout=4, text=True, stderr=subprocess.DEVNULL,
                                       env={**os.environ, 'LC_ALL': 'C'})
    total = cpu = used = None
    try:
        total = round(int(run('/usr/sbin/sysctl', '-n', 'hw.memsize')) / 2**30, 1)
        cpu, used = parse_top(run('/usr/bin/top', '-l', '2', '-s', '1', '-n', '0'))
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    return cpu, used, total


class HostStatus:
    def __init__(self):
        self.lock = threading.Lock()
        self.last = None
        self.client = Ollama(timeout=2)

    def snapshot(self):
        with self.lock:
            if self.last and time.monotonic() - self.last[0] < 5:
                return self.last[1]
            mac = platform.system() == 'Darwin'
            cpu, used, total = read_mac() if mac else (None, None, None)
            try:
                free = round(shutil.disk_usage(Path.home()).free / 2**30, 1)
            except OSError:
                free = None
            online = installed = loaded = None
            try:
                tags = self.client.request('/api/tags')['models']
                installed = any(m['name'] == MODEL for m in tags)
                online = True
                running = self.client.request('/api/ps')['models']
                loaded = any(m['name'] == MODEL for m in running)
            except ERRORS:
                if online is None:
                    online = False
            result = dict(system='macOS' if mac else platform.system(), cpu=cpu,
                          used_gib=used, total_gib=total, free_gib=free, model=MODEL,
                          online=online, installed=installed, loaded=loaded,
                          sampled_at=int(time.time()))
            self.last = time.monotonic(), result
            return result
