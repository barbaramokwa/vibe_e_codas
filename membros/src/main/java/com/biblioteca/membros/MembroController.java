package com.biblioteca.membros;

import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/membros")
public class MembroController {

    private final MembroRepository repository;

    private final RestClient emprestimos;

    public MembroController(MembroRepository repository,
                            @Value("${emprestimos.url:http://localhost:8083}") String url) {
        this.emprestimos = RestClient.builder().baseUrl(url).build();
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

    @PutMapping("/{id}")
    public Membro editar(@PathVariable Long id, @RequestBody Membro dados) {
        Membro atual = buscar(id);
        atual.nome = dados.nome;
        atual.email = dados.email;
        if (dados.imagem != null) {
            atual.imagem = dados.imagem; // sem nova imagem, mantém a antiga
        }
        return repository.save(atual);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        Membro membro = buscar(id);
        if (temEmprestimoAberto(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Membro tem empréstimo em aberto");
        }
        repository.delete(membro);
    }

    // Pergunta ao serviço de empréstimos antes de excluir
    private boolean temEmprestimoAberto(Long membroId) {
        try {
            List<?> lista = emprestimos.get().uri("/emprestimos").retrieve().body(List.class);
            return lista != null && lista.stream().map(o -> (Map<?, ?>) o).anyMatch(e ->
                    ((Number) e.get("membroId")).longValue() == membroId && e.get("dataDevolucao") == null && !"REJEITADO".equals(e.get("status")));
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Serviço de empréstimos indisponível");
        }
    }
}
