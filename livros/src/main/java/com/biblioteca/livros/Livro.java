package com.biblioteca.livros;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;

// Campos públicos para manter o exemplo curto (em projeto real, use getters/setters ou records + DTOs).
@Entity
public class Livro {
    @Id
    @GeneratedValue
    public Long id;
    public String titulo;
    public String autor;
    @Column(length = 1000000)
    public String imagem; // capa em base64 (data URL)
    public boolean disponivel = true;
}
