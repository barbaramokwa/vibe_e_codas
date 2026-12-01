# Biblioteca com microsserviços (Java + Spring Boot)

Três serviços independentes, cada um com seu próprio banco H2 em memória:

| Serviço     | Porta | Responsabilidade                                   |
|-------------|-------|----------------------------------------------------|
| livros      | 8081  | Cadastro de livros e controle de disponibilidade   |
| membros     | 8082  | Cadastro de membros                                |
| emprestimos | 8083  | Registra empréstimos/devoluções, consulta os outros dois via REST |

## Requisitos
- Java 17+ e Maven 3.9+ (ou apenas Docker)

## Jeito mais fácil (precisa de Java 17+ e Maven)
- Windows: dê dois cliques em `iniciar.bat`
- Linux/Mac: `./iniciar.sh`

Iniciam os 3 serviços e abrem a interface sozinhos.

## Rodar com Docker Compose
    docker compose up --build

## Rodar sem Docker (3 terminais)
    cd livros && mvn spring-boot:run
    cd membros && mvn spring-boot:run
    cd emprestimos && mvn spring-boot:run

## Testando
    # cadastrar livro e membro
    curl -X POST localhost:8081/livros -H "Content-Type: application/json" \
         -d '{"titulo":"Dom Casmurro","autor":"Machado de Assis"}'
    curl -X POST localhost:8082/membros -H "Content-Type: application/json" \
         -d '{"nome":"Maria","email":"maria@email.com"}'

    # emprestar
    curl -X POST localhost:8083/emprestimos -H "Content-Type: application/json" \
         -d '{"livroId":1,"membroId":1}'

    # tentar emprestar de novo -> 409 (livro já emprestado)
    curl -i -X POST localhost:8083/emprestimos -H "Content-Type: application/json" \
         -d '{"livroId":1,"membroId":1}'

    # devolver
    curl -X POST localhost:8083/emprestimos/1/devolucao

    # ver estado
    curl localhost:8081/livros
    curl localhost:8083/emprestimos

## Próximos passos
1. Trocar H2 por PostgreSQL (um banco por serviço)
2. Adicionar um API Gateway (Spring Cloud Gateway)
3. Criar um serviço de notificações com RabbitMQ (aviso de atraso)
4. Adicionar timeout/retry (Resilience4j) nas chamadas entre serviços

## Interface web
Abra `frontend/index.html` no navegador (duplo clique). Com os 3 serviços rodando,
você cadastra livros e membros, faz empréstimos e devoluções. As bolinhas no topo
mostram quais serviços estão no ar.
Se mudar as portas, edite o objeto `API` no começo do script do arquivo.

## Login e imagens
- Login da interface: usuário `bibliotecaria`, senha `biblioteca123` (definidos em `membros/src/main/resources/application.properties`).
- Capa do livro e foto do membro são opcionais; a página reduz a imagem antes de enviar e ela é guardada no próprio banco do serviço (livros ou membros).
- Atenção: o login protege a interface, mas as APIs ainda não exigem autenticação. O próximo passo seria Spring Security + JWT com um API Gateway.

## Banco de dados: MySQL instalado no computador
1. Instale o MySQL Server 8 (https://dev.mysql.com/downloads/installer/), guarde a senha do usuário `root` e deixe a porta 3306.
2. Confira se o serviço do MySQL está rodando.
3. Nos 3 arquivos `application.properties` (livros, membros e emprestimos), troque `SUA_SENHA_AQUI` pela senha do MySQL.
4. Rode os serviços. Os bancos `livros`, `membros` e `emprestimos` e as tabelas são criados sozinhos.

Consultas no MySQL Workbench ou no terminal (`mysql -u root -p`):

    USE livros;
    SELECT id, titulo, autor, disponivel FROM livro;

Os dados ficam guardados no MySQL e sobrevivem a reinícios.
No Docker, os serviços acessam o MySQL do seu computador por `host.docker.internal`.
