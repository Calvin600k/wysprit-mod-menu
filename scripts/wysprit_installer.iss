; Inno Setup script for the Windows installer of Wysprit Mod Menu.
; iscc /DAppVersion=1.52.0 scripts\wysprit_installer.iss   (after scripts/build_wysprit.py)
#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif

[Setup]
AppId={{6E2B9C41-7F3A-4E58-9C0B-5D1A2F7E8B33}
AppName=Wysprit Mod Menu
AppVersion={#AppVersion}
AppPublisher=Wysprit Mod Menu (modified version of Save Garage by NotHGM)
DefaultDirName={localappdata}\Programs\Wysprit Mod Menu
DefaultGroupName=Wysprit Mod Menu
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\build_out\release
OutputBaseFilename=WyspritModMenu-{#AppVersion}-windows-x64-setup
SetupIconFile=..\assets\wysprit.ico
UninstallDisplayIcon={app}\WyspritModMenu.exe
LicenseFile=..\LICENSE
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\build_out\dist\WyspritModMenu\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\Wysprit Mod Menu"; Filename: "{app}\WyspritModMenu.exe"
Name: "{group}\{cm:UninstallProgram,Wysprit Mod Menu}"; Filename: "{uninstallexe}"
Name: "{userdesktop}\Wysprit Mod Menu"; Filename: "{app}\WyspritModMenu.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\WyspritModMenu.exe"; Description: "{cm:LaunchProgram,Wysprit Mod Menu}"; Flags: nowait postinstall skipifsilent
