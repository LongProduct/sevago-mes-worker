@echo off
rem SEVAGO Worker Portable - Windows launcher (Firefox preferred, then Edge/Chrome).
rem Runs from file:// - no web server, no Python/Node needed. Add --kiosk for fullscreen kiosk.
setlocal
set "APP=%~dp0app\index.html"
if not exist "%APP%" (
  echo Khong tim thay app\index.html. Hay giai nen day du thu muc SEVAGO-Worker-Portable.
  pause
  exit /b 1
)
set "MODE=-new-window"
if /i "%~1"=="--kiosk" set "MODE=--kiosk"
for %%F in ("%ProgramFiles%\Mozilla Firefox\firefox.exe" "%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe" "%LocalAppData%\Mozilla Firefox\firefox.exe") do (
  if exist %%F (
    start "" %%F %MODE% "%APP%"
    exit /b 0
  )
)
for %%F in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe") do (
  if exist %%F (
    if /i "%~1"=="--kiosk" (start "" %%F --kiosk "%APP%") else (start "" %%F --new-window "%APP%")
    exit /b 0
  )
)
start "" "%APP%"
exit /b 0
