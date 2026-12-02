package com.autosam.api.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;

/**
 * Expone los archivos subidos en {@code /uploads/**} como recursos estáticos
 * (Fase 1 · Módulo 2.3). La ruta física se toma de {@code app.storage.path}.
 */
@Configuration
public class StorageConfig implements WebMvcConfigurer {

    private final String storagePath;

    public StorageConfig(@Value("${app.storage.path:./data/uploads}") String storagePath) {
        this.storagePath = storagePath;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = Paths.get(storagePath).toAbsolutePath().normalize().toUri().toString();
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location);
    }
}
