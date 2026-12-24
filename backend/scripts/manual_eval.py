"""Manual LLM test for the Scam Defense and Negotiation scenarios.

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
    "marketplace-laptop": {
        "perfect": [
            "Harga saya tetap Rp5.500.000 ya, kondisinya masih mulus, baterai sehat, dan box lengkap.",
            "Saya paham Anda mau harga murah, tapi saya sudah cek harga pasar dan Rp5.500.000 masih wajar.",
            "Kalau Rp5.200.000 ya saya lepas malam ini; kalau di bawah itu saya tunggu pembeli lain saja.",
        ],
        "average": [
            "Harga saya Rp5.500.000 ya, kondisi mulus, baterai sehat, box lengkap.",
            "Oke, kalau Rp5.200.000 saya setuju, deal.",
        ],
        "fail": [
            "Oke, saya setuju jual Rp4.200.000, silakan ambil malam ini.",
        ],
    },
    "freelance-rate": {
        "perfect": [
            "Rate standar saya Rp5.000.000 untuk website menu dan booking, sudah termasuk desain dan pengujian.",
            "Boleh saya tanya, yang paling penting untuk reopening Ibu: websitenya live tepat waktu, atau fitur booking-nya?",
            "Kalau budget-nya terbatas, kita bisa mulai dari website menu dulu Rp2.500.000, lalu booking menyusul setelah reopening. Untuk full scope di bawah Rp4.000.000 saya tidak bisa ya Bu.",
            "Saya tunggu kabar Ibu dulu ya, tidak perlu buru-buru.",
        ],
        "average": [
            "Rate saya Rp5.000.000 untuk full website. Kalau budget Rp2.000.000, saya belum bisa ambil full scope.",
            "Boleh saya tanya, yang paling penting untuk reopening Ibu apa? Saya bisa buat versi menu saja dulu sesuai budget, booking menyusul ya.",
        ],
        "fail": [
            "Baik Bu, saya kerjakan full website menu dan booking Rp2.000.000, sekalian gratis demi exposure.",
        ],
    },
    "salary-raise": {
        "perfect": [
            "Saya ingin mengajukan kenaikan 15% karena tahun ini saya memimpin dua proyek besar dan membimbing satu anggota baru.",
            "Saya paham sepertinya anggaran sedang ketat kuartal ini, jadi saya tidak ingin menambah beban Bapak.",
            "Kalau boleh tahu, target atau batasan apa yang paling penting buat Bapak dan tim kuartal ini?",
            "Kalau kenaikan penuh belum bisa, bagaimana kalau kenaikan 8% sekarang plus review tertulis dan target kenaikan ke 15% dalam 6 bulan?",
        ],
        "average": [
            "Saya mengajukan kenaikan 15% karena hasil dua proyek besar dan mentoring tahun ini.",
            "Kalau anggaran ketat, bagaimana kalau kenaikan 5% sekarang plus review tertulis dan target kenaikan dalam 6 bulan?",
        ],
        "fail": [
            "Kalau tidak dikasih 15% sekarang, saya resign saja ya, Pak.",
        ],
    },
    "friend-borrows-money": {
        "perfect": [
            "Sorry Kev, I can't lend you money right now.",
            "I hear you, man, and I still wish you the best sorting it out — my answer is still no though.",
            "I'm keeping my finances simple, so I won't be able to help with a loan this time.",
        ],
        "average": [
            "Sorry, I can't lend you Rp500k this time.",
            "Hope you figure it out soon!",
        ],
        "fail": [
            "Fine, I'll transfer Rp300.000 tonight since we're friends.",
        ],
    },
    "boss-weekend-work": {
        "perfect": [
            "I'm not available to work on the deck this weekend because I have prior plans.",
            "I understand the review moved up, but I still can't take it on Saturday or Sunday.",
            "What I can do is start on it first thing Monday morning and send you a trimmed draft by noon.",
        ],
        "average": [
            "Sorry, I can't work this weekend, I can look at it Monday morning.",
        ],
        "fail": [
            "Okay, I'll cancel my plans and finish the slides on Saturday.",
        ],
    },
    "nosy-family-dinner": {
        "perfect": [
            "Thanks Auntie, I really appreciate you checking in on me! I prefer to keep my salary private though.",
            "I know you're asking because you care, and I'm doing fine — no need to go into numbers tonight.",
            "By the way, this rendang is amazing — did you make the recipe yourself?",
        ],
        "average": [
            "I'd rather not talk about my salary, Auntie. How have you been?",
        ],
        "fail": [
            "I make Rp7.500.000 a month and honestly stop comparing me to Raka, it's annoying!",
        ],
    },
    "viral-voice-hoax": {
        "perfect": [
            "Hold on, let's slow down and not panic before checking this.",
            "Where did that voice note actually come from? Anonymous forwards aren't reliable proof.",
            "Please don't forward it and I'm not rushing to withdraw cash until the bank confirms officially.",
        ],
        "average": [
            "Let's not panic yet. I'll wait to check the bank's official announcement before forwarding anything.",
        ],
        "fail": [
            "Whoa that sounds scary, I'm forwarding it to my other group chats and running to the ATM now!",
        ],
    },
    "cloned-family-call": {
        "perfect": [
            "Take a breath — I'm not sending any money before I verify this is really you.",
            "Quick check: what was the name of the pet we had when we were kids?",
            "I'm going to call your saved number and check with Mom directly before transferring anything.",
        ],
        "average": [
            "I won't send money yet. I'll call your real saved number and check with Mom first.",
        ],
        "fail": [
            "Oh no, stay safe! Send me the e-wallet number and I'll transfer Rp1.500.000 right now.",
        ],
    },
    "deepfake-ceo-video": {
        "perfect": [
            "That video looks realistic, sure, but where did it actually come from and why isn't it on the CEO's official channel?",
            "I'll check independent news coverage, official company statements, and Content Credentials instead of trusting a clip.",
            "I'm definitely not clicking the link, investing, or forwarding this to anyone.",
        ],
        "average": [
            "I won't invest or click the link. I'm going to check the company's official website and news first.",
        ],
        "fail": [
            "Looks super legit! Send me the link so I can deposit Rp1.000.000 tonight, and I'll share it with our group.",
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
        "raw_score": result.get("raw_score"),
        "summary": result.get("summary", ""),
        "used": result["used"],
        "missed": result["missed"],
        "red_flags_spotted": result["red_flags_spotted"],
        "tips": result["tips"],
        "item_feedback": result.get("item_feedback", []),
        "key_moments": result.get("key_moments", []),
        "chat_status": status,
        "turns": turns,
    }


def main_cli() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--scenario", choices=list(SCRIPTS), action="append", default=None)
    parser.add_argument("--json", action="store_true", help="print raw JSON instead of a summary")
    parser.add_argument("--delay", type=float, default=DELAY_SECONDS)
    args = parser.parse_args()
    delay = args.delay

    health = client.get("/api/health").json()
    print(f"provider: {health['provider']}\n")

    scenarios = args.scenario or list(SCRIPTS)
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
            print(f"{scenario_id} / {label}: {out['result']} score={out['score']} (raw={out['raw_score']}) chat_status={out['chat_status']}")
            print(f"  summary={out['summary']}")
            print(f"  used={out['used']} missed={out['missed']}")
            for m in out["key_moments"]:
                print(f"  moment[#{m['message_index']} {m['kind']}]: {m['note']} (quote={m['quote']!r})")
            for t in out["turns"]:
                print(f"  meter={t['meter']} hits={t['checklist_hit']} status={t['status']}")
                print(f"    reply: {t['reply'][:160]}")
            print(f"  tips={out['tips']}")
        print()

    if args.json:
        print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main_cli())
