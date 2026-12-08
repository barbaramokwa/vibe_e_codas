package com.biblioteca.emprestimos;

import java.time.LocalDate;
import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/emprestimos")
public class EmprestimoController {

    private final EmprestimoRepository repository;
    private final RestClient livros;
    private final RestClient membros;

    public EmprestimoController(EmprestimoRepository repository,
                                @Qualifier("livrosClient") RestClient livros,
                                @Qualifier("membrosClient") RestClient membros) {
        this.repository = repository;
        this.livros = livros;
        this.membros = membros;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Emprestimo emprestar(@RequestBody PedidoEmprestimo pedido) {
        try {
            // 1. O membro existe? (chamada ao serviço de membros)
            membros.get().uri("/membros/{id}", pedido.membroId())
                    .retrieve().body(MembroDto.class);

            // 2. O livro existe e está disponível? (chamada ao serviço de livros)
            LivroDto livro = livros.get().uri("/livros/{id}", pedido.livroId())
                    .retrieve().body(LivroDto.class);
            if (livro == null || !livro.disponivel()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Livro já está emprestado");
            }

            // 3. Marca o livro como indisponível
            livros.put().uri("/livros/{id}/disponibilidade?valor=false", pedido.livroId())
                    .retrieve().toBodilessEntity();

        } catch (HttpClientErrorException.NotFound e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro ou membro não encontrado");
        } catch (ResourceAccessException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Serviço indisponível no momento");
        }

        // 4. Registra o empréstimo
        Emprestimo emprestimo = new Emprestimo();
        emprestimo.livroId = pedido.livroId();
        emprestimo.membroId = pedido.membroId();
        emprestimo.dataEmprestimo = LocalDate.now();
        emprestimo.status = "APROVADO";
        emprestimo.dataPrevista = LocalDate.now().plusDays(14);
        return repository.save(emprestimo);
    }

    @PostMapping("/{id}/devolucao")
    public Emprestimo devolver(@PathVariable Long id) {
        Emprestimo emprestimo = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empréstimo não encontrado"));
        if ("PENDENTE".equals(emprestimo.status) || "REJEITADO".equals(emprestimo.status)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Empréstimo não foi aprovado");
        }
        if (emprestimo.dataDevolucao != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Livro já foi devolvido");
        }

        try {
            livros.put().uri("/livros/{id}/disponibilidade?valor=true", emprestimo.livroId)
                    .retrieve().toBodilessEntity();
        } catch (ResourceAccessException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Serviço de livros indisponível");
        }

        emprestimo.dataDevolucao = LocalDate.now();
        return repository.save(emprestimo);
    }

    // Cliente pede; o livro só é reservado quando a bibliotecária aprova
    @PostMapping("/solicitacoes")
    @ResponseStatus(HttpStatus.CREATED)
    public Emprestimo solicitar(@RequestBody PedidoEmprestimo pedido) {
        Emprestimo e = new Emprestimo();
        e.livroId = pedido.livroId();
        e.membroId = pedido.membroId();
        e.status = "PENDENTE";
        return repository.save(e);
    }

    @PostMapping("/{id}/aprovar")
    public Emprestimo aprovar(@PathVariable Long id) {
        Emprestimo e = pendente(id);
        LivroDto livro = livros.get().uri("/livros/{id}", e.livroId).retrieve().body(LivroDto.class);
        if (livro == null || !livro.disponivel()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Livro já está emprestado");
        }
        livros.put().uri("/livros/{id}/disponibilidade?valor=false", e.livroId).retrieve().toBodilessEntity();
        e.status = "APROVADO";
        e.dataPrevista = LocalDate.now().plusDays(14);
        e.dataEmprestimo = LocalDate.now();
        return repository.save(e);
    }

    @PostMapping("/{id}/rejeitar")
    public Emprestimo rejeitar(@PathVariable Long id) {
        Emprestimo e = pendente(id);
        e.status = "REJEITADO";
        return repository.save(e);
    }

    private Emprestimo pendente(Long id) {
        Emprestimo e = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido não encontrado"));
        if (!"PENDENTE".equals(e.status)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pedido já foi respondido");
        }
        return e;
    }

    @PutMapping("/{id}")
    public Emprestimo editar(@PathVariable Long id, @RequestBody PedidoEmprestimo pedido) {
        Emprestimo e = buscar(id);
        if (emAberto(e) && !e.livroId.equals(pedido.livroId())) {
            // Troca de livro: reserva o novo e libera o antigo
            LivroDto novo = livros.get().uri("/livros/{id}", pedido.livroId()).retrieve().body(LivroDto.class);
            if (novo == null || !novo.disponivel()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Livro já está emprestado");
            }
            marcar(pedido.livroId(), false);
            marcar(e.livroId, true);
        }
        e.livroId = pedido.livroId();
        e.membroId = pedido.membroId();
        return repository.save(e);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        Emprestimo e = buscar(id);
        if (emAberto(e)) {
            marcar(e.livroId, true);
        }
        repository.delete(e);
    }

    private Emprestimo buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empréstimo não encontrado"));
    }

    // Aprovado (ou antigo, sem status) e ainda não devolvido
    private boolean emAberto(Emprestimo e) {
        return e.dataDevolucao == null && (e.status == null || "APROVADO".equals(e.status));
    }

    private void marcar(Long livroId, boolean disponivel) {
        livros.put().uri("/livros/{id}/disponibilidade?valor={v}", livroId, disponivel)
                .retrieve().toBodilessEntity();
    }

    @GetMapping
    public List<Emprestimo> listar() {
        return repository.findAll();
    }
}
