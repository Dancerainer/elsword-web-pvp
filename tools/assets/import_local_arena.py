"""Import a roof and RF from extracted NA resources into a private, local pack."""
import argparse
from collections import defaultdict
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile

from scene_build import build as build_scene

ROOT = Path(__file__).resolve().parents[2]
SCENE = 'elder-wally-castle-roof-stage4'
sys.path.insert(0, str(Path(__file__).resolve().parent / 'character'))
from build_rf import build_character


class Extracted:
    def __init__(self, source, loose):
        self.root = source.resolve(strict=True)
        self.index = defaultdict(list)
        self.loose = []
        self.used = {}
        self.files = {}
        for folder in [self.root] + ([loose.resolve(strict=True)] if loose else []):
            if not folder.is_dir():
                raise ValueError('Select an extracted data directory')
            for base, _, names in os.walk(folder):
                for name in names:
                    self.index[name.casefold()].append(Path(base) / name)

    def path(self, name):
        key = Path(name.replace('\\', '/')).name.casefold()
        if key in self.files:
            return self.files[key]
        matches = self.index.get(key, [])
        if not matches:
            raise FileNotFoundError('Missing resource: ' + key)
        hashes = set()
        for path in matches:
            with path.open('rb') as stream:
                hashes.add(hashlib.file_digest(stream, 'sha256').hexdigest())
        if len(hashes) != 1:
            raise ValueError('Multiple versions of resource: ' + key)
        path = matches[0]
        self.files[key] = path
        self.used[key] = dict(name=path.name, rawPath=path.name, sha256=hashes.pop(),
                              bytes=path.stat().st_size, archive=None, ordinal=None)
        return path

    lookup = path

    def get(self, name, default=None):
        try:
            return self.path(name)
        except FileNotFoundError:
            return default

    def evidence(self, path):
        return self.used[path.name.casefold()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('extracted', type=Path)
    parser.add_argument('--loose', type=Path, help='Optional directory of loose client resources such as music')
    args = parser.parse_args()
    catalog = Extracted(args.extracted, args.loose)
    expected = {
        'Elder_Wally_Castle_Roof_Stage4.lua': 'ecf2f1fa92fec45f46e9258bae5a49fc799f92cf7d85622367c5326fa9cf3b48',
        'Elder_Wally_Castle_Roof_Stage4_LineMap.lua': '2fa8b14d5daf75d7b001e5e6fb401074510d163fcaaf16516452d7e8429291f6',
    }
    motion_index = json.loads((ROOT / 'contracts/rf-assets-motion-index.json').read_text(encoding='utf8'))
    expected.update({row['name']: row['sha256'] for row in motion_index['nativeMotionSources']})
    for name, digest in expected.items():
        if catalog.evidence(catalog.path(name))['sha256'] != digest:
            raise ValueError('Unsupported NA resource version: ' + name)
    packs = ROOT / 'artifacts' / 'scene'
    packs.mkdir(parents=True, exist_ok=True)
    pack = Path(tempfile.mkdtemp(prefix='local-arena-', dir=packs))
    try:
        scene = build_scene(catalog.root, pack / 'map', 'Elder_Wally_Castle_Roof_Stage4.lua', SCENE, catalog=catalog)
        character = pack / 'character'
        character.mkdir()
        build_character(catalog, character)
        pointer = pack / 'selection.tmp'
        pointer.write_text(json.dumps({'folder': pack.name, 'sceneId': scene['sceneId']}), encoding='utf8')
        os.replace(pointer, packs / 'local-arena.json')
    except BaseException:
        shutil.rmtree(pack)
        raise
    print('Imported Wally Castle Roof and Reckless Fist. Restart the local arena to use them.')


if __name__ == '__main__':
    main()
