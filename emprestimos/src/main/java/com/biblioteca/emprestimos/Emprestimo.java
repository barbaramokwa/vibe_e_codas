package com.biblioteca.emprestimos;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import java.time.LocalDate;

// Guarda apenas os IDs: os dados de livro e membro pertencem a outros serviços.
@Entity
public class Emprestimo {
    @Id
    @GeneratedValue
    public Long id;
    public Long livroId;
    public Long membroId;
    public LocalDate dataEmprestimo;
    public LocalDate dataDevolucao;
}
