"""Đọc từng câu trong tệp JSON thành WAV 24 kHz. `thu.ts` gọi qua uv; không chạy tay."""
import json
import re
import sys

import numpy as np
import soundfile as sf
import soxr
from vieneu import Vieneu

RATE = 24000
# Nhịp đọc hợp lẽ, chữ cái mỗi giây. Ra ngoài khoảng này thường là đọc thiếu hay lảm nhảm thêm.
SLOW, FAST, USUAL = 7, 19, 12
TAKES = 4

sys.stdout.reconfigure(encoding="utf-8")
with open(sys.argv[1], encoding="utf-8") as f:
    jobs = json.load(f)
engine = Vieneu()


def take(job):
    sound = np.asarray(engine.infer(job["text"], voice=job["voice"]), dtype=np.float32).reshape(-1)
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    if len(loud) == 0:
        return sound, 0.0
    seconds = (loud[-1] - loud[0]) / 48000
    letters = len(re.sub(r"\[.*?\]|[^\w]", "", job["text"]))
    return sound, letters / max(seconds, 0.1)


for i, job in enumerate(jobs):
    best, pace = take(job)
    low = SLOW / 2 if "[" in job["text"] else SLOW
    for _ in range(TAKES - 1):
        if low <= pace <= FAST:
            break
        again, other = take(job)
        if abs(other - USUAL) < abs(pace - USUAL):
            best, pace = again, other
    sf.write(job["wav"], soxr.resample(best, 48000, RATE), RATE, subtype="PCM_16")
    print(json.dumps({"i": i, "pace": round(pace, 1), "odd": not low <= pace <= FAST}), flush=True)
