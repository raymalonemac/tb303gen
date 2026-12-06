; BASSLINER303 Windows installer (Inno Setup 6). Built by GitHub Actions:
;   iscc /DAppVer=1.0.N packaging\installer.iss
#ifndef AppVer
  #define AppVer "1.0.0"
#endif

[Setup]
AppId={{2F8B7C1D-9A4E-4B3C-8D6E-1F2A3B4C5D6E}
AppName=BASSLINER303
AppVersion={#AppVer}
AppPublisher=Ray Malone
DefaultDirName={autopf}\BASSLINER303
DisableProgramGroupPage=yes
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayName=BASSLINER303
OutputDir=..
OutputBaseFilename=BASSLINER303-Windows-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Files]
; VST3 plug-in in the standard shared folder every DAW scans
Source: "..\build\TB303Gen_artefacts\Release\VST3\BASSLINER303.vst3\*"; DestDir: "{commoncf64}\VST3\BASSLINER303.vst3"; Flags: recursesubdirs createallsubdirs ignoreversion
; standalone app
Source: "..\build\TB303Gen_artefacts\Release\Standalone\BASSLINER303.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\BASSLINER303"; Filename: "{app}\BASSLINER303.exe"
Name: "{autodesktop}\BASSLINER303"; Filename: "{app}\BASSLINER303.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; Flags: unchecked
