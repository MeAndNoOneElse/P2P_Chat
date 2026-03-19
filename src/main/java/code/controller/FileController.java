package code.controller;

import code.dto.AttachmentDTO;
import code.model.Attachment;
import code.service.FileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.InputStream;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private static final Logger logger = LoggerFactory.getLogger(FileController.class);

    @Autowired
    private FileStorageService fileStorageService;

    @PostMapping("/upload")
    public ResponseEntity<AttachmentDTO> uploadFile(@RequestParam("file") MultipartFile file,
                                                    @AuthenticationPrincipal UserDetails userDetails) {
        try {
            String username = userDetails != null ? userDetails.getUsername() : "anonymous";
            AttachmentDTO response = fileStorageService.storeFile(file, username);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error uploading file", e);
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/{filename:.+}")
    public ResponseEntity<Resource> serveFile(@PathVariable String filename) {
        try {
            logger.info("=== serveFile START ===");
            logger.info("Requested filename: {}", filename);

            // Extract hash from filename (remove any path/protocol if present)
            String fileHash = extractFileHash(filename);
            logger.info("Extracted fileHash: {}", fileHash);

            // Get attachment info to get file size and type
            var attachment = fileStorageService.getAttachmentByHash(fileHash);
            logger.info("Attachment found in DB: {}", attachment.isPresent());

            if (attachment.isEmpty()) {
                logger.error("Attachment NOT found in DB for hash: {}", fileHash);
                logger.info("=== serveFile END (NOT FOUND) ===");
                return ResponseEntity.notFound().build();
            }

            Attachment att = attachment.get();
            logger.info("Attachment details - fileName: {}, fileSize: {}, fileHash: {}",
                att.getFileName(), att.getFileSize(), att.getFileHash());

            // Load decrypted file stream
            logger.info("Loading encrypted file from disk...");
            InputStream inputStream = fileStorageService.loadFile(fileHash);
            logger.info("File loaded successfully");

            // Read the stream into a byte array for reliable transmission
            byte[] data = inputStream.readAllBytes();
            inputStream.close();
            logger.info("File decrypted, size: {} bytes", data.length);

            ByteArrayResource resource = new ByteArrayResource(data);
            String contentType = fileStorageService.getContentType(fileHash);
            logger.info("Content-Type: {}", contentType);

            logger.info("Successfully loaded file: {} ({} bytes)", att.getFileName(), data.length);
            logger.info("=== serveFile END (SUCCESS) ===");

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .contentLength(data.length)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + att.getFileName() + "\"")
                    .body(resource);
        } catch (Exception e) {
            logger.error("=== serveFile ERROR ===", e);
            logger.error("Error serving file: {}", filename);
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Extract file hash from filename.
     * Handles cases where filename might be:
     * - UUID with extension: "5415e670-7c27-4b79-a52a-c33a1f17eecf.jpg" -> "5415e670-7c27-4b79-a52a-c33a1f17eecf"
     * - SHA256 hash: "abc123def456..."
     * - Full URL: "http://localhost:8080/api/files/abc123def456..."
     * - Relative path: "/api/files/abc123def456..."
     */
    private String extractFileHash(String filename) {
        logger.debug("extractFileHash START - input: {}", filename);

        if (filename == null || filename.isEmpty()) {
            logger.debug("extractFileHash - filename is null or empty");
            return filename;
        }

        // If it contains slashes, get the last part
        if (filename.contains("/")) {
            String[] parts = filename.split("/");
            filename = parts[parts.length - 1];
            logger.debug("extractFileHash - removed path, result: {}", filename);
        }

        // Remove extension if it looks like a file with UUID or hash
        // UUID format: 8-4-4-4-12 hex digits with dashes or all hex (SHA256)
        // If has extension (.jpg, .png, etc), remove it
        if (filename.contains(".")) {
            String[] parts = filename.split("\\.");
            String hashPart = parts[0];
            String extension = parts.length > 1 ? parts[parts.length - 1] : "";

            logger.debug("extractFileHash - found extension: {} (hash part: {})", extension, hashPart);

            // Check if it's a UUID (contains dashes) or SHA256 hash
            if (hashPart.contains("-") || hashPart.length() == 64) {
                logger.debug("extractFileHash - identified as UUID/hash, removing extension");
                logger.debug("extractFileHash END - output: {}", hashPart);
                return hashPart;
            }
        }

        // Otherwise return as-is
        logger.debug("extractFileHash END - output: {}", filename);
        return filename;
    }
}
