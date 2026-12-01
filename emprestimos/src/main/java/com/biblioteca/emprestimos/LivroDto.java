package com.biblioteca.emprestimos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record LivroDto(Long id, String titulo, String autor, boolean disponivel) {
}
