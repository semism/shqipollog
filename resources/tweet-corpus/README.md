# Tweets from North Macedonia

Raw material for finding dialect words: what people actually write, in the same SMS spelling the project uses.
It is evidence and a source of ideas, not something to copy onto the site.

## Source

The `mk` part of the **AlbDialectCorpus** by Canhasi & Shijaku:

- Data: https://github.com/rexshijaku/albanian-dialect-corpus (archived at https://doi.org/10.5281/zenodo.8349099)
- Paper: E. Canhasi, R. Shijaku (2023), *Using Twitter to collect a multi-dialectal corpus of Albanian using advanced
  geotagging and dialect modeling*, PLOS ONE 18(11): e0294284. https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0294284

The authors removed usernames; each user is a number. Users were placed in North Macedonia by geotag, by the location
in their profile, or by guessing from who they follow. The corpus has no city, so Tetovo, Skopje, Kumanovo, Struga etc.
are all mixed together. The repository names no licence.

## Files

| File | What it is |
|---|---|
| `tweets-mk.txt` | All 835 users, about 500,000 words. Each user's tweets follow a `### <n>.txt` line (the file name in the original repository); one tweet per line. |
| `mk-tetovo-ranking.tsv` | Every user who names a town, with how often they name the Tetovo area (Tetova, the TE-plate municipalities, about 50 villages, Shkëndija, Sharri) against other towns (Shkup, Kumanovë, Gostivar, Kërçovë, Strugë, Dibër). |
| `mk-tetovo-distinctive.tsv` | Words that the likely Tetovo users write much more than the rest of North Macedonia: `ratio` (how much more often, per word written), counts on both sides, and how many Tetovo users used it. Best list to start from. |
| `mk-dialect-candidates.tsv` | Every word used 8+ times in the whole corpus that a standard Albanian spellchecker doesn't know, most frequent first; words already in `entries.json` are marked. About half is noise (laughter, English, contractions like *ska*, standard words typed without ë/ç). |
| `tetovo.py`, `distinct.py`, `cand.py` | The scripts that made the three lists. |

"Likely Tetovo users" means at least 2 mentions of the Tetovo area and more than twice as many as of other towns:
52 users, about 60,000 words. Naming Tetovo doesn't prove someone is from there, and some words come mostly from one
or two people, so every word still needs a speaker's judgement.

## Remaking the lists

From this folder:

    python3 tetovo.py tweets-mk.txt mk-tetovo-ranking.tsv
    python3 distinct.py tweets-mk.txt mk-tetovo-ranking.tsv mk-tetovo-distinctive.tsv
    python3 cand.py tweets-mk.txt <dict-folder> ../../docs/entries.json mk-dialect-candidates.tsv

`cand.py` needs `hunspell` and the LibreOffice Albanian dictionary (`sq_AL.dic` and `sq_AL.aff` in `<dict-folder>`),
from https://github.com/LibreOffice/dictionaries/tree/master/sq_AL. Run it again after adding entries to refresh the
"already in shqipollog" marks.
