package com.biblioteca.emprestimos;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class ClientesConfig {

    @Bean
    @Qualifier("livrosClient")
    RestClient livrosClient(@Value("${livros.url}") String url) {
        return RestClient.builder().baseUrl(url).build();
    }

    @Bean
    @Qualifier("membrosClient")
    RestClient membrosClient(@Value("${membros.url}") String url) {
        return RestClient.builder().baseUrl(url).build();
    }
}
