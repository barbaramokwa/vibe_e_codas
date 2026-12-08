package com.biblioteca.livros;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/livros")
public class LivroController {

    private final LivroRepository repository;

    public LivroController(LivroRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Livro criar(@RequestBody Livro livro) {
        livro.id = null;
        livro.disponivel = true;
        return repository.save(livro);
    }

    @GetMapping
    public List<Livro> listar() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public Livro buscar(@PathVariable Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Livro não encontrado"));
    }

    // Chamado pelo serviço de empréstimos para marcar o livro como emprestado/devolvido
    @PutMapping("/{id}/disponibilidade")
    public Livro alterarDisponibilidade(@PathVariable Long id, @RequestParam boolean valor) {
        Livro livro = buscar(id);
        livro.disponivel = valor;
        return repository.save(livro);
    }

    @PutMapping("/{id}")
    public Livro editar(@PathVariable Long id, @RequestBody Livro dados) {
        Livro atual = buscar(id);
        atual.titulo = dados.titulo;
        atual.autor = dados.autor;
        if (dados.imagem != null) {
            atual.imagem = dados.imagem; // sem nova imagem, mantém a antiga
        }
        return repository.save(atual);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        Livro livro = buscar(id);
        if (!livro.disponivel) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Livro está emprestado");
        }
        repository.delete(livro);
    }
}
