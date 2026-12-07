#!/usr/bin/env python3
"""assets/data/okullar.json -> assets/data/okullar/{il}.json

Formlar tüm Türkiye yerine yalnız seçilen ilin okul listesini indirir.
import_site_data.sh tarafından çalıştırılır; yalnızca standart kütüphane.
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "assets" / "data"


def main():
    source = DATA / "okullar.json"
    if not source.exists():
        print("okullar.json yok; bölme atlandı.")
        return
    provinces = json.loads(source.read_text(encoding="utf-8"))["iller"]
    target = DATA / "okullar"
    target.mkdir(exist_ok=True)
    for old in target.glob("*.json"):
        old.unlink()
    for code, node in provinces.items():
        districts = {
            k: {"kurumlar": [{"ad": s["ad"]} for s in d.get("kurumlar", []) if s.get("ad")]}
            for k, d in node.get("ilceler", {}).items()
        }
        (target / f"{code}.json").write_text(
            json.dumps({"ilceler": districts}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
    source.unlink()
    print(f"okullar.json -> okullar/ ({len(provinces)} il)")


if __name__ == "__main__":
    main()
