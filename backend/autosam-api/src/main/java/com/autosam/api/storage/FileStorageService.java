package com.autosam.api.storage;

import com.autosam.api.common.ApiException;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

/**
 * Almacenamiento de fotos en disco + compresión (Fase 1 · Módulo 2.3).
 *
 * <p>Los archivos se guardan en {@code STORAGE_PATH} (por defecto
 * {@code ./data/uploads}). Se redimensionan/comprimen con Thumbnailator para
 * ahorrar espacio y acelerar la carga. La URL pública relativa
 * ({@code /uploads/<archivo>}) se sirve mediante el resource handler
 * configurado en {@link StorageConfig}.</p>
 */
@Service
public class FileStorageService {

    private final Path root;
    private final String publicPrefix = "/uploads/";

    public FileStorageService(@Value("${app.storage.path:./data/uploads}") String storagePath) {
        this.root = Paths.get(storagePath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.root);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo crear el directorio de almacenamiento: " + this.root, e);
        }
    }

    /**
     * Guarda y comprime una imagen de vehículo.
     *
     * @return la URL pública relativa (p.ej. {@code /uploads/vehiculos/xxxx.jpg}).
     */
    public StoredFile storeVehicleImage(UUID vehicleId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("El archivo de imagen está vacío");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw ApiException.badRequest("El archivo debe ser una imagen");
        }

        String ext = extensionFor(contentType);
        String fileName = UUID.randomUUID().toString().replace("-", "") + "." + ext;
        Path vehicleDir = root.resolve("vehiculos").resolve(vehicleId.toString());
        try {
            Files.createDirectories(vehicleDir);
            Path target = vehicleDir.resolve(fileName);
            try (InputStream in = file.getInputStream()) {
                // Redimensiona a máx. 1600px de ancho y comprime a JPEG de calidad 0.82.
                Thumbnails.of(in)
                        .size(1600, 1600)
                        .keepAspectRatio(true)
                        .outputQuality(0.82)
                        .outputFormat("jpg")
                        .toFile(target.toFile());
            }
            long size = Files.size(target);
            String url = publicPrefix + "vehiculos/" + vehicleId + "/" + fileName;
            return new StoredFile(url, fileName, "image/jpeg", size);
        } catch (IOException e) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo guardar la imagen: " + e.getMessage());
        }
    }

    /** Elimina un archivo a partir de su URL pública. Silencioso si no existe. */
    public void deleteByUrl(String url) {
        if (url == null || !url.startsWith(publicPrefix)) return;
        String relative = url.substring(publicPrefix.length());
        Path target = root.resolve(relative).normalize();
        if (!target.startsWith(root)) return; // previene path traversal
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
        }
    }

    public Path getRoot() { return root; }

    private String extensionFor(String contentType) {
        String ct = contentType.toLowerCase();
        if (ct.contains("png")) return "png";
        if (ct.contains("webp")) return "webp";
        return "jpg";
    }

    /** Resultado del almacenamiento de un archivo. */
    public record StoredFile(String url, String fileName, String contentType, long sizeBytes) {}
}
