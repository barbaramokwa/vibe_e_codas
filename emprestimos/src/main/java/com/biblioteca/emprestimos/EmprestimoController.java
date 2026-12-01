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
        return repository.save(emprestimo);
    }

    @PostMapping("/{id}/devolucao")
    public Emprestimo devolver(@PathVariable Long id) {
        Emprestimo emprestimo = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Empréstimo não encontrado"));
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

    @GetMapping
    public List<Emprestimo> listar() {
        return repository.findAll();
    }
}
