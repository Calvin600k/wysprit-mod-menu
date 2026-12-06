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

Clique **10 fois de suite sur le logo Wysprit** (en moins de 4 secondes), puis entre le **code admin**. Le
déverrouillage dure 12 heures.

- **Vue d'ensemble** : téléchargements par version, nombre d'envois, d'installations et taux de réussite, état de
  l'appli sur cet ordinateur.
- **Historique des envois** : chaque renvoi vers une PS5 de tous les utilisateurs (date, résultat, version, système,
  modifications), avec recherche et filtres.
- **Développeur** : une barre DEV sur l'appli, une sauvegarde de démonstration pour tout tester sans PS5 ni
  GarlicSaves, un envoi simulé, l'état brut de l'appli.

### Historique des envois (Supabase)

L'historique est éteint tant qu'aucun projet Supabase n'est branché :

1. Dans le SQL Editor de ton projet, exécute `supabase/migrations/20261206000000_wysprit_sends.sql`, puis
   `supabase/admin_code.sql` en y mettant ton code admin.
2. Dans GitHub, *Settings › Secrets and variables › Actions*, ajoute `WYSPRIT_SUPABASE_URL` (l'adresse du projet) et
   `WYSPRIT_SUPABASE_KEY` (sa clé publique *anon* ou *publishable*).
3. Les versions compilées ensuite envoient l'historique.

Les utilisateurs voient un avis la première fois et peuvent refuser. Rien ne les identifie : pas de pseudo, de compte
PSN, d'adresse ni de console, seulement un identifiant d'installation aléatoire.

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

Wysprit Mod Menu est fait par **Calvin600k** et **Claude** (Anthropic). Ce qui change par rapport à Save Garage : le
nom, le logo, toute l'interface, le menu admin (code, historique des envois, mode développeur) et les builds
Mac/Windows. Les étapes, GarlicSaves, le Transfert de données PS5 et les éditeurs viennent de Save Garage 1.52.0 : voir
[CREDITS.md](CREDITS.md) pour les licences et le [README d'origine](docs/SAVE_GARAGE_README.md).

Licence : GNU GPL v3 avec les conditions supplémentaires de [NOTICE](NOTICE). Les visuels de GTA VI appartiennent à
Rockstar Games / Take-Two Interactive ; Wysprit Mod Menu n'est ni fait, ni approuvé par eux.
