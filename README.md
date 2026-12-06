<p align="center"><img src="assets/wysprit-banner.svg" alt="Wysprit Mod Menu" width="100%"></p>

<p align="center">
  <a href="https://github.com/Calvin600k/wysprit-mod-menu/releases/latest"><b>⬇ Télécharger</b></a> ·
  <a href="#installer">Installer</a> ·
  <a href="#menu-admin">Menu admin</a> ·
  <a href="#crédits-et-licence">Crédits</a>
</p>

# Wysprit Mod Menu

Éditeur de sauvegardes du **mode histoire de GTA VI** sur **PS5, sans jailbreak**, pour **Mac** (Apple Silicon et
Intel) et **Windows**. Argent, armes et munitions, stats, niveaux, garage, tenues, 100 % et les 62 cheats de l'histoire.

L'appli s'ouvre dans sa propre fenêtre. La PS5 lui envoie la sauvegarde par son « Transfert de données », tu la
modifies, puis la PS5 la reprend de la même façon. Le déchiffrement passe par ton compte GarlicSaves.

## Télécharger

Sur la page [Releases](https://github.com/Calvin600k/wysprit-mod-menu/releases/latest) :

| Ton ordinateur | Fichier |
| --- | --- |
| Mac avec puce Apple (M1, M2, M3, M4…) | `WyspritModMenu-<version>-macos-apple-silicon.dmg` |
| Mac Intel | `WyspritModMenu-<version>-macos-intel.dmg` |
| Windows 10 / 11 (64 bits) | `WyspritModMenu-<version>-windows-x64-setup.exe` |
| Windows sans installation | `WyspritModMenu-<version>-windows-x64-portable.zip` |

Quel Mac ? Menu  > À propos de ce Mac : « Puce Apple » = Apple Silicon, « Processeur Intel » = Intel.

## Installer

**Mac :** ouvre le `.dmg` et glisse **Wysprit Mod Menu** dans **Applications**. L'appli n'est pas notarisée par Apple :
au premier lancement, ouvre Réglages Système > Confidentialité et sécurité, puis « Ouvrir quand même ». Autorise
l'accès au réseau local quand macOS le demande (pour trouver la PS5).

**Windows :** lance le `setup.exe`. Si SmartScreen s'affiche : « Informations complémentaires » puis « Exécuter quand
même ». Autorise l'appli dans le pare-feu sur les réseaux privés. La fenêtre utilise Microsoft Edge WebView2 (déjà
présent sur Windows 11).

## Utiliser

1. **Connecter :** trouve ta PS5 sur le réseau.
2. **Connexion :** connecte-toi à GarlicSaves (une fois par ordinateur). L'appli y apparaît sous le nom « Wysprit Mod Menu ».
3. **Associer :** sur la PS5, choisis « Wysprit Mod Menu Pairing » dans Transfert de données.
4. **Télécharger :** la PS5 envoie ta sauvegarde.
5. **Modifier :** argent, armes, stats, garage, 100 %…
6. **Renvoyer :** la PS5 reprend la sauvegarde modifiée.

Commence petit et garde une copie : les originaux sont conservés et peuvent être remis.

## Menu admin

Clique **10 fois de suite sur le logo Wysprit** (en moins de 4 secondes) :

- les téléchargements de chaque version (chiffres publics de cette page GitHub) ;
- l'état de l'appli : PS5, GarlicSaves, sauvegarde ouverte, tâche en cours ;
- un mode test pour ouvrir une sauvegarde déchiffrée sans PS5 ni GarlicSaves, et des raccourcis vers chaque étape.

## Compiler

Chaque push compile les trois versions avec GitHub Actions ([build.yml](.github/workflows/build.yml)). Un tag `v*`
(par exemple `v1.52.2`) les publie sur la page Releases. En local :

```sh
python3 -m pip install -r requirements.txt pyinstaller pywebview
python3 scripts/build_wysprit.py
```

## Crédits et licence

**Wysprit Mod Menu is a modified version of Save Garage, not the official one.** It is not made, checked or supported
by NotHGM.

Based on Save Garage by NotHGM (https://github.com/NotHGM/save-garage)

Ce qui change par rapport à Save Garage : le nom, le logo, les couleurs, la fenêtre d'appli, le menu admin et les
builds Mac/Windows. Tout le reste (les étapes, GarlicSaves, le Transfert de données PS5, les éditeurs) vient de Save
Garage 1.52.0 et de ses contributeurs : voir [CREDITS.md](CREDITS.md) et le
[README d'origine](docs/SAVE_GARAGE_README.md).

Licence : GNU GPL v3 avec les conditions supplémentaires de [NOTICE](NOTICE). Les visuels de GTA VI appartiennent à
Rockstar Games / Take-Two Interactive ; Wysprit Mod Menu n'est ni fait, ni approuvé par eux.
