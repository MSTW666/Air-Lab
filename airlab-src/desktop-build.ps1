param([string]$OutputName='AirLab.exe')
$ErrorActionPreference='Stop'
$cls=(Get-Item 'Registry::HKEY_CLASSES_ROOT\SldWorks.Application\CLSID').GetValue('')
$exe=(Get-Item "Registry::HKEY_CLASSES_ROOT\CLSID\$cls\LocalServer32").GetValue('').Trim('"')
$sw=Split-Path $exe
$web=Join-Path (Split-Path $sw) 'eDrawings'
$out=Join-Path (Split-Path $PSScriptRoot) 'dist'
New-Item -ItemType Directory -Force -Path $out | Out-Null
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' /nologo /codepage:65001 /platform:x64 /target:winexe /optimize+ "/win32icon:$PSScriptRoot\AirLab.ico" "/win32manifest:$PSScriptRoot\AirLab.manifest" "/out:$out\$OutputName" "/reference:$sw\api\redist\SolidWorks.Interop.sldworks.dll" "/reference:$web\Microsoft.Web.WebView2.Core.dll" "/reference:$web\Microsoft.Web.WebView2.WinForms.dll" /reference:System.Web.Extensions.dll "$PSScriptRoot\Desktop.cs" "$PSScriptRoot\Cad.cs" "$PSScriptRoot\Appearance.cs" "$PSScriptRoot\CadEdges.cs"
if ($LASTEXITCODE) {throw "Build failed"}

