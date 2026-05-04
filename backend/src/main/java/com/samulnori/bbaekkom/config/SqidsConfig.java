package com.samulnori.bbaekkom.config;

import org.sqids.Sqids;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SqidsConfig {

    @Value("${sqids.min-length}")
    private int minLength;

    @Value("${sqids.alphabet}")
    private String alphabet;

    @Bean
    public Sqids sqids() {
        return Sqids.builder()
                .minLength(minLength)
                .alphabet(alphabet)
                .build();
    }
}
