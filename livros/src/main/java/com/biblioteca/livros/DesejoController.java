package com.biblioteca.livros;

import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/desejos")
public class DesejoController {
    private final DesejoRepository desejos;

    public DesejoController(DesejoRepository desejos) {
        this.desejos = desejos;
    }

    @GetMapping
    public List<Desejo> listar() {
        return desejos.findAll();
    }

    // O mesmo livro não se repete nos favoritos do cliente
    @PostMapping("/favoritar")
    public Desejo favoritar(@RequestBody Desejo novo) {
        Desejo d = desejos.findAll().stream()
                .filter(x -> Objects.equals(x.membroId, novo.membroId)
                        && Objects.equals(x.titulo, novo.titulo) && Objects.equals(x.autor, novo.autor))
                .findFirst().orElse(novo);
        d.favorito = true;
        return desejos.save(d);
    }

    @PostMapping("/{id}/desfavoritar")
    public Desejo desfavoritar(@PathVariable Long id) {
        Desejo d = buscar(id);
        d.favorito = false;
        return desejos.save(d);
    }

    private Desejo buscar(Long id) {
        return desejos.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registro não encontrado"));
    }
}
