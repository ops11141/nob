#!/usr/bin/env python3
import csv,json,re,argparse
from pathlib import Path
import numpy as np
from sentence_transformers import SentenceTransformer
ROOT=Path(__file__).resolve().parents[3]; SRC=ROOT/"data/hadith/books"; OUT=ROOT/"data/hadith/semantic/index"
MODEL="adelpro/atm-v2-web"; DIM=768
ANCHOR=re.compile(r"(?:قال\s+(?:له\s+)?رسول\s+الله|قال\s+النبي|عن\s+رسول\s+الله|عن\s+النبي|أن\s+رسول\s+الله|أن\s+النبي|سمعت\s+رسول\s+الله|سمعت\s+النبي|رأيت\s+رسول\s+الله|يقول\s+رسول\s+الله|يقول\s+النبي|حدثني\s+رسول\s+الله|أخبرني\s+رسول\s+الله)")
NAMES={"bukhari":"صحيح البخاري","muslim":"صحيح مسلم","abudawud":"سنن أبي داود","tirmidhi":"جامع الترمذي","nasai":"سنن النسائي","ibnmajah":"سنن ابن ماجه","malik":"موطأ مالك","darimi":"سنن الدارمي","ahmad":"مسند الإمام أحمد"}
def prep(s):
 m=ANCHOR.search(s); return (s[m.start():].strip(),"anchor") if m else (s.strip(),"full")
def main():
 p=argparse.ArgumentParser();p.add_argument("--output",type=Path,default=OUT);p.add_argument("--batch-size",type=int,default=32);a=p.parse_args()
 rows=[];seen=set()
 for f in sorted(SRC.glob("*.csv")):
  bid=f.stem.rsplit("-",1)[0];prefix=bid.split("-")[0];book=next((v for k,v in NAMES.items() if prefix.startswith(k)),bid)
  with f.open(encoding="utf-8-sig",newline="") as h:
   for n,row in enumerate(csv.reader(h),1):
    if len(row)<2 or not row[1].strip():raise ValueError(f"Invalid row {f.name}:{n}")
    key=(bid,row[0])
    if key in seen:raise ValueError(f"Duplicate ID {key}")
    seen.add(key);txt,mode=prep(row[1]);rows.append({"book_id":bid,"book":book,"id":row[0],"mode":mode,"text":txt})
 if not rows:raise SystemExit("No source CSV records.")
 print(f"Embedding {len(rows)} hadith records",flush=True)
 model=SentenceTransformer(MODEL);vec=model.encode([r["text"] for r in rows],batch_size=a.batch_size,show_progress_bar=True,normalize_embeddings=True,convert_to_numpy=True)
 if vec.shape!=(len(rows),DIM):raise ValueError(f"Expected (*,{DIM}), got {vec.shape}")
 q=np.clip(np.rint(vec*127),-127,127).astype(np.int8);a.output.mkdir(parents=True,exist_ok=True);shards=[]
 for i,start in enumerate(range(0,len(rows),2000),1):
  end=min(start+2000,len(rows));stem=f"part-{i:02d}";q[start:end].tofile(a.output/(stem+".i8"))
  (a.output/(stem+".json")).write_text(json.dumps(rows[start:end],ensure_ascii=False,separators=(",",":")),encoding="utf-8")
  shards.append({"vectors":stem+".i8","metadata":stem+".json","count":end-start})
 manifest={"schema":"mishkat-semantic-v1","model":MODEL,"dimension":DIM,"quantization":"int8 after L2 normalization","records":len(rows),"shards":shards,"original_text_modified":False}
 (a.output/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
 print(f"Created {len(rows)} vectors in {len(shards)} shards.")
if __name__=="__main__":main()
