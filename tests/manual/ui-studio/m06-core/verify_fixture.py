"""Independent ZIP/PNG read check. All PNGs are test fixtures, not DOM captures."""
import io
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

folder = Path(__file__).parent
with ZipFile(folder / "fixture-reference.zip") as archive:
    assert archive.testzip() is None
    manifest = json.loads(archive.read("manifest.json"))
    project = json.loads(archive.read("project.json"))
    assert set(archive.namelist()) == set(manifest["files"])
    assert len(manifest["images"]) == 36
    for entry in manifest["images"]:
        assert "TEST FIXTURE" in entry["frame"]
        with Image.open(io.BytesIO(archive.read(entry["path"]))) as image:
            image.load()
            assert image.format == "PNG"
            assert image.size == (entry["width"], entry["height"])
        assert entry["exportId"] == manifest["exportId"]
        doc = next(doc for doc in manifest["documents"] if doc["variantId"] == entry["variantId"])
        assert (entry["docId"], entry["revision"]) == (doc["docId"], doc["revision"])
        assert entry["pageId"] in doc["pageIds"]
        design = project["workingDoc"] if doc["edited"] else next(candidate["doc"] for candidate in project["candidates"] if candidate["id"] == doc["variantId"])
        assert (design["id"], design["revision"]) == (entry["docId"], entry["revision"])
    print("PASS: ZIP CRC/read, exact file inventory, 36 independently decoded fixture PNGs, per-document/page/device revisions.")
    print("Fixture only: no real DOM screenshot or full M06 acceptance was performed.")
