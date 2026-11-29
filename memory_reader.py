"""Read-only live RAM telemetry reader for Elden Ring (Windows).

Opens `eldenring.exe` strictly with `PROCESS_QUERY_INFORMATION | PROCESS_VM_READ`
so it can never write to process memory or modify save files. If the game is
closed, access is denied, or AOB patterns do not match, it stays idle and the
tracker falls back seamlessly to `.co2`/`.sl2` save coordinates.
"""

from __future__ import annotations

import argparse
import ctypes
import ctypes.wintypes as w
import json
import math
import re
import struct
import sys
import threading
import time
import zlib
from typing import Any

# AOB signatures loading global singletons via `mov reg, [rip + disp32]`.
SIGS = {
    "CSMenuManImp": "48 8B 0D ?? ?? ?? ?? 48 8B 49 08 E8 ?? ?? ?? ?? 48 8B D0 48 8B CE E8",
    "GameDataMan": "48 8B 05 ?? ?? ?? ?? 48 85 C0 74 05 48 8B 40 58 C3 C3",
}
VMF_SIGS = (
    ("44 89 7C 24 28 4C 8B 25 ?? ?? ?? ?? 4D 85 E4", 5, 7, 3),
    ("48 8B 3D ?? ?? ?? ?? 48 85 FF ?? ?? 32 C0 E9", 0, 7, 3),
)
EVENT_FLAGS_SIZE = 0x1BF99F
_ZERO_EF = b"\x00" * EVENT_FLAGS_SIZE

# CSMenuManImp -> +0x80 -> +(0x250 or 0x248) -> +0x24 => struct Location { int32 mapId; float px; float py; int32 underground; float oriDeg; }
LOCATION_OFFSETS = (0x250, 0x248)
# GameDataMan -> +0x08 (PlayerGameData*) -> (level u32, runes u32)
PLAYER_RUNES_OFFSETS = ((0x68, 0x6C), (0x60, 0x64), (0x6C, 0x70))

MASTER_PX = 10496.0
PROCESS_QUERY_INFORMATION = 0x0400
PROCESS_VM_READ = 0x0010
TH32CS_SNAPPROCESS = 0x00000002
TH32CS_SNAPMODULE = 0x00000008
TH32CS_SNAPMODULE32 = 0x00000010
MAX_PATH = 260


class ProcessNotFound(RuntimeError):
    """Raised when `eldenring.exe` is unavailable or cannot be opened."""


def is_admin() -> bool:
    if sys.platform != "win32":
        return False
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


if sys.platform == "win32":
    _k32 = ctypes.WinDLL("kernel32", use_last_error=True)

    class _MODULEENTRY32(ctypes.Structure):
        _fields_ = [
            ("dwSize", w.DWORD),
            ("th32ModuleID", w.DWORD),
            ("th32ProcessID", w.DWORD),
            ("GlblcntUsage", w.DWORD),
            ("ProccntUsage", w.DWORD),
            ("modBaseAddr", ctypes.POINTER(ctypes.c_byte)),
            ("modBaseSize", w.DWORD),
            ("hModule", w.HMODULE),
            ("szModule", ctypes.c_char * 256),
            ("szExePath", ctypes.c_char * MAX_PATH),
        ]

    class _PROCESSENTRY32(ctypes.Structure):
        _fields_ = [
            ("dwSize", w.DWORD),
            ("cntUsage", w.DWORD),
            ("th32ProcessID", w.DWORD),
            ("th32DefaultHeapID", ctypes.POINTER(ctypes.c_ulong)),
            ("th32ModuleID", w.DWORD),
            ("cntThreads", w.DWORD),
            ("th32ParentProcessID", w.DWORD),
            ("pcPriClassBase", ctypes.c_long),
            ("dwFlags", w.DWORD),
            ("szExeFile", ctypes.c_char * MAX_PATH),
        ]

    _k32.OpenProcess.restype = w.HANDLE
    _k32.OpenProcess.argtypes = [w.DWORD, w.BOOL, w.DWORD]
    _k32.ReadProcessMemory.argtypes = [
        w.HANDLE,
        w.LPCVOID,
        w.LPVOID,
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_size_t),
    ]
    _k32.ReadProcessMemory.restype = w.BOOL
    _k32.CreateToolhelp32Snapshot.restype = w.HANDLE
    _k32.CreateToolhelp32Snapshot.argtypes = [w.DWORD, w.DWORD]
    _k32.CloseHandle.argtypes = [w.HANDLE]
else:
    _k32 = None


def _pattern_to_regex(pattern: str) -> bytes:
    parts = []
    for tok in pattern.split():
        if tok in ("??", "?"):
            parts.append(b".")
        else:
            parts.append(re.escape(bytes([int(tok, 16)])))
    return b"".join(parts)


def find_pid(exe_name: str = "eldenring.exe") -> int | None:
    if sys.platform != "win32" or _k32 is None:
        return None
    snap = _k32.CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0)
    if snap == -1 or snap == w.HANDLE(-1).value:
        return None
    try:
        entry = _PROCESSENTRY32()
        entry.dwSize = ctypes.sizeof(entry)
        if not _k32.Process32First(snap, ctypes.byref(entry)):
            return None
        target = exe_name.lower()
        while True:
            name = entry.szExeFile.decode("latin1", errors="ignore").lower()
            if name == target:
                return int(entry.th32ProcessID)
            if not _k32.Process32Next(snap, ctypes.byref(entry)):
                return None
    finally:
        _k32.CloseHandle(snap)


class ReadOnlyProcess:
    """Minimal read-only Win32 process handle wrapper."""

    def __init__(self, exe_name: str = "eldenring.exe", pid: int | None = None) -> None:
        if sys.platform != "win32" or _k32 is None:
            raise ProcessNotFound("Чтение памяти поддерживается только на Windows")
        self.exe_name = exe_name
        self.pid = pid or find_pid(exe_name)
        if not self.pid:
            raise ProcessNotFound(f"{exe_name} не запущен")
        self.handle = _k32.OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, False, self.pid)
        if not self.handle:
            err = ctypes.get_last_error()
            hint = " (запустите трекер от имени администратора)" if err == 5 else ""
            raise ProcessNotFound(f"Нет доступа к {exe_name} (PID {self.pid}, ошибка {err}){hint}")
        try:
            self.base, self.size = self._module_info(exe_name)
        except Exception:
            self.close()
            raise

    def _module_info(self, exe_name: str) -> tuple[int, int]:
        assert _k32 is not None
        snap = _k32.CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, self.pid)
        if snap == -1 or snap == w.HANDLE(-1).value:
            raise ProcessNotFound("Не удалось получить список модулей процесса")
        try:
            mod = _MODULEENTRY32()
            mod.dwSize = ctypes.sizeof(mod)
            if not _k32.Module32First(snap, ctypes.byref(mod)):
                raise ProcessNotFound("Module32First завершился ошибкой")
            target = exe_name.lower()
            while True:
                name = mod.szModule.decode("latin1", errors="ignore").lower()
                if name == target:
                    base_val = ctypes.cast(mod.modBaseAddr, ctypes.c_void_p).value or 0
                    return int(base_val), int(mod.modBaseSize)
                if not _k32.Module32Next(snap, ctypes.byref(mod)):
                    raise ProcessNotFound(f"Модуль {exe_name} не найден")
        finally:
            _k32.CloseHandle(snap)

    def read(self, addr: int, size: int) -> bytes | None:
        if not addr or not self.handle or _k32 is None or size <= 0:
            return None
        buf = ctypes.create_string_buffer(size)
        got = ctypes.c_size_t(0)
        ok = _k32.ReadProcessMemory(
            self.handle,
            ctypes.c_void_p(addr),
            buf,
            size,
            ctypes.byref(got),
        )
        if not ok or got.value != size:
            return None
        return buf.raw

    def u64(self, addr: int) -> int | None:
        b = self.read(addr, 8)
        return struct.unpack("<Q", b)[0] if b else None

    def i32(self, addr: int) -> int | None:
        b = self.read(addr, 4)
        return struct.unpack("<i", b)[0] if b else None

    def chain(self, base_ptr_addr: int, offsets: list[int] | tuple[int, ...]) -> int | None:
        addr = self.u64(base_ptr_addr)
        if not addr:
            return None
        for off in offsets[:-1]:
            addr = self.u64(addr + off)
            if not addr:
                return None
        return addr + offsets[-1]

    def scan(self, pattern: str) -> int | None:
        rx = re.compile(_pattern_to_regex(pattern), re.DOTALL)
        chunk_sz = 2 << 20
        sub_sz = 64 << 10
        overlap = 64
        pos = 0
        while pos < self.size:
            n = min(chunk_sz, self.size - pos)
            data = self.read(self.base + pos, n)
            if data:
                m = rx.search(data)
                if m:
                    return self.base + pos + m.start()
            else:
                sub_pos = 0
                while sub_pos < n:
                    sn = min(sub_sz, n - sub_pos)
                    sdata = self.read(self.base + pos + sub_pos, sn)
                    if sdata:
                        m = rx.search(sdata)
                        if m:
                            return self.base + pos + sub_pos + m.start()
                    sub_pos += sn - overlap if sn == sub_sz else sn
            pos += n - overlap if n == chunk_sz else n
        return None

    def resolve_rip(self, instr_addr: int | None, instr_len: int = 7, rel_at: int = 3) -> int | None:
        if not instr_addr:
            return None
        rel = self.i32(instr_addr + rel_at)
        if rel is None:
            return None
        return instr_addr + instr_len + rel

    def close(self) -> None:
        if self.handle and _k32 is not None:
            _k32.CloseHandle(self.handle)
            self.handle = None


class LiveReader:
    """Resolves CSMenuManImp & GameDataMan once on attach and samples live position + runes."""

    def __init__(self) -> None:
        self.proc: ReadOnlyProcess | None = None
        self.menu_addr: int | None = None
        self.game_data_addr: int | None = None
        self.vmf_addr: int | None = None
        self.loc_off: int | None = None
        self.pg_offsets: tuple[int, int] | None = None
        self.addrs: dict[str, int | None] = {}

    def attach(self) -> None:
        self.detach()
        proc = ReadOnlyProcess("eldenring.exe")
        try:
            for name, sig in SIGS.items():
                hit = proc.scan(sig)
                self.addrs[name] = proc.resolve_rip(hit) if hit else None
            vmf_resolved = None
            for pat, inst_off, inst_len, rel_at in VMF_SIGS:
                hit = proc.scan(pat)
                if hit:
                    vmf_resolved = proc.resolve_rip(hit + inst_off, instr_len=inst_len, rel_at=rel_at)
                    if vmf_resolved:
                        break
            self.addrs["CSFD4VirtualMemoryFlag"] = vmf_resolved
            self.menu_addr = self.addrs.get("CSMenuManImp")
            self.game_data_addr = self.addrs.get("GameDataMan")
            self.vmf_addr = vmf_resolved
            if not self.menu_addr:
                raise RuntimeError("Сигнатура CSMenuManImp не найдена (возможно, обновился билд игры)")
            self.proc = proc
        except Exception:
            proc.close()
            raise

    def detach(self) -> None:
        if self.proc:
            self.proc.close()
            self.proc = None
        self.menu_addr = None
        self.game_data_addr = None
        self.vmf_addr = None
        self.loc_off = None
        self.pg_offsets = None
        self.addrs = {}

    def read_event_flags(self) -> bytes | None:
        """Read persistent EventFlags buffer directly from CSFD4VirtualMemoryFlag in RAM."""
        if not self.proc or not self.vmf_addr:
            return None
        vmf = self.proc.u64(self.vmf_addr)
        if not vmf:
            return None
        hdr = self.proc.read(vmf + 0x1C, 20)
        if not hdr or len(hdr) < 20:
            return None
        divisor, block_size, _pad, buf_ptr = struct.unpack("<iiIQ", hdr)
        if divisor != 1000 or block_size != 125 or buf_ptr <= 0x10000:
            return None
        raw = self.proc.read(buf_ptr, EVENT_FLAGS_SIZE)
        if not raw or len(raw) != EVENT_FLAGS_SIZE or raw == _ZERO_EF:
            return None
        return raw

    def _read_location_at(self, loc_off: int) -> tuple[int, float, float, int, float] | None:
        if not self.proc or not self.menu_addr:
            return None
        addr = self.proc.chain(self.menu_addr, (0x80, loc_off, 0x24))
        if not addr:
            return None
        raw = self.proc.read(addr, 20)
        if not raw:
            return None
        map_id, px, py, underground, ori = struct.unpack("<iffif", raw)
        if map_id not in (0, 10):
            return None
        if not (math.isfinite(px) and math.isfinite(py) and math.isfinite(ori)):
            return None
        if not (0.0 < px <= MASTER_PX and 0.0 < py <= MASTER_PX):
            return None
        return map_id, px, py, underground, ori

    def _read_runes(self) -> tuple[int | None, int | None]:
        if not self.proc or not self.game_data_addr:
            return None, None
        pg_base = self.proc.u64(self.game_data_addr)
        if not pg_base:
            return None, None
        pg_ptr = self.proc.u64(pg_base + 0x08)
        if not pg_ptr:
            return None, None

        candidates = (self.pg_offsets,) if self.pg_offsets else PLAYER_RUNES_OFFSETS
        for lvl_off, rune_off in candidates:
            lvl_b = self.proc.read(pg_ptr + lvl_off, 4)
            runes_b = self.proc.read(pg_ptr + rune_off, 4)
            if not lvl_b or not runes_b:
                continue
            lvl = struct.unpack("<I", lvl_b)[0]
            runes = struct.unpack("<I", runes_b)[0]
            if 1 <= lvl <= 713 and runes <= 999_999_999:
                if self.pg_offsets is None:
                    self.pg_offsets = (lvl_off, rune_off)
                return lvl, runes
        return None, None

    def sample(self) -> dict[str, Any] | None:
        got = None
        if self.loc_off is not None:
            got = self._read_location_at(self.loc_off)
        else:
            for off in LOCATION_OFFSETS:
                got = self._read_location_at(off)
                if got:
                    self.loc_off = off
                    break
        if not got:
            return None
        map_id, px, py, underground, ori = got
        undr = bool(underground & 1)
        if map_id == 10:
            master = "M10"
        elif undr:
            master = "M01"
        else:
            master = "M00"
        lvl, runes = self._read_runes()
        out: dict[str, Any] = {
            "px": round(px, 1),
            "py": round(py, 1),
            "master": master,
            "angle": round(ori, 1),
            "map_id": map_id,
            "underground": undr,
        }
        if runes is not None:
            out["runes"] = int(runes)
        if lvl is not None:
            out["level"] = int(lvl)
        return out


class LiveMemoryManager:
    """Thread-safe 20 Hz RAM poller that exposes state for `/api/live-pos` and `/api/live-status`."""

    def __init__(self, hz: int = 20) -> None:
        self.hz = max(1, min(60, hz))
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._cond = threading.Condition(self._lock)
        self._seq = 0
        self._ef_seq = 0
        self._ef_crc: int | None = None
        self._ef_bytes: bytes | None = None
        self._state: dict[str, Any] = {
            "live": False,
            "status": "idle",
            "detail": None,
            "pid": None,
            "admin": is_admin(),
            "ram_flags": False,
            "pos": None,
        }
        self._thread: threading.Thread | None = None

    def get_live_event_flags(self) -> tuple[int, bytes | None]:
        """Return (ef_seq, event_flags_bytes) when in-game, else (ef_seq, None)."""
        with self._lock:
            return self._ef_seq, self._ef_bytes

    def _update_event_flags(self, raw: bytes | None) -> None:
        with self._lock:
            if raw is None:
                if self._ef_bytes is not None:
                    self._ef_bytes = None
                    self._ef_crc = None
                    self._ef_seq += 1
                return
            crc = zlib.crc32(raw)
            if crc != self._ef_crc or self._ef_bytes != raw:
                self._ef_bytes = raw
                self._ef_crc = crc
                self._ef_seq += 1

    def start(self) -> None:
        if sys.platform != "win32":
            self._set_status(live=False, status="unsupported", detail="Только Windows")
            return
        if self._thread and self._thread.is_alive():
            return
        self._thread = threading.Thread(target=self._loop, name="LiveMemoryPoller", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        with self._lock:
            self._cond.notify_all()

    def snapshot(self) -> tuple[int, dict[str, Any]]:
        with self._lock:
            return self._seq, dict(self._state)

    def wait_for_change(self, last_seq: int, timeout: float = 15.0) -> tuple[int, dict[str, Any]]:
        with self._lock:
            if self._seq == last_seq and not self._stop.is_set():
                self._cond.wait(timeout=timeout)
            return self._seq, dict(self._state)

    def _set_status(
        self,
        *,
        live: bool,
        status: str,
        detail: str | None = None,
        pid: int | None = None,
        pos: dict[str, Any] | None = None,
        ram_flags: bool | None = None,
    ) -> None:
        with self._lock:
            next_state = {
                "live": live,
                "status": status,
                "detail": detail,
                "pid": pid,
                "admin": is_admin(),
                "ram_flags": (self._ef_bytes is not None) if ram_flags is None else ram_flags,
                "pos": pos,
            }
            if next_state != self._state:
                self._state = next_state
                self._seq += 1
                self._cond.notify_all()

    def _loop(self) -> None:
        reader = LiveReader()
        interval = 1.0 / self.hz
        ef_every = max(1, self.hz // 2)  # ~0.5s EventFlags check
        tick = 0
        last_key: tuple[Any, ...] | None = None
        try:
            while not self._stop.is_set():
                try:
                    if reader.proc is None:
                        reader.attach()
                        assert reader.proc is not None
                        last_key = None
                        tick = 0
                        self._update_event_flags(None)
                        self._set_status(
                            live=False,
                            status="attached",
                            detail=f"PID {reader.proc.pid}",
                            pid=reader.proc.pid,
                            pos=None,
                            ram_flags=False,
                        )
                    sample = reader.sample()
                    if sample:
                        if tick % ef_every == 0:
                            ef_raw = reader.read_event_flags()
                            if ef_raw is not None:
                                self._update_event_flags(ef_raw)
                        tick += 1
                        has_ef = self._ef_bytes is not None
                        key = (
                            sample["px"],
                            sample["py"],
                            sample["angle"],
                            sample["master"],
                            sample.get("runes"),
                            has_ef,
                        )
                        if key != last_key:
                            last_key = key
                            self._set_status(
                                live=True,
                                status="live",
                                detail=f"PID {reader.proc.pid}",
                                pid=reader.proc.pid,
                                pos=sample,
                                ram_flags=has_ef,
                            )
                    elif last_key is not None:
                        # Player in loading screen / title menu
                        last_key = None
                        tick = 0
                        self._update_event_flags(None)
                        self._set_status(
                            live=False,
                            status="loading",
                            detail="В меню или загрузка",
                            pid=reader.proc.pid if reader.proc else None,
                            pos=None,
                            ram_flags=False,
                        )
                    time.sleep(interval)
                except ProcessNotFound as exc:
                    reader.detach()
                    last_key = None
                    tick = 0
                    self._update_event_flags(None)
                    self._set_status(live=False, status="waiting", detail=str(exc), pid=None, pos=None, ram_flags=False)
                    self._stop.wait(2.5)
                except Exception as exc:
                    reader.detach()
                    last_key = None
                    tick = 0
                    self._update_event_flags(None)
                    self._set_status(
                        live=False,
                        status="error",
                        detail=f"{type(exc).__name__}: {exc}",
                        pid=None,
                        pos=None,
                        ram_flags=False,
                    )
                    self._stop.wait(3.0)
        finally:
            reader.detach()


def run_probe(seconds: float = 5.0) -> int:
    print(f"admin: {is_admin()} | platform: {sys.platform}")
    reader = LiveReader()
    t0 = time.monotonic()
    try:
        reader.attach()
        assert reader.proc is not None
        print(
            f"attached: eldenring.exe PID={reader.proc.pid}, "
            f"base=0x{reader.proc.base:X}, size={reader.proc.size / 1e6:.1f} MB "
            f"(scan {time.monotonic() - t0:.2f}s)"
        )
        for name, addr in reader.addrs.items():
            print(f"  {name:<14} = {'0x%X' % addr if addr else 'NOT FOUND'}")

        if reader.game_data_addr:
            pg = reader.proc.u64(reader.game_data_addr)
            pg_ptr = reader.proc.u64(pg + 0x08) if pg else None
            if pg_ptr:
                print("  PlayerGameData candidate (level, runes) pairs:")
                for off_l, off_r in PLAYER_RUNES_OFFSETS:
                    lb = reader.proc.read(pg_ptr + off_l, 4)
                    rb = reader.proc.read(pg_ptr + off_r, 4)
                    if lb and rb:
                        lv = struct.unpack("<I", lb)[0]
                        rv = struct.unpack("<I", rb)[0]
                        print(f"    +0x{off_l:02X}/+0x{off_r:02X}: level={lv}, runes={rv}")

        deadline = time.monotonic() + seconds
        printed = 0
        while time.monotonic() < deadline and printed < 15:
            loc = reader.sample()
            if loc:
                print("  sample:", json.dumps(loc, ensure_ascii=False))
                printed += 1
            time.sleep(0.25)
        if printed == 0:
            print("  attached, no active world coordinates yet (main menu or loading screen).")
        return 0
    except ProcessNotFound as exc:
        print(f"waiting: {exc}")
        return 0
    except Exception as exc:
        print(f"error: {type(exc).__name__}: {exc}")
        return 1
    finally:
        reader.detach()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Read-only Elden Ring live RAM probe")
    parser.add_argument("--probe", action="store_true", help="Run a one-shot diagnostic probe")
    parser.add_argument("--seconds", type=float, default=5.0, help="Probe sampling duration")
    args = parser.parse_args()
    raise SystemExit(run_probe(seconds=args.seconds))
