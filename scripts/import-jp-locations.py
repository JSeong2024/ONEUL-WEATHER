"""Build Japanese administrative chunks from the Digital Agency ABR masters."""
import argparse
import csv
import datetime as dt
import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request
import zipfile

BASE = "https://data.address-br.digital.go.jp"
MIRROR = "https://gov-csv-export-public.s3.ap-northeast-1.amazonaws.com"
DATASETS = ("mt_pref", "mt_pref_pos", "mt_city", "mt_city_pos")
# Korean short names from JNTO's Korean destination and city guides.
PREF_KO = "홋카이도 아오모리 이와테 미야기 아키타 야마가타 후쿠시마 이바라키 도치기 군마 사이타마 지바 도쿄 가나가와 니가타 도야마 이시카와 후쿠이 야마나시 나가노 기후 시즈오카 아이치 미에 시가 교토 오사카 효고 나라 와카야마 돗토리 시마네 오카야마 히로시마 야마구치 도쿠시마 가가와 에히메 고치 후쿠오카 사가 나가사키 구마모토 오이타 미야자키 가고시마 오키나와".split()
CITY_KO = {"01100":"삿포로시","13104":"신주쿠구","26100":"교토시","27100":"오사카시","40130":"후쿠오카시","47201":"나하시"}
PREF_EN = {"01":"Hokkaido","13":"Tokyo","26":"Kyoto","27":"Osaka","40":"Fukuoka","47":"Okinawa"}
CITY_EN = {"01100":"Sapporo","13104":"Shinjuku","26100":"Kyoto","27100":"Osaka","40130":"Fukuoka","47201":"Naha"}

def load(kind, directory):
    filename = kind + "_all.csv.zip"
    if directory:
        data = (directory / filename).read_bytes()
        origin = BASE + "/" + kind + "/" + filename
    else:
        for host in (BASE, MIRROR):
            origin = host + "/" + kind + "/" + filename
            try:
                with urllib.request.urlopen(origin, timeout=40) as response:
                    data = response.read(8_000_001)
                if len(data) > 8_000_000:
                    raise ValueError("Unexpected archive size")
                break
            except Exception as exc:
                if host == MIRROR:
                    raise
                print("Retrying", kind, type(exc).__name__)
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        members = [n for n in archive.namelist() if n.lower().endswith(".csv") and not n.startswith("__MACOSX/")]
        if len(members) != 1:
            raise ValueError(f"{kind}: expected one CSV, got {members}")
        content = archive.read(members[0])
    for encoding in ("utf-8-sig", "cp932"):
        try:
            rows = list(csv.DictReader(io.StringIO(content.decode(encoding))))
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError("Unknown CSV encoding")
    if not rows or "lg_code" not in rows[0]:
        raise ValueError(f"{kind}: missing code")
    print("INPUT",kind,len(rows),hashlib.sha256(data).hexdigest(),origin)
    return rows, {"url":origin,"sha256":hashlib.sha256(data).hexdigest(),"rows":len(rows)}

def code(row):
    value = row["lg_code"].strip().zfill(6)
    if not re.fullmatch(r"[0-9]{6}", value):
        raise ValueError("Invalid government code " + value)
    digits = [int(n) for n in value]
    if (11-sum(d*w for d,w in zip(digits[:5], (6,5,4,3,2)))%11)%10 != digits[-1]:
        raise ValueError("Invalid check digit " + value)
    return value

def active(row, date):
    start, end = row.get("efct_date","").strip(), row.get("ablt_date","").strip()
    def norm(v):
        return v.replace("/","-")
    return (not start or norm(start)<=date) and (not end or norm(end)>date)

def positions(rows):
    out = {}
    for row in rows:
        key = code(row)
        if not row.get("rep_lat","").strip() or not row.get("rep_lon","").strip():
            continue
        srid = row.get("rep_srid","").strip().upper().replace("EPSG:","")
        if srid not in ("4326","4612","6668"):
            raise ValueError("Unsupported coordinate system " + srid)
        # JGD2000/JGD2011 geographic coordinates are compatible at this
        # weather-widget precision; no projected coordinate is accepted.
        lat, lon = round(float(row["rep_lat"]), 5), round(float(row["rep_lon"]), 5)
        if not (20 <= lat <= 46 and 122 <= lon <= 155):
            raise ValueError("Invalid Japanese representative point " + key)
        if key in out and out[key] != {"lat":lat,"lon":lon}:
            raise ValueError("Conflicting representative points " + key)
        out[key] = {"lat":lat,"lon":lon}
    return out

def make_node(key, level, local, english, korean, aliases, point, children):
    names = {"local":local}
    if english: names["en"] = english
    if korean: names["ko"] = korean
    # Japanese display uses the original name through the local fallback.
    return {"id":"JP:"+key[:5] if level!="prefecture" else "JP:"+key[:2],
            "level":level,"code":key,"names":names,
            "aliases":list(dict.fromkeys(a for a in aliases if a and a not in names.values())),
            "point":point,"hasChildren":children}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input",type=Path,help="Directory containing the four official ZIP archives")
    parser.add_argument("--output",type=Path,default=Path("docs/locations/jp"))
    parser.add_argument("--date",default=dt.date.today().isoformat())
    parser.add_argument("--emit",action="store_true",help="Emit compact chunks for reviewing a generated catalog in CI")
    args=parser.parse_args()
    date=dt.date.fromisoformat(args.date).isoformat()
    datasets, inputs = {}, {}
    for kind in DATASETS:
        datasets[kind],inputs[kind]=load(kind,args.input)
    pref_pos,city_pos=positions(datasets["mt_pref_pos"]),positions(datasets["mt_city_pos"])
    prefs, cities = {}, {}
    for row in datasets["mt_pref"]:
        if not active(row,date): continue
        key=code(row); short=key[:2]
        if short in prefs: raise ValueError("Duplicate prefecture "+short)
        if key not in pref_pos: raise ValueError("Missing prefecture point "+key)
        prefs[short]=make_node(key,"prefecture",row["pref"],PREF_EN.get(short,row.get("pref_roma","")),PREF_KO[int(short)-1],[row.get("pref_kana",""),row.get("pref_roma","")],pref_pos[key],True)
    if set(prefs)!={str(i).zfill(2) for i in range(1,48)}:
        raise ValueError("Expected 47 prefectures")
    for row in datasets["mt_city"]:
        if not active(row,date): continue
        key=code(row); short=key[:5]
        if short in cities: raise ValueError("Duplicate municipality "+short)
        if key[:2] not in prefs: raise ValueError("Unknown prefecture "+key)
        cities[short]=row
    # Preserve designated city as a selectable node, with wards below it.
    city_by_name={(key[:2],r["city"]):key for key,r in cities.items() if not r.get("ward","").strip()}
    ward_groups={}
    missing=[]
    nodes={p:[] for p in prefs}
    for short,row in sorted(cities.items()):
        key=code(row)
        ward=row.get("ward","").strip()
        parent=city_by_name.get((short[:2],row["city"])) if ward else None
        if ward and not parent:
            raise ValueError("Missing designated city parent "+short)
        point=city_pos.get(key)
        if not point:
            missing.append(short)
        local=ward or row["city"]
        roma=row.get("ward_roma" if ward else "city_roma","").strip()
        kana=row.get("ward_kana" if ward else "city_kana","").strip()
        n=make_node(key,"subdivision" if ward else "municipality",local,CITY_EN.get(short,roma),CITY_KO.get(short,""),[kana,roma],point,False)
        if ward: ward_groups.setdefault(parent,[]).append(n)
        else: nodes[short[:2]].append(n)
    for group in nodes.values():
        for n in group:
            wards=ward_groups.get(n["id"][3:],[])
            n["hasChildren"]=any(w["point"] for w in wards)
    # Omit point-less leaves instead of inventing a location.
    chunks={"index":list(prefs.values())}
    for pref,group in nodes.items():
        chunks[pref]=[n for n in group if n["point"] or n["hasChildren"]]
        if not chunks[pref]: raise ValueError("Empty prefecture "+pref)
    for parent,group in ward_groups.items():
        valid=[n for n in group if n["point"]]
        if valid: chunks[parent]=valid
    for required in CITY_KO:
        if not any(n["id"]=="JP:"+required and n["point"] for group in chunks.values() for n in group):
            raise ValueError("Missing required location "+required)
    version="snapshot-"+date
    source={"id":"JP-DigitalAgency-ABR","version":version,
            "url":"https://www.digital.go.jp/policies/base_registry_address",
            "license":"PDL 1.0 (see source terms)"}
    args.output.mkdir(parents=True,exist_ok=True)
    byte_count=0
    for name,group in sorted(chunks.items()):
        payload={"version":1,"country":"JP","parentId":None if name=="index" else "JP:"+name,"source":source,"nodes":group}
        content=json.dumps(payload,ensure_ascii=False,separators=(",",":"))
        (args.output/(name+".json")).write_text(content+"\n",encoding="utf-8",newline="\n")
        byte_count+=len((content+"\n").encode())
        if args.emit: print("JP_CHUNK",name,content,flush=True)
    manifest={"date":date,"inputs":inputs,"prefectures":47,"municipalityRows":len(cities),
              "municipalities":sum(len(chunks[p]) for p in prefs),"wards":sum(len(v) for k,v in chunks.items() if len(k)==5 and k!="index"),
              "chunks":len(chunks),"bytes":byte_count,"missingCoordinates":missing}
    content=json.dumps(manifest,ensure_ascii=False,indent=2)+"\n"
    (args.output/"manifest.json").write_text(content,encoding="utf-8",newline="\n")
    print("JP_MANIFEST",json.dumps(manifest,separators=(",",":")),flush=True)

if __name__=="__main__": main()
