param([int]$Port = 8000)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath 'frontend\node_modules')) {
    npm run install:frontend
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar dependencias.' }
}
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar a interface.' }
$env:PORT = "$Port"
$env:HOST = '127.0.0.1'
npm start
