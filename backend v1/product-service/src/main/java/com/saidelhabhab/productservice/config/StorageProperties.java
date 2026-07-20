package com.saidelhabhab.productservice.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Backs the `storage.*` keys in application.yml.
 *
 * `rootDir` is where files actually live on disk (created if missing).
 * `baseUrl` is what gets prefixed onto a stored file's relative path to
 * build the public URL saved as ProductImage.imageUrl — e.g. rootDir
 * "uploads" + baseUrl "http://localhost:8081/uploads" + a file stored at
 * "products/&lt;uuid&gt;.jpg" yields
 * "http://localhost:8081/uploads/products/&lt;uuid&gt;.jpg".
 *
 * Swapping to S3/MinIO later means writing a new ImageStorageService
 * implementation that ignores rootDir and returns a bucket URL instead —
 * nothing outside that one class needs to change.
 */
@Component
@ConfigurationProperties(prefix = "storage")
@Data
public class StorageProperties {

    private String rootDir = "uploads";
    private String baseUrl = "http://localhost:8081/uploads";
    private long maxFileSizeBytes = 10L * 1024 * 1024;
}
