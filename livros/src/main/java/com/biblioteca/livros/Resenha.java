package com.biblioteca.livros;

import jakarta.persistence.*;

@Entity
public class Resenha {
    @Id @GeneratedValue
    public Long id;
    public Long livroId;
    public Long membroId;
    public String autor;
    public int estrelas;
    @Column(length = 2000)
    public String comentario;
}
