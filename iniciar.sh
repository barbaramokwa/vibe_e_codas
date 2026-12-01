#!/bin/bash
# Inicia os 3 servicos e abre a interface. Ctrl+C encerra tudo.
cd "$(dirname "$0")"
trap 'kill 0' EXIT
(cd livros && mvn -q spring-boot:run) &
(cd membros && mvn -q spring-boot:run) &
(cd emprestimos && mvn -q spring-boot:run) &
echo "Iniciando os servicos... aguarde cerca de 40 segundos."
sleep 40
(xdg-open frontend/index.html || open frontend/index.html) 2>/dev/null
wait
