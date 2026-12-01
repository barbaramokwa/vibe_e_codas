package com.biblioteca.membros;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/membros")
public class MembroController {

    private final MembroRepository repository;

    public MembroController(MembroRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Membro criar(@RequestBody Membro membro) {
        membro.id = null;
        return repository.save(membro);
    }

    @GetMapping
    public List<Membro> listar() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public Membro buscar(@PathVariable Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Membro não encontrado"));
    }
}
