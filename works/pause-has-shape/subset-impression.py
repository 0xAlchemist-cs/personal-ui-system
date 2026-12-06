from pathlib import Path
from base64 import b64encode
from io import BytesIO
from sys import argv
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).parent
source = TTFont(argv[1])
options = subset.Options()
options.name_IDs = ["*"]
sub = subset.Subsetter(options=options)
sub.populate(text="风停了，纸还在动。折白留谱暗片两种空的版字与停顿有形")
sub.subset(source)
font = instantiateVariableFont(source, {"wght": 660}, inplace=True)
for record in list(font["name"].names):
    names = {1:"Zhebai Impression", 2:"Regular", 3:"Zhebai Impression 01",
             4:"Zhebai Impression", 6:"ZhebaiImpression", 16:"Zhebai Impression", 17:"Regular"}
    if record.nameID in names:
        font["name"].setName(names[record.nameID], record.nameID,
                             record.platformID, record.platEncID, record.langID)
font.flavor = "woff2"
binary = BytesIO()
font.save(binary)
(root / "impression.css").write_text(
    "/* 折白字面子集 / Zhebai Impression. Source and licensing: OFL.txt, FONT-NOTICE.txt. */\n"
    '@font-face{font-family:Impression;src:url(data:font/woff2;base64,' +
    b64encode(binary.getvalue()).decode() + ') format("woff2");font-display:swap}\n',
    encoding="utf-8")
