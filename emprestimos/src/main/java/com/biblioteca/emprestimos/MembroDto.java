package com.biblioteca.emprestimos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record MembroDto(Long id, String nome, String email) {
}
