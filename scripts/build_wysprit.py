"""Builds Wysprit Mod Menu with PyInstaller for the machine that runs it.

    python scripts/build_wysprit.py

macOS: build_out/dist/Wysprit Mod Menu.app and build_out/release/WyspritModMenu-<version>-macos-<arch>.dmg
Windows: build_out/dist/WyspritModMenu/ (scripts/wysprit_installer.iss then makes the installer)
Needs: pip install -r requirements.txt pyinstaller pywebview
"""
import os
import platform
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAME = 'Wysprit Mod Menu'
SLUG = 'WyspritModMenu'
VERSION = re.search(r"VERSION = '([^']+)'", (ROOT / 'engine' / 'app.py').read_text('utf-8')).group(1)
SEP = ';' if os.name == 'nt' else ':'
DIST, WORK, REL = ROOT / 'build_out' / 'dist', ROOT / 'build_out' / 'work', ROOT / 'build_out' / 'release'

HIDDEN = ['app', 'wysprit', 'money', 'garlic', 'savedit', 'statnames', 'sqlite3', 'ipaddress', 'select', 'uuid', 'hashlib',
          'tempfile', 'argparse', 'contextlib', 'stat', 'zipfile', 'runpy', 'urllib.parse']


def data(src, dest):
    return ['--add-data', f'{ROOT / src}{SEP}{dest}']


def main():
    mac, win = sys.platform == 'darwin', os.name == 'nt'
    args = [sys.executable, '-m', 'PyInstaller', str(ROOT / 'engine' / 'main.py'),
            '--name', NAME if mac else SLUG, '--windowed', '--onedir', '--noconfirm', '--clean',
            '--distpath', str(DIST), '--workpath', str(WORK), '--specpath', str(ROOT / 'build_out'),
            '--paths', str(ROOT / 'engine'),
            '--icon', str(ROOT / 'assets' / ('wysprit.icns' if mac else 'wysprit.ico'))]
    args += data('vendor', 'vendor') + data('ui', 'ui') + data('engine/workers', 'engine/workers') + data('engine/demo', 'engine/demo')
    if (ROOT / 'wysprit-config.json').is_file():   # the Supabase address and public key for the send history (CI writes it)
        args += data('wysprit-config.json', '.')
    for f in ('LICENSE', 'NOTICE', 'CREDITS.md', 'README.md'):
        args += data(f, '.')
    if win and (ROOT / 'engine' / 'xbox_cloud' / 'windows').is_dir():
        args += data('engine/xbox_cloud/windows', 'xbox_cloud/windows')
    for h in HIDDEN:
        args += ['--hidden-import', h]
    if (ROOT / 'engine' / 'xbox_cloud').is_dir():
        args += ['--collect-submodules', 'xbox_cloud']
    args += ['--collect-all', 'cryptography', '--collect-all', 'psutil']
    try:                       # the app's own window (pywebview); without it the build opens the browser
        import webview  # noqa: F401
        args += ['--collect-all', 'webview']
        if win:                # WebView2 through pythonnet: its runtime and loader must ship too
            for mod in ('clr_loader', 'pythonnet', 'clr'):
                try:
                    __import__(mod)
                    args += ['--collect-all', mod]
                except ImportError:
                    pass
        window = True
    except ImportError:
        window = False
        print('pywebview is not installed: this build opens in the browser', flush=True)
    if mac:
        args += ['--osx-bundle-identifier', 'io.github.wysprit.modmenu']
    subprocess.run(args, check=True)

    REL.mkdir(parents=True, exist_ok=True)
    if mac:
        app = DIST / f'{NAME}.app'
        plist = app / 'Contents' / 'Info.plist'
        for k, t, v in (('LSUIElement', '-bool', 'false' if window else 'true'),   # a window app shows in the Dock
                        ('NSLocalNetworkUsageDescription', '-string', 'Finds your PS5 and moves your save over your home network.'),
                        ('CFBundleShortVersionString', '-string', VERSION), ('CFBundleVersion', '-string', VERSION)):
            subprocess.run(['plutil', '-replace', k, t, v, str(plist)], check=True)
        # the window loads the app's page from 127.0.0.1: App Transport Security must allow local networking
        subprocess.run(['plutil', '-replace', 'NSAppTransportSecurity', '-json', '{"NSAllowsLocalNetworking": true}', str(plist)],
                       check=True)
        subprocess.run(['codesign', '--force', '--deep', '--sign', '-', str(app)], check=True)
        arch = {'arm64': 'apple-silicon', 'x86_64': 'intel'}[platform.machine()]
        stage = ROOT / 'build_out' / 'dmg'
        shutil.rmtree(stage, ignore_errors=True)
        stage.mkdir(parents=True)
        subprocess.run(['ditto', str(app), str(stage / app.name)], check=True)
        os.symlink('/Applications', stage / 'Applications')
        dmg = REL / f'{SLUG}-{VERSION}-macos-{arch}.dmg'
        dmg.unlink(missing_ok=True)
        for attempt in range(1, 6):   # hdiutil sometimes fails with "Resource busy" on CI runners: wait and try again
            r = subprocess.run(['hdiutil', 'create', '-volname', NAME, '-srcfolder', str(stage), '-ov', '-format', 'UDZO',
                                str(dmg)])
            if r.returncode == 0:
                break
            if attempt == 5:
                raise SystemExit('hdiutil create failed 5 times')
            print(f'hdiutil create failed (try {attempt}), retrying', flush=True)
            time.sleep(5 * attempt)
        print('Built', dmg)
    elif win:
        z = REL / f'{SLUG}-{VERSION}-windows-x64-portable'
        shutil.make_archive(str(z), 'zip', DIST, SLUG)
        print('Built', z.with_suffix('.zip'))
    print(f'version={VERSION}')


if __name__ == '__main__':
    main()
