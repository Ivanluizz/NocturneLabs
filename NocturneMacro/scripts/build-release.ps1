$ErrorActionPreference = 'Stop'
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$solutionPath = Join-Path $projectRoot 'NocturneMacro.slnx'
$appProject = Join-Path $projectRoot 'src\NocturneMacro.App\NocturneMacro.App.csproj'
$dotnetLocal = Join-Path $env:LOCALAPPDATA 'dotnet\dotnet.exe'
$dotnetCommand = Get-Command dotnet -ErrorAction SilentlyContinue
if (Test-Path -LiteralPath $dotnetLocal) { $dotnetExe = $dotnetLocal }
elseif ($dotnetCommand) { $dotnetExe = $dotnetCommand.Source }
else { throw 'SDK .NET 10 não encontrado. Instale o SDK estável .NET 10 pelo canal oficial.' }

$sdkList = & $dotnetExe --list-sdks
if ($LASTEXITCODE -ne 0 -or -not ($sdkList | Where-Object { $_ -match '^10\.' })) { throw 'É necessário o SDK .NET 10 para compilar este projeto.' }
if (-not (Test-Path -LiteralPath $solutionPath)) { throw "Solução não encontrada: $solutionPath" }

$iconPath = Join-Path $projectRoot 'assets\nocturne.ico'
if (-not (Test-Path -LiteralPath $iconPath)) {
    $iconScript = Join-Path $PSScriptRoot 'generate-icon.ps1'
    powershell.exe -NoProfile -File $iconScript
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $iconPath)) { throw 'Não foi possível gerar o ícone do aplicativo.' }
}

Push-Location $projectRoot
try {
    Write-Host 'Restaurando dependências…' -ForegroundColor Cyan
    & $dotnetExe restore $solutionPath
    if ($LASTEXITCODE -ne 0) { throw 'A restauração de dependências falhou.' }

    Write-Host 'Compilando a solução em Release…' -ForegroundColor Cyan
    & $dotnetExe build $solutionPath --configuration Release --no-restore
    if ($LASTEXITCODE -ne 0) { throw 'A compilação falhou.' }

    Write-Host 'Executando os testes automatizados…' -ForegroundColor Cyan
    & $dotnetExe test $solutionPath --configuration Release --no-build
    if ($LASTEXITCODE -ne 0) { throw 'Os testes automatizados falharam.' }

    $releaseRoot = [System.IO.Path]::GetFullPath((Join-Path $projectRoot 'release'))
    $rootPrefix = $projectRoot.TrimEnd('\') + '\'
    if (-not $releaseRoot.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) { throw 'O destino calculado para release está fora da pasta do projeto.' }
    if (-not (Test-Path -LiteralPath $releaseRoot)) { New-Item -ItemType Directory -Path $releaseRoot | Out-Null }

    $publishStage = Join-Path $projectRoot ('artifacts\release-stage-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force -Path $publishStage | Out-Null

    Write-Host 'Publicando executável único self-contained win-x64…' -ForegroundColor Cyan
    & $dotnetExe publish $appProject --configuration Release --runtime win-x64 --self-contained true --output $publishStage -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:PublishTrimmed=false
    if ($LASTEXITCODE -ne 0) { throw 'A publicação win-x64 falhou.' }

    $publishedExe = Join-Path $publishStage 'NocturneMacro.App.exe'
    if (-not (Test-Path -LiteralPath $publishedExe)) { throw "O executável publicado não foi gerado: $publishedExe" }
    $stageExe = Join-Path $publishStage 'NocturneMacro.exe'
    Copy-Item -LiteralPath $publishedExe -Destination $stageExe
    if ((Get-Item -LiteralPath $stageExe).Length -lt 1MB) { throw 'O executável publicado está menor do que o esperado.' }

    $readme = Join-Path $publishStage 'LEIA-ME.txt'
    @'
NOCTURNE MACRO — Windows x64

Extraia o ZIP e abra NocturneMacro.exe. Não é necessário instalar .NET.

F8: iniciar/interromper a operação selecionada.
F9: parada de emergência; cancela e libera botões virtuais.
F10: iniciar/finalizar gravação do mouse.
A gravação começa imediatamente. Finalize pelo botão ou por F10.

Se uma hotkey estiver ocupada, o aplicativo tenta Ctrl+Alt+F8/F9/F10.
Os perfis ficam em %LOCALAPPDATA%\NocturneMacro\profiles.json.
Use a aba Perfis para salvar, importar e exportar dados.

Uma gravação termina automaticamente após 2 horas ou 150.000 eventos.
O tempo depende do Windows. Diferenças de resolução, escala e layout podem afetar coordenadas gravadas.
'@ | Set-Content -LiteralPath $readme -Encoding utf8

    $stageZip = Join-Path $publishStage 'NocturneMacro-Windows-x64.zip'
    Compress-Archive -LiteralPath $stageExe, $readme -DestinationPath $stageZip -CompressionLevel Optimal -Force
    $hash = (Get-FileHash -LiteralPath $stageExe -Algorithm SHA256).Hash

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [System.IO.Compression.ZipFile]::OpenRead($stageZip)
    try {
        $entryNames = @($archive.Entries | ForEach-Object { $_.Name })
        if ($entryNames.Count -ne 2 -or $entryNames -notcontains 'NocturneMacro.exe' -or $entryNames -notcontains 'LEIA-ME.txt') { throw 'O ZIP contém arquivos ausentes ou inesperados.' }
        foreach ($entry in $archive.Entries) { $fileStream = $entry.Open(); try { $buffer = New-Object byte[] 65536; while ($fileStream.Read($buffer, 0, $buffer.Length) -gt 0) { } } finally { $fileStream.Dispose() } }
    } finally { $archive.Dispose() }

    $releaseExe = Join-Path $releaseRoot 'NocturneMacro.exe'
    $zipPath = Join-Path $releaseRoot 'NocturneMacro-Windows-x64.zip'
    foreach ($destination in @($releaseExe, $zipPath)) {
        if (Test-Path -LiteralPath $destination) {
            try { $probe = [System.IO.File]::Open($destination, 'Open', 'ReadWrite', 'None'); $probe.Dispose() }
            catch { throw "Não foi possível substituir $destination. Feche o Nocturne Macro e tente novamente." }
        }
    }
    Copy-Item -LiteralPath $stageExe -Destination $releaseExe -Force
    Copy-Item -LiteralPath $stageZip -Destination $zipPath -Force
    foreach ($obsolete in @('NocturneMacro-atualizado.exe', 'SHA256.txt', 'SHA256-atualizado.txt', 'LEIA-ME.txt')) {
        $obsoletePath = Join-Path $releaseRoot $obsolete
        if (Test-Path -LiteralPath $obsoletePath) { Remove-Item -LiteralPath $obsoletePath -Force }
    }
    $exeInfo = Get-Item -LiteralPath $releaseExe
    $zipInfo = Get-Item -LiteralPath $zipPath
    Write-Host ''
    Write-Host "Executável: $($exeInfo.FullName) ($([math]::Round($exeInfo.Length / 1MB, 2)) MB)" -ForegroundColor Green
    Write-Host "ZIP:        $($zipInfo.FullName) ($([math]::Round($zipInfo.Length / 1MB, 2)) MB)" -ForegroundColor Green
    Write-Host "SHA-256:    $hash" -ForegroundColor Green
} finally { Pop-Location }
