package com.biblioteca.membros;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class AuthController {

    public record Credenciais(String usuario, String senha) {
    }

    public record Cadastro(String nome, String email, String senha) {
    }

    private final MembroRepository repository;

    @Value("${biblioteca.usuario}")
    private String usuario;

    @Value("${biblioteca.senha}")
    private String senha;

    public AuthController(MembroRepository repository) {
        this.repository = repository;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Credenciais c) {
        if (usuario.equals(c.usuario()) && senha.equals(c.senha())) {
            return Map.of("nome", "Bibliotecária", "papel", "ADMIN", "id", 0);
        }
        for (Membro m : repository.findAll()) {
            if (m.senhaHash != null && m.email.equalsIgnoreCase(c.usuario()) && confere(c.senha(), m.senhaHash)) {
                return Map.of("nome", m.nome, "papel", "CLIENTE", "id", m.id);
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos");
    }

    @PostMapping("/cadastro")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> cadastrar(@RequestBody Cadastro c) {
        if (c.nome() == null || c.email() == null || c.senha() == null || c.senha().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados inválidos");
        }
        if (repository.findAll().stream().anyMatch(m -> c.email().equalsIgnoreCase(m.email))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado");
        }
        Membro m = new Membro();
        m.nome = c.nome();
        m.email = c.email();
        byte[] sal = new byte[16];
        new SecureRandom().nextBytes(sal);
        m.senhaHash = Base64.getEncoder().encodeToString(sal) + ":" + hash(c.senha(), sal);
        repository.save(m);
        return Map.of("nome", m.nome, "papel", "CLIENTE", "id", m.id);
    }

    private boolean confere(String digitada, String guardada) {
        String[] p = guardada.split(":");
        return digitada != null && hash(digitada, Base64.getDecoder().decode(p[0])).equals(p[1]);
    }

    private String hash(String texto, byte[] sal) {
        try {
            PBEKeySpec spec = new PBEKeySpec(texto.toCharArray(), sal, 65536, 256);
            return Base64.getEncoder().encodeToString(
                    SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
