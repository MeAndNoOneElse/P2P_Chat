package code.service;

import code.dto.AttachmentDTO;
import code.model.Attachment;
import code.model.User;
import code.repository.AttachmentRepository;
import code.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.crypto.Cipher;
import javax.crypto.CipherInputStream;
import javax.crypto.CipherOutputStream;
import javax.crypto.spec.SecretKeySpec;
import java.io.*;
import java.security.MessageDigest;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Optional;

@Service
public class FileStorageService {

    private static final Logger logger = LoggerFactory.getLogger(FileStorageService.class);

    @Value("${app.upload-dir:./uploads}")
    private String uploadDir;

    @Value("${app.base-url:http://localhost:8080}")
    private String baseUrl;

    @Autowired
    private AttachmentRepository attachmentRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Stores raw content with deduplication and encryption.
     * @return The SHA-256 hash reference.
     */
    public String storeRawFile(InputStream inputStream) throws IOException {
        // 1. Calculate SHA-256 Hash
        // We need updates to consume stream once for hash, then again for save?
        // If inputStream is not reset-able, we might need to buffer it or ask caller for provider.
        // But here we can read fully into memory if small? Danger for large files.
        // Better: Caller provides Reset-able stream or File?
        // Or we use a temporary file.
        // For stickers (small), memory is fine. For videos (large), temp file.
        // Let's assume caller handles stream reset or we write to temp first.

        // Actually, let's keep it simple: storeFile handles MultipartFile which is resettable.
        // If StickerService passes MultipartFile, we can duplicate logic or extract common part.
        // Let's modify storeFile to allow just returning hash, and separate Method creating Attachment.
        throw new UnsupportedOperationException("Not implemented for generic stream yet");
    }

    @Transactional
    public AttachmentDTO storeFile(MultipartFile file, String username) throws IOException {
        if (file.isEmpty()) {
            throw new RuntimeException("File is empty");
        }

        User uploader = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        logger.info("storeFile START - processing file: {}, size: {}", file.getOriginalFilename(), file.getSize());

        // Create a temporary file to work with content safely (avoiding stream re-read issues)
        Path tempFilePath = Files.createTempFile("upload_" + System.currentTimeMillis(), ".tmp");
        try {
            // Copy upload stream to temp file
            try (InputStream is = file.getInputStream()) {
                Files.copy(is, tempFilePath, StandardCopyOption.REPLACE_EXISTING);
            }
            long tempFileSize = Files.size(tempFilePath);
            logger.info("storeFile - copied to temp file: {}, size: {}", tempFilePath, tempFileSize);

            if (tempFileSize == 0) {
                throw new IOException("Temp file is empty after copy");
            }

            // 1. Calculate SHA-256 Hash from temp file
            String fileHash;
            try (InputStream is = Files.newInputStream(tempFilePath)) {
                fileHash = calculateHash(is);
            }
            logger.info("storeFile - calculated hash: {}", fileHash);

            // 2. Check Deduplication
            Optional<Attachment> existing = attachmentRepository.findFirstByFileHash(fileHash);

            Path targetPath = Paths.get(uploadDir).resolve(fileHash);
            boolean fileExists = Files.exists(targetPath);

            if (!fileExists) {
                 // 3. Encrypt and Save to disk if not exists
                 logger.info("storeFile - encrypting from temp file to: {}", targetPath);
                 try (InputStream is2 = Files.newInputStream(tempFilePath)) {
                     saveEncryptedFile(is2, targetPath, fileHash);
                 }
            } else {
                logger.info("storeFile - file already exists (deduplication): {}", fileHash);
            }

            // 4. Create Attachment Entity
            Attachment attachment = new Attachment();
            attachment.setFileName(file.getOriginalFilename());

            // Determine proper Content-Type
            String contentType = file.getContentType();
            logger.info("storeFile - original ContentType from MultipartFile: {}", contentType);

            // If ContentType is null or wrong, determine from filename extension
            if (contentType == null || contentType.isEmpty() || contentType.equals("application/octet-stream")) {
                contentType = determineContentTypeFromFilename(file.getOriginalFilename());
                logger.info("storeFile - determined ContentType from filename: {}", contentType);
            }

            attachment.setFileType(contentType);
            attachment.setFileSize(file.getSize());
            attachment.setFileHash(fileHash);
            attachment.setFilePath(fileHash); // relative path is just the hash
            attachment.setUploader(uploader);
            attachment.setType(determineType(contentType));

            attachment = attachmentRepository.save(attachment);
            logger.info("storeFile - saved attachment: fileName={}, fileType={}, fileSize={}",
                attachment.getFileName(), attachment.getFileType(), attachment.getFileSize());

            return convertToDTO(attachment);

        } finally {
            // Clean up temp file
            try {
                Files.deleteIfExists(tempFilePath);
                logger.debug("storeFile - deleted temp file");
            } catch (IOException e) {
                logger.warn("storeFile - failed to delete temp file: {}", tempFilePath);
            }
        }
    }

    public Path getFilePath(String filename) {
        return Paths.get(uploadDir).resolve(filename).normalize();
    }

    public String getContentType(String fileHash) {
        Optional<Attachment> attachment = attachmentRepository.findFirstByFileHash(fileHash);

        if (attachment.isPresent()) {
            String fileType = attachment.get().getFileType();
            String fileName = attachment.get().getFileName();

            logger.debug("getContentType - fileHash: {}, fileType from DB: {}, fileName: {}",
                fileHash, fileType, fileName);

            // If fileType is null or too generic, determine from filename
            if (fileType == null || fileType.isEmpty() || fileType.equals("application/octet-stream")) {
                String determinedType = determineContentTypeFromFilename(fileName);
                logger.debug("getContentType - determined from filename: {}", determinedType);
                return determinedType;
            }

            return fileType;
        }

        logger.warn("getContentType - attachment not found for hash: {}", fileHash);
        return "application/octet-stream";
    }

    public Optional<Attachment> getAttachmentByHash(String fileHash) {
        logger.info("getAttachmentByHash - searching for fileHash: {}", fileHash);
        Optional<Attachment> result = attachmentRepository.findFirstByFileHash(fileHash);

        if (result.isPresent()) {
            Attachment att = result.get();
            logger.info("getAttachmentByHash - FOUND: fileName={}, fileSize={}, fileType={}",
                att.getFileName(), att.getFileSize(), att.getFileType());
        } else {
            logger.warn("getAttachmentByHash - NOT FOUND for hash: {}", fileHash);
        }

        return result;
    }

    private Attachment.AttachmentType determineType(String mimeType) {
        if (mimeType == null) return Attachment.AttachmentType.DOCUMENT;
        if (mimeType.startsWith("image/")) return Attachment.AttachmentType.IMAGE;
        if (mimeType.startsWith("video/")) return Attachment.AttachmentType.VIDEO;
        if (mimeType.startsWith("audio/")) return Attachment.AttachmentType.AUDIO;
        return Attachment.AttachmentType.DOCUMENT;
    }

    private String determineContentTypeFromFilename(String filename) {
        if (filename == null || filename.isEmpty()) {
            return "application/octet-stream";
        }

        String lowerName = filename.toLowerCase();

        // Images
        if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) return "image/jpeg";
        if (lowerName.endsWith(".png")) return "image/png";
        if (lowerName.endsWith(".gif")) return "image/gif";
        if (lowerName.endsWith(".webp")) return "image/webp";
        if (lowerName.endsWith(".bmp")) return "image/bmp";
        if (lowerName.endsWith(".svg")) return "image/svg+xml";

        // Videos
        if (lowerName.endsWith(".mp4")) return "video/mp4";
        if (lowerName.endsWith(".webm")) return "video/webm";
        if (lowerName.endsWith(".avi")) return "video/x-msvideo";
        if (lowerName.endsWith(".mov")) return "video/quicktime";
        if (lowerName.endsWith(".mkv")) return "video/x-matroska";

        // Audio
        if (lowerName.endsWith(".mp3")) return "audio/mpeg";
        if (lowerName.endsWith(".wav")) return "audio/wav";
        if (lowerName.endsWith(".m4a")) return "audio/mp4";
        if (lowerName.endsWith(".flac")) return "audio/flac";
        if (lowerName.endsWith(".ogg")) return "audio/ogg";

        // Documents
        if (lowerName.endsWith(".pdf")) return "application/pdf";
        if (lowerName.endsWith(".doc") || lowerName.endsWith(".docx")) return "application/msword";
        if (lowerName.endsWith(".xls") || lowerName.endsWith(".xlsx")) return "application/vnd.ms-excel";
        if (lowerName.endsWith(".ppt") || lowerName.endsWith(".pptx")) return "application/vnd.ms-powerpoint";
        if (lowerName.endsWith(".txt")) return "text/plain";
        if (lowerName.endsWith(".csv")) return "text/csv";
        if (lowerName.endsWith(".json")) return "application/json";
        if (lowerName.endsWith(".xml")) return "application/xml";
        if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) return "text/html";
        if (lowerName.endsWith(".css")) return "text/css";
        if (lowerName.endsWith(".js")) return "application/javascript";
        if (lowerName.endsWith(".ts")) return "application/typescript";
        if (lowerName.endsWith(".py")) return "text/x-python";
        if (lowerName.endsWith(".java")) return "text/x-java-source";
        if (lowerName.endsWith(".cpp") || lowerName.endsWith(".cc") || lowerName.endsWith(".c")) return "text/x-c";
        if (lowerName.endsWith(".sh") || lowerName.endsWith(".bash")) return "application/x-sh";

        // Archives
        if (lowerName.endsWith(".zip")) return "application/zip";
        if (lowerName.endsWith(".rar")) return "application/x-rar-compressed";
        if (lowerName.endsWith(".7z")) return "application/x-7z-compressed";
        if (lowerName.endsWith(".tar")) return "application/x-tar";
        if (lowerName.endsWith(".gz")) return "application/gzip";

        // Default
        return "application/octet-stream";
    }

    public AttachmentDTO convertToDTO(Attachment attachment) {
        // Build file URL with extension for proper identification
        String fileUrlPath = attachment.getFilePath();

        // Add original filename extension to URL for client-side file handling
        if (attachment.getFileName() != null && attachment.getFileName().contains(".")) {
            String extension = attachment.getFileName().substring(attachment.getFileName().lastIndexOf("."));
            fileUrlPath = attachment.getFilePath() + extension;
        }

        String fileUrl = baseUrl + "/api/files/" + fileUrlPath;
        return AttachmentDTO.builder()
                .id(attachment.getId())
                .fileName(attachment.getFileName())
                .fileType(attachment.getFileType())
                .fileSize(attachment.getFileSize())
                .fileUrl(fileUrl)
                .fileHash(attachment.getFileHash())
                .type(attachment.getType().name())
                .build();
    }

    // --- New Helper Methods for Encryption & Deduplication ---
    private static final String ALGORITHM = "AES";

    public InputStream loadFile(String fileHash) throws IOException {
        logger.info("loadFile START - fileHash: {}", fileHash);
        Path filePath = Paths.get(uploadDir).resolve(fileHash);
        logger.info("Looking for file at: {}", filePath);

        if (!Files.exists(filePath)) {
            logger.error("File NOT found on disk at: {}", filePath);
            throw new FileNotFoundException("File not found: " + fileHash);
        }

        logger.info("File found on disk, size: {} bytes", Files.size(filePath));

        try {
            // Read encrypted file into byte array
            byte[] encryptedData = Files.readAllBytes(filePath);
            logger.info("Read {} bytes from disk", encryptedData.length);

            // Decrypt into byte array
            SecretKeySpec secretKey = getSecretKey(fileHash);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, secretKey);
            byte[] decryptedData = cipher.doFinal(encryptedData);
            logger.info("Decrypted successfully, size: {} bytes", decryptedData.length);

            // Return as ByteArrayInputStream for reliable transmission
            logger.info("loadFile END - success");
            return new ByteArrayInputStream(decryptedData);
        } catch (Exception e) {
            logger.error("loadFile ERROR - decryption failed: {}", e.getMessage(), e);
            throw new IOException("Failed to decrypt file: " + e.getMessage(), e);
        }
    }

    private void saveEncryptedFile(InputStream is, Path targetPath, String fileHash) throws IOException {
        try {
            if (targetPath.getParent() != null) Files.createDirectories(targetPath.getParent());
            SecretKeySpec secretKey = getSecretKey(fileHash);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey);

            logger.info("saveEncryptedFile START - saving to: {}", targetPath);

            long bytesWritten = 0;
            try (OutputStream os = new FileOutputStream(targetPath.toFile())) {
                byte[] buffer = new byte[8192];
                int bytesRead;

                // Write encrypted data
                while ((bytesRead = is.read(buffer)) != -1) {
                    byte[] encryptedBlock = cipher.update(buffer, 0, bytesRead);
                    if (encryptedBlock != null) {
                        os.write(encryptedBlock);
                        bytesWritten += encryptedBlock.length;
                    }
                }

                // CRITICAL: Write final encrypted block (padding)
                byte[] finalBlock = cipher.doFinal();
                if (finalBlock != null) {
                    os.write(finalBlock);
                    bytesWritten += finalBlock.length;
                }

                os.flush();
                logger.info("saveEncryptedFile - wrote {} bytes", bytesWritten);
            }

            // Verify file was written
            long fileSize = Files.size(targetPath);
            logger.info("saveEncryptedFile - file size on disk: {} bytes", fileSize);

            if (fileSize == 0) {
                logger.error("saveEncryptedFile - ERROR: File is empty after writing!");
                throw new IOException("File is empty after encryption");
            }

            logger.info("saveEncryptedFile END - success");
        } catch (Exception e) {
            logger.error("saveEncryptedFile ERROR: {}", e.getMessage(), e);
            try { Files.deleteIfExists(targetPath); } catch (IOException ignored) {}
            throw new IOException("Failed to save encrypted file: " + e.getMessage(), e);
        }
    }

    private String calculateHash(InputStream is) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[8192];
            int bytesRead;
            while ((bytesRead = is.read(buffer)) != -1) {
                digest.update(buffer, 0, bytesRead);
            }
            byte[] hashBytes = digest.digest();
            StringBuilder sb = new StringBuilder();
            for (byte b : hashBytes) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException("SHA-256 algorithm not found", e);
        }
    }

    private SecretKeySpec getSecretKey(String hexHash) {
        byte[] key = new byte[16];
        for(int i=0; i<16; i++) {
            int index = i * 2;
            int v = Integer.parseInt(hexHash.substring(index, index + 2), 16);
            key[i] = (byte) v;
        }
        return new SecretKeySpec(key, ALGORITHM);
    }
}
