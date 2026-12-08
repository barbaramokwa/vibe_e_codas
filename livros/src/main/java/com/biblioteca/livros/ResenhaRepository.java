package com.biblioteca.livros;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResenhaRepository extends JpaRepository<Resenha, Long> {
    List<Resenha> findByLivroId(Long livroId);
}
