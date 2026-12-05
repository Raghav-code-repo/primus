package com.primus.content.service.impl;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.primus.content.exception.ContentException;
import com.primus.content.service.FileStorageService;

@Service
public class FileStorageServiceImpl implements FileStorageService{

	private final Path root;
	private final long maxFileSize;
	private static final Set<String> TYPES = Set.of("application/pdf", "video/mp4", "image/png", "image/jpeg",
			"application/vnd.openxmlformats-officedocument.presentationml.presentation",
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document");

	public FileStorageServiceImpl(@Value("${app.storage.root}") String r, @Value("${app.upload.max-size-bytes}") long maxFileSize) {
		this.root = Paths.get(r).toAbsolutePath().normalize();
		this.maxFileSize = maxFileSize;
	}
	
	@Override
	public String save(MultipartFile reqFile) {
		if (reqFile == null || reqFile.isEmpty())
			throw ContentException.bad("File is empty");
		if (reqFile.getSize() > maxFileSize)
			throw ContentException.bad("File exceeds upload size limit");
		String type = Optional.ofNullable(reqFile.getContentType()).orElse("application/octet-stream");
		if (!TYPES.contains(type))
			throw ContentException.bad("Unsupported file type: " + type);
		String key = UUID.randomUUID().toString();
		try {
			Files.createDirectories(root);
			reqFile.transferTo(root.resolve(key));
			return key;
		} catch (IOException e) {
			throw new IllegalStateException("File storage failed", e);
		}
	}

}
