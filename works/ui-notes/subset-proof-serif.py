"""Regenerate the title subset from the pinned Source Han Serif CN Bold OTF."""
from sys import argv
from html.parser import HTMLParser
from pathlib import Path
from string import ascii_letters, digits

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).parent
media = root / "media"


class DisplayText(HTMLParser):
    level = 0
    runs = []

    def handle_starttag(self, tag, attrs):
        classes = dict(attrs).get('class', '').split()
        if tag in {'h1', 'h2', 'h3'} or set(classes) & {'wordmark', 'other-title', 'big-measure'}:
            self.level += 1

    def handle_endtag(self, tag):
        # Display text ends at its outer paragraph/heading or enclosing link.
        if self.level and tag in {'h1', 'h2', 'h3', 'p', 'a'}:
            self.level -= 1

    def handle_data(self, data):
        if self.level:
            self.runs.append(data.strip())


parser = DisplayText()
for path in sorted(root.glob('*.html')):
    parser.feed(path.read_text(encoding='utf-8'))
assert parser.runs, f'No display text found in {root}'
characters = set(''.join(parser.runs) + ascii_letters + digits + ' /—')

font = TTFont(argv[1])
missing = characters - set(map(chr, font.getBestCmap()))
assert not missing, missing
options = subset.Options()
options.name_IDs = ['*']
options.name_languages = ['*']
font_subset = subset.Subsetter(options=options)
font_subset.populate(text=''.join(sorted(characters)))
font_subset.subset(font)

for name in font['name'].names:
    replacements = {1: 'Proof Serif', 3: 'ProofSerif-Bold 2.003', 4: 'Proof Serif Bold',
                    6: 'ProofSerif-Bold', 16: 'Proof Serif', 20: 'ProofSerif-Bold'}
    if name.nameID in replacements:
        font['name'].setName(replacements[name.nameID], name.nameID, name.platformID,
                             name.platEncID, name.langID)
cff = font['CFF '].cff
cff.fontNames[0] = 'ProofSerif-Bold'
cff.topDictIndex[0].FamilyName = 'Proof Serif'
cff.topDictIndex[0].FullName = 'Proof Serif Bold'
font.flavor = 'woff2'
media.mkdir(exist_ok=True)
font.save(media / 'proof-serif-bold.woff2')
print(len(characters), 'code points,', (media / 'proof-serif-bold.woff2').stat().st_size, 'bytes')
