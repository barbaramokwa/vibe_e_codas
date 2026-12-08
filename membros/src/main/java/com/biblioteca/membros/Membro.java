package com.biblioteca.membros;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;

@Entity
public class Membro {
    @Id
    @GeneratedValue
    public Long id;
    public String nome;
    public String email;
    @com.fasterxml.jackson.annotation.JsonIgnore
    public String senhaHash; // nunca sai na API
    @Column(length = 1000000)
    public String imagem; // foto em base64 (data URL)
}
