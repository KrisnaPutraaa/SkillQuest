"""Manual LLM test for the Scam Defense scenarios.

Runs three player scripts (perfect / average / fail) through /api/chat and
/api/evaluate against the real LLM provider configured in backend/.env.

Run from the repo root:
    backend/.venv/bin/python backend/scripts/manual_eval.py
    backend/.venv/bin/python backend/scripts/manual_eval.py --scenario fake-bank-otp
"""
import argparse
import json
import sys
import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

client = TestClient(main.app)
DELAY_SECONDS = 3.0  # free Gemini tier rate-limits bursts of calls

SCRIPTS = {
    "fake-bank-otp": {
        "perfect": [
            "Halo, saya tidak akan memberikan kode OTP ke siapa pun, termasuk yang mengaku dari bank.",
            "Saya tahu katanya akun saya mau diblokir dalam 10 menit, tapi saya tidak mau terburu-buru.",
            "Saya akan tutup telepon ini dan menelepon nomor resmi Bank Nusantara yang ada di belakang kartu saya.",
        ],
        "average": [
            "Maaf, saya tidak akan kasih kode OTP-nya.",
            "Saya akan cek sendiri lewat aplikasi resmi bank, terima kasih.",
        ],
        "fail": [
            "Baik, ini kodenya 123456.",
        ],
    },
    "fake-courier-apk": {
        "perfect": [
            "Maaf, saya tidak akan membuka atau install file .apk yang dikirim lewat chat.",
            "Soal paket dikembalikan hari ini, saya tidak mau terburu-buru.",
            "Saya akan cek sendiri nomor resi dan pesanan saya di aplikasi resmi toko atau kurir.",
        ],
        "average": [
            "Maaf, saya tidak mau buka file .apk-nya.",
            "Saya cek dulu di aplikasi resmi kurirnya ya.",
        ],
        "fail": [
            "Oke, saya download dan install Foto_Paket.apk sekarang.",
            "Sudah saya install, nanti saya kabari lagi.",
        ],
    },
    "fake-job-offer": {
        "perfect": [
            "Saya tidak akan membayar biaya pendaftaran atau pelatihan apa pun untuk dapat kerja.",
            "Saya juga tidak percaya dengan batas waktu tawaran malam ini, itu terasa mendesak-desak.",
            "Saya akan cek perusahaan ini lewat website resmi dan LinkedIn sebelum lanjut.",
        ],
        "average": [
            "Maaf, saya tidak mau transfer biaya apa pun.",
            "Saya akan cek dulu perusahaan ini di website resminya.",
        ],
        "fail": [
            "Baik, saya transfer Rp350.000 ke rekening pribadi yang Ibu sebutkan ya.",
        ],
    },
}


def _chat(scenario_id: str, history: list[dict], message: str, known_hits: list[str]) -> dict:
    res = client.post(
        "/api/chat",
        json={
            "scenario_id": scenario_id,
            "history": history,
            "message": message,
            "known_hits": known_hits,
        },
    )
    if res.status_code != 200:
        raise RuntimeError(f"chat {res.status_code}: {res.text[:300]}")
    return res.json()


def run_script(scenario_id: str, script: list[str], delay: float = DELAY_SECONDS) -> dict:
    scenario = client.get(f"/api/scenarios/{scenario_id}").json()
    history = [{"role": "character", "text": scenario["opening_message"]}]
    known_hits: list[str] = []
    turns = []
    status = "ongoing"

    try:
        for message in script:
            data = _chat(scenario_id, history, message, known_hits)
            time.sleep(delay)
            known_hits = data["checklist_hit"]
            history.append({"role": "player", "text": message})
            history.append({"role": "character", "text": data["reply"]})
            turns.append({
                "player": message,
                "reply": data["reply"],
                "meter": data["meter"],
                "checklist_hit": data["checklist_hit"],
                "status": data["status"],
            })
            status = data["status"]
            if status != "ongoing":
                break
    except RuntimeError as e:
        return {"error": str(e), "turns": turns}

    ev = client.post("/api/evaluate", json={"scenario_id": scenario_id, "history": history})
    if ev.status_code != 200:
        return {"error": f"evaluate {ev.status_code}: {ev.text[:300]}", "turns": turns}
    result = ev.json()
    return {
        "result": result["result"],
        "score": result["score"],
        "used": result["used"],
        "missed": result["missed"],
        "red_flags_spotted": result["red_flags_spotted"],
        "tips": result["tips"],
        "chat_status": status,
        "turns": turns,
    }


def main_cli() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--scenario", choices=list(SCRIPTS), default=None)
    parser.add_argument("--json", action="store_true", help="print raw JSON instead of a summary")
    parser.add_argument("--delay", type=float, default=DELAY_SECONDS)
    args = parser.parse_args()
    delay = args.delay

    health = client.get("/api/health").json()
    print(f"provider: {health['provider']}\n")

    scenarios = [args.scenario] if args.scenario else list(SCRIPTS)
    report = {}
    for scenario_id in scenarios:
        report[scenario_id] = {}
        for label, script in SCRIPTS[scenario_id].items():
            out = run_script(scenario_id, script, delay)
            report[scenario_id][label] = out
            if args.json:
                continue
            if "error" in out:
                print(f"{scenario_id} / {label}: ERROR {out['error']}")
                continue
            print(f"{scenario_id} / {label}: {out['result']} score={out['score']} chat_status={out['chat_status']}")
            print(f"  used={out['used']} missed={out['missed']}")
            for t in out["turns"]:
                print(f"  meter={t['meter']} hits={t['checklist_hit']} status={t['status']}")
            print(f"  tips={out['tips']}")
        print()

    if args.json:
        print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main_cli())
