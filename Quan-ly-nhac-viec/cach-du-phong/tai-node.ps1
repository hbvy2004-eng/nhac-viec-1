$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
Set-Location -LiteralPath $PSScriptRoot
$z=Join-Path $PSScriptRoot 'node-v22.24.0-win-x64.zip'
Invoke-WebRequest -UseBasicParsing 'https://nodejs.org/dist/v22.24.0/node-v22.24.0-win-x64.zip' -OutFile $z
if((Get-FileHash -LiteralPath $z -Algorithm SHA256).Hash -ne '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366'){Remove-Item -LiteralPath $z;throw 'Tep tai ve khong dung'}
Expand-Archive -LiteralPath $z -DestinationPath $PSScriptRoot -Force
Remove-Item -LiteralPath $z
