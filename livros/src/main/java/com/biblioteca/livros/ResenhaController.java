package com.biblioteca.livros;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/resenhas")
public class ResenhaController {
    private final ResenhaRepository repository;

    public ResenhaController(ResenhaRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Resenha> listar(@RequestParam(required = false) Long livroId) {
        return livroId == null ? repository.findAll() : repository.findByLivroId(livroId);
    }

    @PostMapping
    public Resenha salvar(@RequestBody Resenha nova) {
        if (nova.livroId == null || nova.membroId == null || nova.estrelas < 1 || nova.estrelas > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resenha inválida");
        }
        // Uma resenha por pessoa em cada livro: enviar de novo atualiza
        nova.id = repository.findByLivroId(nova.livroId).stream()
                .filter(r -> r.membroId.equals(nova.membroId))
                .map(r -> r.id).findFirst().orElse(null);
        return repository.save(nova);
    }
}
