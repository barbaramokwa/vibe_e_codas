@echo off
echo Iniciando os 3 servicos (cada um abre em uma janela). Aguarde...
start "livros" cmd /k "cd /d %~dp0livros && mvn spring-boot:run"
start "membros" cmd /k "cd /d %~dp0membros && mvn spring-boot:run"
start "emprestimos" cmd /k "cd /d %~dp0emprestimos && mvn spring-boot:run"
echo Abrindo a biblioteca em 40 segundos...
timeout /t 40 /nobreak >nul
start "" "%~dp0frontend\index.html"
