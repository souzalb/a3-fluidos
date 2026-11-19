param([string]$Python = 'python', [int]$Port = 8000)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath '.venv\Scripts\python.exe')) {
    & $Python -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw 'Instale Python 3.12+ ou informe -Python com o caminho do executável.' }
}
& '.\.venv\Scripts\python.exe' -m pip install -r requirements.lock
if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar as dependências Python.' }
if (-not (Test-Path -LiteralPath 'frontend\node_modules')) {
    npm --prefix frontend ci
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar dependências da interface.' }
}
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar a interface.' }
Write-Host "A3 Fluidos: http://127.0.0.1:$Port - Ctrl+C para encerrar."
& '.\.venv\Scripts\python.exe' -m uvicorn backend.main:app --host 127.0.0.1 --port $Port
