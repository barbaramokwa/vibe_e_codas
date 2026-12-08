@echo off
echo Encerrando versoes antigas...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8081,8082,8083 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Get-Process -Id $_.OwningProcess | Where-Object ProcessName -like 'java*' | Stop-Process -Force }"
echo Iniciando os 3 servicos (cada um abre em uma janela). Aguarde...
start "livros" cmd /k "cd /d %~dp0livros && mvn clean spring-boot:run"
start "membros" cmd /k "cd /d %~dp0membros && mvn clean spring-boot:run"
start "emprestimos" cmd /k "cd /d %~dp0emprestimos && mvn clean spring-boot:run"
echo Abrindo a biblioteca em 40 segundos...
timeout /t 40 /nobreak >nul
start "" "%~dp0frontend\index.html"
