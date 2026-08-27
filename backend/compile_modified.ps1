Set-Location "D:\New school\Education-website\backend"

$javac = "C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot\bin\javac.exe"
$libJars = (Get-ChildItem "BOOT-INF\lib\*.jar").FullName
$cp = (@("target\classes") + $libJars) -join ";"

# Only compile the files we modified/created
$targetFiles = @(
    "src\main\java\com\school\lms\entity\School.java",
    "src\main\java\com\school\lms\entity\User.java",
    "src\main\java\com\school\lms\entity\Chapter.java",
    "src\main\java\com\school\lms\repository\SchoolRepository.java",
    "src\main\java\com\school\lms\repository\UserRepository.java",
    "src\main\java\com\school\lms\repository\ChapterRepository.java",
    "src\main\java\com\school\lms\dto\SchoolDto.java",
    "src\main\java\com\school\lms\dto\AuthResponse.java",
    "src\main\java\com\school\lms\dto\SignupRequest.java",
    "src\main\java\com\school\lms\dto\AdminStudentDto.java",
    "src\main\java\com\school\lms\service\SchoolService.java",
    "src\main\java\com\school\lms\service\AuthService.java",
    "src\main\java\com\school\lms\service\CourseService.java",
    "src\main\java\com\school\lms\service\TeacherService.java",
    "src\main\java\com\school\lms\service\AdminService.java",
    "src\main\java\com\school\lms\controller\SchoolController.java",
    "src\main\java\com\school\lms\controller\AdminController.java",
    "src\main\java\com\school\lms\controller\TeacherController.java",
    "src\main\java\com\school\lms\config\DataInitializer.java",
    "src\main\java\com\school\lms\exception\GlobalExceptionHandler.java"
) | ForEach-Object { Join-Path (Get-Location) $_ }

Write-Host "Compiling $($targetFiles.Count) modified files..."

# Write argfile
$argLines = @("-cp", $cp, "-processorpath", $cp, "-d", "target\classes") + $targetFiles
$argFile = Join-Path (Get-Location) "javac_mod.args"
[System.IO.File]::WriteAllText($argFile, ($argLines -join "`n"), [System.Text.Encoding]::ASCII)

# Compile
$output = & $javac "@$argFile" 2>&1
if ($output) {
    $output | ForEach-Object { Write-Host $_ }
}
Write-Host "`nExitCode: $LASTEXITCODE"
if ($LASTEXITCODE -eq 0) {
    Write-Host "SUCCESS: All modified files compiled without errors."
} else {
    Write-Host "ERRORS found above."
}
