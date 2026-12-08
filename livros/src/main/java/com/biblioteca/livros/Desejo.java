package com.biblioteca.livros;

import jakarta.persistence.*;

@Entity
public class Desejo {
    @Id @GeneratedValue
    public Long id;
    public Long membroId;
    public String titulo;
    public String autor;
    public String imagem;
    public boolean favorito;
}
