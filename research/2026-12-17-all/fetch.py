import subprocess as sp
import time
import xml.etree.ElementTree as T

from inventory import P, pmids, pool, save


def text(x):
    return " ".join("".join(x.itertext()).split()) if x is not None else ""


def fetch(ids):
    for retry in range(3):
        time.sleep([0.38, 1.2, 4][retry])
        a = sp.run(
            [
                "curl",
                "-fsSLG",
                "--compressed",
                "--max-time",
                "26",
                "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi",
                "-d",
                "db=pubmed",
                "-d",
                "retmode=xml",
                "-d",
                "tool=movenote_research",
                "-d",
                "id=" + ",".join(ids),
            ],
            capture_output=True,
            check=False,
        )
        if a.returncode:
            print("retry", a.returncode, a.stderr[:76])
            continue
        try:
            root = T.fromstring(a.stdout)
        except T.ParseError as error:
            print("Invalid PubMed response", error)
            continue
        for b in root:
            article = b.find("MedlineCitation")
            isbook = article is None
            if isbook:
                article = b.find("BookDocument")
            if article is None:
                continue
            p = article.findtext("PMID")
            item = article if isbook else article.find("Article")
            if p not in ids or item is None:
                continue
            sections = [
                [s.get("NlmCategory") or s.get("Label") or "", text(s)]
                for s in item.findall("Abstract/AbstractText")
                if text(s)
            ]
            rec = {
                "pmid": p,
                "title": text(item.find("ArticleTitle")),
                "year": item.findtext("Journal/JournalIssue/PubDate/Year"),
                "sections": sections,
                "types": [
                    text(s) for s in item.findall("PublicationTypeList/PublicationType")
                ],
                "links": [
                    (s.get("RefType"), s.findtext("PMID"))
                    for s in article.findall(
                        "CommentsCorrectionsList/CommentsCorrections"
                    )
                ],
                "mesh": [
                    [text(n), n.get("MajorTopicYN")]
                    for n in article.findall(
                        "MeshHeadingList/MeshHeading/DescriptorName"
                    )
                ],
                "book": isbook,
                "pmc": b.findtext(".//ArticleId[@IdType='pmc']"),
                "doi": b.findtext(".//ArticleId[@IdType='doi']"),
            }
            save(P / "raw" / (p + ".json"), rec)
        return


def missing():
    return sorted(
        pmids - {p.stem for p in (P / "raw").glob("*.json")},
        key=lambda k: (k not in pool, int(k)),
    )


if __name__ == "__main__":
    (P / "raw").mkdir(parents=True, exist_ok=True)
    for size in [160, 55, 10]:
        todo = missing()
        print("remaining", len(todo))
        for i in range(0, len(todo), size):
            fetch(todo[i : i + size])
            print(size, i, len(missing()))
            if i >= size and len(missing()) == len(todo):
                break
        if not missing():
            break
    print("missing IDs", missing()[:12])
    if missing():
        raise RuntimeError("Unresolved PMIDs")
