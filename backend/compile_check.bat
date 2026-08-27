@echo off
setlocal EnableDelayedExpansion

set "JAVA=C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot\bin\javac.exe"
set "BASE=D:\New school\Education-website\backend"
set "OUTDIR=%BASE%\target\classes"

:: Build classpath from lib jars
set "CP=%OUTDIR%"
for %%J in ("%BASE%\BOOT-INF\lib\*.jar") do set "CP=!CP!;%%~fJ"

:: Write args file with quoted paths
set "ARGS=%BASE%\javac_mod.args"
echo -cp > "%ARGS%"
echo "%CP%" >> "%ARGS%"
echo -processorpath >> "%ARGS%"
echo "%CP%" >> "%ARGS%"
echo -d >> "%ARGS%"
echo "%OUTDIR%" >> "%ARGS%"

:: Add source files
for %%F in (
  "%BASE%\src\main\java\com\school\lms\entity\School.java"
  "%BASE%\src\main\java\com\school\lms\entity\User.java"
  "%BASE%\src\main\java\com\school\lms\entity\Chapter.java"
  "%BASE%\src\main\java\com\school\lms\repository\SchoolRepository.java"
  "%BASE%\src\main\java\com\school\lms\repository\UserRepository.java"
  "%BASE%\src\main\java\com\school\lms\repository\ChapterRepository.java"
  "%BASE%\src\main\java\com\school\lms\dto\SchoolDto.java"
  "%BASE%\src\main\java\com\school\lms\dto\AuthResponse.java"
  "%BASE%\src\main\java\com\school\lms\dto\SignupRequest.java"
  "%BASE%\src\main\java\com\school\lms\dto\AdminStudentDto.java"
  "%BASE%\src\main\java\com\school\lms\service\SchoolService.java"
  "%BASE%\src\main\java\com\school\lms\service\AuthService.java"
  "%BASE%\src\main\java\com\school\lms\service\CourseService.java"
  "%BASE%\src\main\java\com\school\lms\service\TeacherService.java"
  "%BASE%\src\main\java\com\school\lms\service\AdminService.java"
  "%BASE%\src\main\java\com\school\lms\controller\SchoolController.java"
  "%BASE%\src\main\java\com\school\lms\controller\AdminController.java"
  "%BASE%\src\main\java\com\school\lms\controller\TeacherController.java"
  "%BASE%\src\main\java\com\school\lms\config\DataInitializer.java"
  "%BASE%\src\main\java\com\school\lms\exception\GlobalExceptionHandler.java"
) do echo "%%~fF" >> "%ARGS%"

echo Compiling with argfile...
"%JAVA%" @"%ARGS%"
echo ExitCode: %ERRORLEVEL%
if %ERRORLEVEL% == 0 (
    echo SUCCESS: All modified files compiled without errors.
) else (
    echo ERRORS found above.
)
