package com.saidelhabhab.productservice.storage;

import com.saidelhabhab.productservice.config.StorageProperties;
import com.saidelhabhab.productservice.exception.InvalidImageException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Stores product images on local disk, outside the packaged application
 * (a relative "uploads/" directory next to wherever the service runs, or
 * an absolute path if storage.root-dir is configured as one).
 *
 * Everything here is deliberately mundane on purpose: real file I/O,
 * UUID filenames, and no cleverness that would need re-implementing for
 * S3/MinIO later — that's the point of hiding it behind
 * ImageStorageService.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class LocalImageStorageService implements ImageStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");

    // Keyed by extension so a mismatched "renamed .exe to .jpg" upload is
    // caught even though the extension alone looks fine — we check both.
    private static final Map<String, Set<String>> ALLOWED_CONTENT_TYPES = Map.of(
            "jpg", Set.of("image/jpeg"),
            "jpeg", Set.of("image/jpeg"),
            "png", Set.of("image/png"),
            "webp", Set.of("image/webp")
    );

    private final StorageProperties properties;

    @Override
    public String store(MultipartFile file, String subfolder) {
        validate(file);

        String extension = extensionOf(file);
        Path targetDir = rootPath().resolve(sanitizeSubfolder(subfolder)).normalize();
        ensureWithinRoot(targetDir);

        try {
            Files.createDirectories(targetDir);
        } catch (IOException e) {
            throw new InvalidImageException("Could not prepare storage directory: " + e.getMessage());
        }

        // UUID filenames: never trust the original filename (no path
        // traversal, no collisions, nothing an attacker chose). Loop on
        // the extremely unlikely UUID collision rather than ever
        // overwriting an existing file.
        Path targetFile;
        String filename;
        do {
            filename = UUID.randomUUID() + "." + extension;
            targetFile = targetDir.resolve(filename);
        } while (Files.exists(targetFile));

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, targetFile, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new InvalidImageException("Failed to store image: " + e.getMessage());
        }

        return properties.getBaseUrl() + "/" + sanitizeSubfolder(subfolder) + "/" + filename;
    }

    @Override
    public void deleteIfManaged(String imageUrl) {
        if (imageUrl == null || !imageUrl.startsWith(properties.getBaseUrl())) {
            // Not a file we stored (e.g. an external URL added via the
            // JSON API) — nothing for us to clean up.
            return;
        }

        String relative = imageUrl.substring(properties.getBaseUrl().length()).replaceFirst("^/", "");
        Path target = rootPath().resolve(relative).normalize();

        if (!target.startsWith(rootPath())) {
            log.warn("Refusing to delete a path outside the storage root: {}", imageUrl);
            return;
        }

        try {
            Files.deleteIfExists(target);
        } catch (IOException e) {
            log.warn("Failed to delete stored image at {} — leaving the file in place.", target, e);
        }
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidImageException("The uploaded file is empty");
        }

        if (file.getSize() > properties.getMaxFileSizeBytes()) {
            throw new InvalidImageException(
                    "File exceeds the maximum allowed size of " + (properties.getMaxFileSizeBytes() / (1024 * 1024)) + "MB");
        }

        String extension = extensionOf(file);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new InvalidImageException(
                    "Unsupported file extension: ." + extension + " — allowed: " + ALLOWED_EXTENSIONS);
        }

        String contentType = file.getContentType();
        Set<String> allowedForExtension = ALLOWED_CONTENT_TYPES.get(extension);
        if (contentType == null || !allowedForExtension.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new InvalidImageException(
                    "File content type (" + contentType + ") does not match its extension (." + extension + ")");
        }
    }

    private String extensionOf(MultipartFile file) {
        String original = file.getOriginalFilename();
        if (original == null || !original.contains(".")) {
            throw new InvalidImageException("Uploaded file has no extension");
        }
        return original.substring(original.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    }

    private String sanitizeSubfolder(String subfolder) {
        // Only plain folder names like "products" are expected — strip
        // anything that could climb out of the storage root.
        String cleaned = subfolder.replaceAll("[^a-zA-Z0-9_-]", "");
        if (cleaned.isBlank()) {
            throw new InvalidImageException("Invalid storage subfolder");
        }
        return cleaned;
    }

    private Path rootPath() {
        return Path.of(properties.getRootDir()).toAbsolutePath().normalize();
    }

    private void ensureWithinRoot(Path candidate) {
        if (!candidate.startsWith(rootPath())) {
            throw new InvalidImageException("Invalid storage path");
        }
    }
}
