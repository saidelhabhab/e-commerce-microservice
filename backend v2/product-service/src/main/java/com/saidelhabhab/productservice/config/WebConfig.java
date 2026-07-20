package com.saidelhabhab.productservice.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

/**
 * Serves everything under storage.root-dir at /uploads/**, matching the
 * public URLs ImageStorageService generates
 * (baseUrl + "/" + subfolder + "/" + filename, e.g.
 * http://localhost:8081/uploads/products/&lt;uuid&gt;.jpg).
 */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final StorageProperties storageProperties;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String absoluteRoot = Path.of(storageProperties.getRootDir()).toAbsolutePath().normalize().toString();

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + absoluteRoot + "/");
    }
}
