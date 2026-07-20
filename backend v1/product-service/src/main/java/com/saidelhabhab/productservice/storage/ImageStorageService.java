package com.saidelhabhab.productservice.storage;

import org.springframework.web.multipart.MultipartFile;

/**
 * Everything above this interface — ProductImageService, ProductService,
 * the controllers — talks only to this contract, never to a filesystem or
 * a cloud SDK directly. Migrating from local disk to S3/MinIO/Cloudinary
 * later means writing one new implementation of this interface and
 * swapping the bean; nothing else in the service changes.
 */
public interface ImageStorageService {

    /**
     * Validates, stores the file under the given subfolder (e.g.
     * "products"), and returns the publicly-reachable URL to save as
     * ProductImage.imageUrl. Throws InvalidImageException for anything
     * that fails validation (bad extension, bad mime type, oversized,
     * empty).
     */
    String store(MultipartFile file, String subfolder);

    /**
     * Best-effort delete of the file backing this URL. Silently does
     * nothing for a URL this implementation doesn't own (e.g. an external
     * image URL added through the JSON API) — deleting is a cleanup nicety,
     * never something that should fail the caller's request.
     */
    void deleteIfManaged(String imageUrl);
}
