$javac = "C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot\bin\javac.exe"
$baseDir = "D:\New school\Education-website\backend"
$libJars = (Get-ChildItem "$baseDir\BOOT-INF\lib\*.jar").FullName
$cpParts = @("$baseDir\target\classes") + $libJars
$cp = $cpParts -join ";"

# Collect source files — quote paths with spaces
$srcFiles = Get-ChildItem -Recurse "$baseDir\src\main\java" -Filter "*.java" |
            Select-Object -ExpandProperty FullName

Write-Host "Compiling $($srcFiles.Count) source files..."

# Build argfile content — each item on its own line, quoted
$lines = New-Object System.Collections.Generic.List[string]
$cpNorm = $cp.Replace('\', '/')
$baseDirNorm = $baseDir.Replace('\', '/')

$lines.Add("-cp")
$lines.Add('"' + $cpNorm + '"')
$lines.Add("-processorpath")
$lines.Add('"' + $cpNorm + '"')
$lines.Add("-d")
$lines.Add('"' + "$baseDirNorm/target/classes" + '"')
foreach ($f in $srcFiles) {
    $lines.Add('"' + $f.Replace('\', '/') + '"')
}

$argFile = "$baseDir\javac.args"
[System.IO.File]::WriteAllLines($argFile, $lines, [System.Text.Encoding]::ASCII)

# Run javac with the argfile
$output = & $javac "@$argFile" 2>&1
if ($output) { $output | Select-Object -First 80 | ForEach-Object { Write-Host $_ } }
Write-Host "ExitCode: $LASTEXITCODE"
