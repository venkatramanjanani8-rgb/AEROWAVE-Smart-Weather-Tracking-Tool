package com.codtech.aerowave;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

/**
 * AEROWAVE - Smart Weather Tracking Tool
 * CODTECH IT Solutions Java Development Internship (Intern ID: CIS908)
 */
@SpringBootApplication
@EnableCaching
public class AerowaveApplication {

    public static void main(String[] args) {
        SpringApplication.run(AerowaveApplication.class, args);
    }
}
