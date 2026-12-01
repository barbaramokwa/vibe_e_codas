package com.biblioteca.membros;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class AuthController {

    public record Credenciais(String usuario, String senha) {
    }

    @Value("${biblioteca.usuario}")
    private String usuario;

    @Value("${biblioteca.senha}")
    private String senha;

    @PostMapping("/login")
    public Map<String, String> login(@RequestBody Credenciais c) {
        if (usuario.equals(c.usuario()) && senha.equals(c.senha())) {
            return Map.of("nome", "Bibliotecária");
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos");
    }
}
