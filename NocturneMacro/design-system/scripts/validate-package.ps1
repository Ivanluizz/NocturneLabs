[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$packageRoot = Split-Path -Parent $PSScriptRoot
$repoRoot = Split-Path -Parent $packageRoot
$tokenPath = Join-Path $packageRoot 'design-tokens.json'
$schemaPath = Join-Path $packageRoot 'design-tokens.schema.json'
$errors = [System.Collections.Generic.List[string]]::new()

function Get-JsonTypeName($Value) {
    if ($null -eq $Value) { return 'null' }
    if ($Value -is [string]) { return 'string' }
    if ($Value -is [bool]) { return 'boolean' }
    if ($Value -is [System.Collections.IDictionary] -or $Value -is [pscustomobject]) { return 'object' }
    if ($Value -is [array]) { return 'array' }
    if ($Value -is [byte] -or $Value -is [int16] -or $Value -is [int32] -or $Value -is [int64] -or $Value -is [single] -or $Value -is [double] -or $Value -is [decimal]) {
        if ([decimal]::Truncate([decimal]$Value) -eq [decimal]$Value) { return 'integer' }
        return 'number'
    }
    return $Value.GetType().Name
}

function Get-ObjectPropertyNames($Value) {
    if ($Value -is [System.Collections.IDictionary]) { return @($Value.Keys | ForEach-Object { [string]$_ }) }
    if ($Value -is [pscustomobject]) { return @($Value.PSObject.Properties | ForEach-Object { $_.Name }) }
    return @()
}

function Get-ObjectProperty($Value, [string]$Name) {
    if ($Value -is [System.Collections.IDictionary]) { return ,($Value[$Name]) }
    if ($Value -is [pscustomobject]) {
        $property = $Value.PSObject.Properties[$Name]
        if ($null -ne $property) { return ,($property.Value) }
    }
    return $null
}

function Resolve-JsonPointer($Document, [string]$Reference) {
    if (-not $Reference.StartsWith('#/')) { throw "Somente referencias JSON Pointer locais sao aceitas: $Reference" }
    $current = $Document
    foreach ($part in $Reference.Substring(2).Split('/')) {
        $key = $part.Replace('~1', '/').Replace('~0', '~')
        if ($current -is [array]) {
            $index = 0
            if (-not [int]::TryParse($key, [ref]$index) -or $index -ge $current.Count) { throw "Referencia JSON Pointer inexistente: $Reference" }
            $current = $current[$index]
        } else {
            $current = Get-ObjectProperty $current $key
        }
        if ($null -eq $current) { throw "Referencia JSON Pointer inexistente: $Reference" }
    }
    return $current
}

function Test-JsonSchemaNode($Value, $Rule, [string]$Path, $Schema, [System.Collections.Generic.List[string]]$Failures) {
    if ($null -eq $Rule) { return }
    $reference = Get-ObjectProperty $Rule '$ref'
    if ($reference) {
        try {
            $resolved = Resolve-JsonPointer $Schema ([string]$reference)
            Test-JsonSchemaNode $Value $resolved $Path $Schema $Failures
        } catch {
            $Failures.Add($_.Exception.Message)
        }
        return
    }

    $expectedType = Get-ObjectProperty $Rule 'type'
    if ($expectedType) {
        $actualType = Get-JsonTypeName $Value
        $accepted = @($expectedType)
        if (($accepted -notcontains $actualType) -and -not ($actualType -eq 'integer' -and $accepted -contains 'number')) {
            $Failures.Add("$Path deveria ser $($accepted -join ' ou '), mas e $actualType.")
            return
        }
    }

    $constant = Get-ObjectProperty $Rule 'const'
    if ($null -ne $constant -and [string]$Value -cne [string]$constant) {
        $Failures.Add("$Path deveria ser '$constant', mas recebeu '$Value'.")
    }
    $enum = Get-ObjectProperty $Rule 'enum'
    if ($null -ne $enum -and @($enum | ForEach-Object { [string]$_ }) -cnotcontains [string]$Value) {
        $Failures.Add("$Path nao corresponde a nenhum valor permitido do enum.")
    }

    $pattern = Get-ObjectProperty $Rule 'pattern'
    if ($pattern -and $Value -is [string] -and $Value -notmatch [string]$pattern) {
        $Failures.Add("$Path nao corresponde ao padrao '$pattern'.")
    }
    $format = Get-ObjectProperty $Rule 'format'
    if ($format -eq 'date' -and $Value -is [string]) {
        $parsedDate = [datetime]::MinValue
        if (-not [datetime]::TryParseExact($Value, 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::None, [ref]$parsedDate)) {
            $Failures.Add("$Path precisa ser uma data ISO yyyy-MM-dd.")
        }
    }

    $required = Get-ObjectProperty $Rule 'required'
    if ($null -ne $required -and ($Value -is [pscustomobject] -or $Value -is [System.Collections.IDictionary])) {
        $names = Get-ObjectPropertyNames $Value
        foreach ($name in $required) {
            if ($names -notcontains [string]$name) { $Failures.Add("$Path esta sem o campo obrigatorio '$name'.") }
        }
    }

    $properties = Get-ObjectProperty $Rule 'properties'
    if ($Value -is [pscustomobject] -or $Value -is [System.Collections.IDictionary]) {
        $known = @()
        if ($null -ne $properties) {
            $known = @($properties.PSObject.Properties | ForEach-Object { $_.Name })
            foreach ($schemaProperty in $properties.PSObject.Properties) {
                $propertyName = $schemaProperty.Name
                $names = Get-ObjectPropertyNames $Value
                if ($names -contains $propertyName) {
                    Test-JsonSchemaNode (Get-ObjectProperty $Value $propertyName) $schemaProperty.Value "$Path/$propertyName" $Schema $Failures
                }
            }
        }
        $additionalRule = Get-ObjectProperty $Rule 'additionalProperties'
        if ($null -ne $additionalRule) {
            foreach ($name in (Get-ObjectPropertyNames $Value)) {
                if ($known -contains $name) { continue }
                if ($additionalRule -is [bool]) {
                    if (-not $additionalRule) { $Failures.Add("$Path contem propriedade nao permitida '$name'.") }
                } else {
                    Test-JsonSchemaNode (Get-ObjectProperty $Value $name) $additionalRule "$Path/$name" $Schema $Failures
                }
            }
        }
    }

    if ($Value -is [pscustomobject] -or $Value -is [System.Collections.IDictionary]) {
        $propertyCount = (Get-ObjectPropertyNames $Value).Count
        foreach ($bound in @(@('minProperties', 'min'), @('maxProperties', 'max'))) {
            $limit = Get-ObjectProperty $Rule $bound[0]
            if ($null -ne $limit -and $bound[1] -eq 'min' -and $propertyCount -lt $limit) { $Failures.Add("$Path possui menos propriedades que o minimo $limit.") }
            if ($null -ne $limit -and $bound[1] -eq 'max' -and $propertyCount -gt $limit) { $Failures.Add("$Path possui mais propriedades que o maximo $limit.") }
        }
    }

    if ($Value -is [array]) {
        $minimumItems = Get-ObjectProperty $Rule 'minItems'
        $maximumItems = Get-ObjectProperty $Rule 'maxItems'
        if ($null -ne $minimumItems -and $Value.Count -lt $minimumItems) { $Failures.Add("$Path possui menos itens que o minimo $minimumItems.") }
        if ($null -ne $maximumItems -and $Value.Count -gt $maximumItems) { $Failures.Add("$Path possui mais itens que o maximo $maximumItems.") }
        $itemRule = Get-ObjectProperty $Rule 'items'
        if ($null -ne $itemRule) {
            for ($i = 0; $i -lt $Value.Count; $i++) { Test-JsonSchemaNode $Value[$i] $itemRule "$Path/$i" $Schema $Failures }
        }
    }

    if ($Value -is [byte] -or $Value -is [int16] -or $Value -is [int32] -or $Value -is [int64] -or $Value -is [single] -or $Value -is [double] -or $Value -is [decimal]) {
        $minimum = Get-ObjectProperty $Rule 'minimum'
        $maximum = Get-ObjectProperty $Rule 'maximum'
        if ($null -ne $minimum -and $Value -lt $minimum) { $Failures.Add("$Path e menor que o minimo $minimum.") }
        if ($null -ne $maximum -and $Value -gt $maximum) { $Failures.Add("$Path excede o maximo $maximum.") }
    }
}

function Get-MarkdownHeadingSlugs([string]$Text) {
    $result = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($line in ($Text -split '\r?\n')) {
        if ($line -match '^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$') {
            $heading = $Matches[1].Trim().Trim([char]96).ToLowerInvariant()
            $heading = [regex]::Replace($heading, '[^\p{L}\p{Nd}\s-]', '')
            $slug = [regex]::Replace($heading.Trim(), '\s+', '-')
            [void]$result.Add($slug)
        }
    }
    return $result
}

try {
    $tokens = Get-Content -Raw -Encoding UTF8 $tokenPath | ConvertFrom-Json
    $schema = Get-Content -Raw -Encoding UTF8 $schemaPath | ConvertFrom-Json
} catch {
    Write-Error "Falha ao abrir ou interpretar JSON: $($_.Exception.Message)"
    exit 1
}

Test-JsonSchemaNode $tokens $schema '$' $schema $errors
if ($errors.Count -gt 0) {
    $errors | ForEach-Object { Write-Host "SCHEMA: $_" -ForegroundColor Red }
} else {
    Write-Host 'JSON dos tokens validado contra os tipos, campos, referencias, limites e padroes declarados no schema.' -ForegroundColor Green
}

$expectedTokens = @($tokens.colors.themes.dark.tokens.PSObject.Properties.Name | Sort-Object)
$lightTokens = @($tokens.colors.themes.light.tokens.PSObject.Properties.Name | Sort-Object)
if ($expectedTokens.Count -ne 41) { $errors.Add("Esperados 41 tokens semanticos dark; encontrados $($expectedTokens.Count).") }
if ($lightTokens.Count -ne 41) { $errors.Add("Esperados 41 tokens semanticos light; encontrados $($lightTokens.Count).") }
if (Compare-Object $expectedTokens $lightTokens) { $errors.Add('Os nomes de tokens dark e light nao correspondem.') }

$cssPath = Join-Path $packageRoot 'examples/web/nocturne.css'
$css = Get-Content -Raw -Encoding UTF8 $cssPath
foreach ($tokenName in $expectedTokens) {
    $cssName = '--theme-' + (($tokenName -replace '^Theme\.', '') -creplace '([a-z0-9])([A-Z])', '$1-$2').ToLowerInvariant()
    if ($css -notmatch [regex]::Escape($cssName) + '\s*:') { $errors.Add("CSS sem declaracao para $cssName.") }
}
if ($css -match '--theme--') { $errors.Add('CSS contem nomes de variaveis com hifen duplicado.') }

$darkCssBlock = [regex]::Match($css, '(?s):root,\s*:root\[data-theme="dark"\]\s*\{(.*?)\}').Groups[1].Value
$lightCssBlock = [regex]::Match($css, '(?s):root\[data-theme="light"\]\s*\{(.*?)\}').Groups[1].Value
foreach ($themeName in @('dark', 'light')) {
    if ([string]::IsNullOrWhiteSpace((Get-Variable -Name ($themeName + 'CssBlock')).Value)) {
        $errors.Add("CSS nao possui bloco de tema $themeName.")
        continue
    }
    $themeBlock = (Get-Variable -Name ($themeName + 'CssBlock')).Value
    foreach ($tokenName in $expectedTokens) {
        $cssName = '--theme-' + (($tokenName -replace '^Theme\.', '') -creplace '([a-z0-9])([A-Z])', '$1-$2').ToLowerInvariant()
        $token = $tokens.colors.themes.$themeName.tokens.PSObject.Properties[$tokenName].Value
        $alias = [regex]::Match([string]$token.'$value', '^\{colors\.primitives\.(dark|light)\.([^}]+)\}$')
        if (-not $alias.Success) { $errors.Add("Alias de cor nao resolvido em $themeName/$tokenName."); continue }
        $primitiveTheme = $alias.Groups[1].Value
        $primitiveName = $alias.Groups[2].Value
        if ($primitiveTheme -ne $themeName) { $errors.Add("Alias de tema incorreto em $themeName/$tokenName aponta para $primitiveTheme.") }
        $expectedColor = $tokens.colors.primitives.$primitiveTheme.PSObject.Properties[$primitiveName].Value.value
        $declaration = [regex]::Match($themeBlock, '(?m)^\s*' + [regex]::Escape($cssName) + ':\s*(#[0-9A-Fa-f]{6})\s*;')
        if (-not $declaration.Success) { $errors.Add("CSS sem valor hex para $themeName/$cssName.") }
        elseif ($declaration.Groups[1].Value -cne [string]$expectedColor) { $errors.Add("Valor CSS divergente para $($themeName)/$($cssName): esperado $expectedColor, obtido $($declaration.Groups[1].Value).") }
    }

    $wpfThemePath = Join-Path $packageRoot ("examples/wpf/Themes/Theme.$($themeName.Substring(0,1).ToUpperInvariant())$($themeName.Substring(1)).xaml")
    $wpfTheme = Get-Content -Raw -Encoding UTF8 $wpfThemePath
    foreach ($tokenName in $expectedTokens) {
        $token = $tokens.colors.themes.$themeName.tokens.PSObject.Properties[$tokenName].Value
        $alias = [regex]::Match([string]$token.'$value', '^\{colors\.primitives\.(dark|light)\.([^}]+)\}$')
        if (-not $alias.Success) { continue }
        $expectedColor = $tokens.colors.primitives.$($alias.Groups[1].Value).PSObject.Properties[$alias.Groups[2].Value].Value.value
        $declaration = [regex]::Match($wpfTheme, '<SolidColorBrush\s+x:Key="' + [regex]::Escape($tokenName) + '"\s+Color="(#[0-9A-Fa-f]{6})"')
        if (-not $declaration.Success) { $errors.Add("WPF sem brush para $themeName/$tokenName.") }
        elseif ($declaration.Groups[1].Value -cne [string]$expectedColor) { $errors.Add("Brush WPF divergente para $themeName/$tokenName.") }
    }
}

$brandColors = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
foreach ($brandPrimitive in $tokens.colors.primitives.brand.PSObject.Properties) { [void]$brandColors.Add([string]$brandPrimitive.Value.value) }
$wpfLogo = Get-Content -Raw -Encoding UTF8 (Join-Path $packageRoot 'examples/wpf/MainWindow.xaml')
$wpfLogoColors = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
foreach ($match in [regex]::Matches($wpfLogo, 'Fill="(#[0-9A-Fa-f]{6})"')) { [void]$wpfLogoColors.Add($match.Groups[1].Value) }
foreach ($brandColor in $brandColors) { if (-not $wpfLogoColors.Contains($brandColor)) { $errors.Add("Cor de marca ausente no logo do exemplo WPF: $brandColor.") } }
foreach ($logoColor in $wpfLogoColors) { if (-not $brandColors.Contains($logoColor)) { $errors.Add("Cor de logo WPF nao catalogada como marca: $logoColor.") } }
$webHtml = Get-Content -Raw -Encoding UTF8 (Join-Path $packageRoot 'examples/web/index.html')
$webLogoColors = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
foreach ($match in [regex]::Matches($webHtml, 'fill="(#[0-9A-Fa-f]{6})"')) { [void]$webLogoColors.Add($match.Groups[1].Value) }
foreach ($brandColor in $brandColors) { if (-not $webLogoColors.Contains($brandColor)) { $errors.Add("Cor de marca ausente no logo web: $brandColor.") } }
foreach ($logoColor in $webLogoColors) { if (-not $brandColors.Contains($logoColor)) { $errors.Add("Cor de logo web nao catalogada como marca: $logoColor.") } }

$componentCount = @($tokens.components.PSObject.Properties).Count
$componentDocumentCount = (Select-String -Path (Join-Path $packageRoot 'COMPONENT_LIBRARY.md') -Pattern '^## \d+\.').Count
$requiredFiles = @(
    'README.md', 'AI_START_HERE.md', 'DESIGN_SYSTEM.md', 'design-tokens.json',
    'design-tokens.schema.json', 'COMPONENT_LIBRARY.md', 'LAYOUT_GUIDELINES.md',
    'MOTION_SYSTEM.md', 'PIXEL_ART_GUIDELINES.md', 'ACCESSIBILITY.md',
    'CROSS_PLATFORM_GUIDE.md', 'SOURCE_MAP.md', 'AI_REPLICATION_PROMPT.md',
    'VALIDATION_CHECKLIST.md', 'CHANGELOG.md',
    'references/source-examples/EXTRACTS.md',
    'examples/wpf/Nocturne.DesignSystem.Example.csproj', 'examples/wpf/MainWindow.xaml',
    'examples/web/index.html', 'examples/web/nocturne.css', 'examples/web/nocturne.js'
)
foreach ($relativePath in $requiredFiles) {
    if (-not (Test-Path -LiteralPath (Join-Path $packageRoot $relativePath) -PathType Leaf)) {
        $errors.Add("Arquivo obrigatorio ausente: $relativePath.")
    }
}
foreach ($generatedPath in @('examples/wpf/bin', 'examples/wpf/obj')) {
    if (Test-Path -LiteralPath (Join-Path $packageRoot $generatedPath) -PathType Container) {
        Write-Warning "Saida local de compilacao presente em $generatedPath; exclua-a ao copiar/distribuir o pacote."
    }
}

$markdownFiles = Get-ChildItem -LiteralPath $packageRoot -Filter '*.md' -Recurse -File
foreach ($markdownFile in $markdownFiles) {
    $text = Get-Content -Raw -Encoding UTF8 $markdownFile.FullName
    $links = [regex]::Matches($text, '\[[^\]]*\]\(([^)]+)\)')
    foreach ($linkMatch in $links) {
        $target = $linkMatch.Groups[1].Value.Trim().Trim('<', '>')
        if ($target -match '^(https?:|mailto:|data:)' -or $target.StartsWith('//')) { continue }
        $parts = $target.Split('#', 2)
        $pathPart = [uri]::UnescapeDataString($parts[0])
        if ([string]::IsNullOrWhiteSpace($pathPart)) { $targetFile = $markdownFile.FullName }
        else { $targetFile = [IO.Path]::GetFullPath((Join-Path $markdownFile.DirectoryName $pathPart)) }
        if (Test-Path -LiteralPath $targetFile -PathType Container) {
            if ($parts.Count -eq 1) { continue }
            $directoryTarget = Join-Path $targetFile 'README.md'
            if (-not (Test-Path -LiteralPath $directoryTarget -PathType Leaf)) { $directoryTarget = Join-Path $targetFile 'index.md' }
            $targetFile = $directoryTarget
        }
        if (-not (Test-Path -LiteralPath $targetFile -PathType Leaf)) {
            $errors.Add("Link interno quebrado em $($markdownFile.FullName): $target.")
            continue
        }
        if ($parts.Count -gt 1 -and -not [string]::IsNullOrWhiteSpace($parts[1])) {
            $anchor = [uri]::UnescapeDataString($parts[1]).ToLowerInvariant()
            $targetText = Get-Content -Raw -Encoding UTF8 $targetFile
            $slugs = Get-MarkdownHeadingSlugs $targetText
            if (@($slugs) -notcontains $anchor) { $errors.Add("Ancora interna nao encontrada em $($targetFile): #$anchor.") }
        }
    }
}

$sourcePattern = '(?<![A-Za-z0-9])(?:src|scripts|assets)/[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*\.(?:xaml|cs|ps1|ico|md)'
$sourceEvidence = @((Get-Content -Raw -Encoding UTF8 $tokenPath)) + @($markdownFiles | ForEach-Object { Get-Content -Raw -Encoding UTF8 $_.FullName })
$sourceText = $sourceEvidence -join [Environment]::NewLine
$sourcePaths = [regex]::Matches($sourceText, $sourcePattern, [Text.RegularExpressions.RegexOptions]::IgnoreCase) |
    ForEach-Object { $_.Value.Replace('/', '\') } | Sort-Object -Unique
foreach ($sourcePath in $sourcePaths) {
    $repoSourcePath = Join-Path $repoRoot $sourcePath
    $packageSourcePath = Join-Path $packageRoot $sourcePath
    if (-not (Test-Path -LiteralPath $repoSourcePath -PathType Leaf) -and -not (Test-Path -LiteralPath $packageSourcePath -PathType Leaf)) {
        $errors.Add("Referencia de fonte ausente no repositorio: $sourcePath.")
    }
}

$catalogColors = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
foreach ($themeName in @('dark', 'light', 'brand')) {
    $primitiveSet = $tokens.colors.primitives.$themeName
    foreach ($primitive in $primitiveSet.PSObject.Properties) { [void]$catalogColors.Add([string]$primitive.Value.value) }
}
foreach ($fallback in $tokens.colors.fallbackLiterals.values.PSObject.Properties) { [void]$catalogColors.Add([string]$fallback.Value) }
$sourceColorFiles = @(
    'src/NocturneMacro.App/MainWindow.xaml', 'src/NocturneMacro.App/MainWindow.xaml.cs',
    'src/NocturneMacro.App/App.xaml', 'src/NocturneMacro.App/InputPromptWindow.cs',
    'scripts/generate-icon.ps1'
)
foreach ($relativePath in $sourceColorFiles) {
    $absolutePath = Join-Path $repoRoot $relativePath
    if (-not (Test-Path -LiteralPath $absolutePath -PathType Leaf)) { $errors.Add("Arquivo de auditoria ausente: $relativePath."); continue }
    $sourceText = Get-Content -Raw -Encoding UTF8 $absolutePath
    foreach ($match in [regex]::Matches($sourceText, '#[0-9A-Fa-f]{6}')) {
        if (-not $catalogColors.Contains($match.Value)) { $errors.Add("Cor literal da fonte nao catalogada: $($match.Value) em $relativePath.") }
    }
}

foreach ($xamlFile in (Get-ChildItem -LiteralPath $packageRoot -Filter '*.xaml' -Recurse -File)) {
    try {
        $xmlDocument = [xml]::new()
        $xmlDocument.Load($xamlFile.FullName)
    } catch {
        $errors.Add("XML/XAML malformado em $($xamlFile.FullName): $($_.Exception.Message)")
    }
}
$projectFile = Join-Path $packageRoot 'examples/wpf/Nocturne.DesignSystem.Example.csproj'
try {
    $projectXml = [xml]::new()
    $projectXml.Load($projectFile)
} catch {
    $errors.Add("Projeto WPF malformado: $($_.Exception.Message)")
}

$webJs = Get-Content -Raw -Encoding UTF8 (Join-Path $packageRoot 'examples/web/nocturne.js')
if ($webJs -match 'previous\s*===\s*nowMs') { $errors.Add('A animacao de morcegos reinicializa a posicao a cada quadro.') }
$declaredCss = [regex]::Matches($css, '--theme-[a-z0-9-]+\s*:') |
    ForEach-Object { $_.Value -replace '\s*:', '' } | Sort-Object -Unique
$usedNames = [regex]::Matches($css, 'var\((--theme-[a-z0-9-]+)\)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
foreach ($usedName in $usedNames) {
    if ($declaredCss -notcontains $usedName) { $errors.Add("Variavel CSS usada sem declaracao: $usedName.") }
}

if ($errors.Count -gt 0) {
    Write-Host ''
    $errors | ForEach-Object { Write-Host "ERRO: $_" -ForegroundColor Red }
    Write-Host "Falha: $($errors.Count) problema(s) encontrado(s)." -ForegroundColor Red
    exit 1
}

Write-Host "Pacote consistente: 41 tokens por tema; $componentCount grupos no JSON e $componentDocumentCount componentes documentados; links locais, cores de fonte e referencias ao codigo conferidos." -ForegroundColor Green

