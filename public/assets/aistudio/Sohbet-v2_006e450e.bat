@echo off
set "APP_URL=https://ais-dev-rnevisisbgbs6xldnn4drq-1023560755140.europe-west2.run.app"
where msedge >nul 2>&1 && (start "" msedge --app="%APP_URL%" & exit /b)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" & exit /b)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" & exit /b)
where chrome >nul 2>&1 && (start "" chrome --app="%APP_URL%" & exit /b)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" & exit /b)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" & exit /b)
start "" "%APP_URL%"