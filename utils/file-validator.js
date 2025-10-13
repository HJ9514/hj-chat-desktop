// File Validator - Production Ready Security
(function() {
    'use strict';

    // Magic numbers for file type verification
    const MAGIC_NUMBERS = {
        // Images
        'image/jpeg': [
            { offset: 0, bytes: [0xFF, 0xD8, 0xFF] }
        ],
        'image/png': [
            { offset: 0, bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] }
        ],
        'image/gif': [
            { offset: 0, bytes: [0x47, 0x49, 0x46, 0x38, 0x37, 0x61] }, // GIF87a
            { offset: 0, bytes: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61] }  // GIF89a
        ],
        'image/webp': [
            { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF
            { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] }  // WEBP
        ],
        'image/bmp': [
            { offset: 0, bytes: [0x42, 0x4D] } // BM
        ],
        // Documents
        'application/pdf': [
            { offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] } // %PDF
        ],
        'application/zip': [
            { offset: 0, bytes: [0x50, 0x4B, 0x03, 0x04] }, // PK
            { offset: 0, bytes: [0x50, 0x4B, 0x05, 0x06] }, // PK (empty)
            { offset: 0, bytes: [0x50, 0x4B, 0x07, 0x08] }  // PK (spanned)
        ],
        // Text files (no magic numbers, validated differently)
        'text/plain': null,
        'text/html': null,
        'text/css': null,
        'text/javascript': null,
        'application/json': null,
        'text/markdown': null
    };

    // Dangerous file extensions
    const DANGEROUS_EXTENSIONS = [
        '.exe', '.com', '.bat', '.cmd', '.scr', '.vbs', '.vbe',
        '.js', '.jse', '.ws', '.wsf', '.wsc', '.wsh', '.ps1',
        '.ps1xml', '.ps2', '.ps2xml', '.psc1', '.psc2', '.msh',
        '.msh1', '.msh2', '.mshxml', '.msh1xml', '.msh2xml',
        '.scf', '.lnk', '.inf', '.reg', '.dll', '.app', '.dmg'
    ];

    // Safe file extensions whitelist
    const SAFE_EXTENSIONS = [
        '.txt', '.md', '.pdf', '.png', '.jpg', '.jpeg', '.gif',
        '.webp', '.bmp', '.svg', '.json', '.csv', '.xml',
        '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
        '.odt', '.ods', '.odp', '.rtf'
    ];

    class FileValidator {
        constructor() {
            this.maxFileSize = 10 * 1024 * 1024; // 10MB default
            this.maxFilenameLength = 255;
        }

        // Main validation function
        async validateFile(file, options = {}) {
            const validation = {
                valid: true,
                errors: [],
                warnings: []
            };

            // Basic checks
            if (!file) {
                validation.valid = false;
                validation.errors.push('No file provided');
                return validation;
            }

            // Check file size
            if (file.size === 0) {
                validation.valid = false;
                validation.errors.push('File is empty');
                return validation;
            }

            const maxSize = options.maxSize || this.maxFileSize;
            if (file.size > maxSize) {
                validation.valid = false;
                validation.errors.push(`File exceeds maximum size of ${this.formatFileSize(maxSize)}`);
                return validation;
            }

            // Validate filename
            const filenameValidation = this.validateFilename(file.name);
            if (!filenameValidation.valid) {
                validation.valid = false;
                validation.errors = validation.errors.concat(filenameValidation.errors);
            }

            // Check extension
            const extension = this.getFileExtension(file.name);
            if (DANGEROUS_EXTENSIONS.includes(extension.toLowerCase())) {
                validation.valid = false;
                validation.errors.push(`Dangerous file type: ${extension}`);
                return validation;
            }

            // If strict mode, only allow whitelisted extensions
            if (options.strict && !SAFE_EXTENSIONS.includes(extension.toLowerCase())) {
                validation.valid = false;
                validation.errors.push(`File type not allowed: ${extension}`);
                return validation;
            }

            // Validate MIME type matches extension
            const expectedMime = this.getMimeFromExtension(extension);
            if (expectedMime && file.type && !file.type.startsWith(expectedMime.split('/')[0])) {
                validation.warnings.push('MIME type mismatch with file extension');
            }

            // Magic number validation for supported types
            if (options.checkMagicNumbers !== false && file.size > 0) {
                try {
                    const magicValid = await this.validateMagicNumbers(file);
                    if (!magicValid) {
                        validation.valid = false;
                        validation.errors.push('File content does not match declared type');
                    }
                } catch (error) {
                    validation.warnings.push('Could not validate file magic numbers');
                }
            }

            // Check for embedded content in images
            if (file.type && file.type.startsWith('image/')) {
                const hasEmbedded = await this.checkForEmbeddedContent(file);
                if (hasEmbedded) {
                    validation.warnings.push('File may contain embedded data');
                }
            }

            return validation;
        }

        // Validate filename for security issues
        validateFilename(filename) {
            const validation = {
                valid: true,
                errors: []
            };

            if (!filename || typeof filename !== 'string') {
                validation.valid = false;
                validation.errors.push('Invalid filename');
                return validation;
            }

            // Check length
            if (filename.length > this.maxFilenameLength) {
                validation.valid = false;
                validation.errors.push('Filename too long');
            }

            // Check for path traversal attempts
            if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
                validation.valid = false;
                validation.errors.push('Filename contains path traversal characters');
            }

            // Check for control characters
            if (/[\x00-\x1f\x7f-\x9f]/.test(filename)) {
                validation.valid = false;
                validation.errors.push('Filename contains control characters');
            }

            // Check for special characters that could cause issues
            const dangerousChars = ['<', '>', ':', '"', '|', '?', '*', '\0'];
            if (dangerousChars.some(char => filename.includes(char))) {
                validation.valid = false;
                validation.errors.push('Filename contains invalid characters');
            }

            // Check for multiple extensions (e.g., file.txt.exe)
            const extensions = filename.split('.');
            if (extensions.length > 2) {
                const suspiciousExtensions = extensions.slice(-2);
                if (suspiciousExtensions.some(ext =>
                    DANGEROUS_EXTENSIONS.includes('.' + ext.toLowerCase()))) {
                    validation.valid = false;
                    validation.errors.push('Suspicious multiple file extensions');
                }
            }

            return validation;
        }

        // Validate magic numbers
        async validateMagicNumbers(file) {
            const type = file.type;
            const magicPatterns = MAGIC_NUMBERS[type];

            // If no magic numbers defined for this type, skip validation
            if (!magicPatterns || magicPatterns === null) {
                return true;
            }

            // Read the first 20 bytes of the file
            const buffer = await this.readFileBytes(file, 0, 20);
            const bytes = new Uint8Array(buffer);

            // Check each magic pattern
            for (const pattern of magicPatterns) {
                let matches = true;
                for (let i = 0; i < pattern.bytes.length; i++) {
                    if (bytes[pattern.offset + i] !== pattern.bytes[i]) {
                        matches = false;
                        break;
                    }
                }
                if (matches) {
                    return true;
                }
            }

            return false;
        }

        // Check for embedded content in images
        async checkForEmbeddedContent(file) {
            // Simple check for EXIF data that might contain scripts
            if (file.type === 'image/jpeg') {
                try {
                    const buffer = await this.readFileBytes(file, 0, 1024);
                    const view = new DataView(buffer);

                    // Check for EXIF marker
                    if (view.getUint16(0) === 0xFFD8) {
                        // Look for suspicious patterns in first 1KB
                        const text = new TextDecoder('utf-8', { fatal: false })
                            .decode(buffer);

                        // Check for script tags or suspicious content
                        const suspiciousPatterns = [
                            /<script/i,
                            /javascript:/i,
                            /onclick=/i,
                            /onerror=/i,
                            /<iframe/i
                        ];

                        return suspiciousPatterns.some(pattern => pattern.test(text));
                    }
                } catch (error) {
                    console.warn('Error checking embedded content:', error);
                }
            }

            return false;
        }

        // Read file bytes
        readFileBytes(file, start, length) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                const slice = file.slice(start, start + length);

                reader.onload = (e) => resolve(e.target.result);
                reader.onerror = reject;
                reader.readAsArrayBuffer(slice);
            });
        }

        // Sanitize filename for safe display
        sanitizeFilename(filename) {
            if (!filename) return 'unnamed';

            // Remove path components
            filename = filename.split(/[/\\]/).pop();

            // Remove control characters
            filename = filename.replace(/[\x00-\x1f\x7f-\x9f]/g, '');

            // Replace dangerous characters
            filename = filename.replace(/[<>:"|?*]/g, '_');

            // Limit length
            if (filename.length > 100) {
                const ext = this.getFileExtension(filename);
                filename = filename.substring(0, 100 - ext.length) + ext;
            }

            return filename || 'unnamed';
        }

        // Get file extension
        getFileExtension(filename) {
            const lastDot = filename.lastIndexOf('.');
            return lastDot > 0 ? filename.substring(lastDot) : '';
        }

        // Get expected MIME type from extension
        getMimeFromExtension(extension) {
            const mimeMap = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.gif': 'image/gif',
                '.webp': 'image/webp',
                '.bmp': 'image/bmp',
                '.svg': 'image/svg+xml',
                '.pdf': 'application/pdf',
                '.txt': 'text/plain',
                '.json': 'application/json',
                '.xml': 'application/xml',
                '.html': 'text/html',
                '.css': 'text/css',
                '.js': 'application/javascript',
                '.md': 'text/markdown'
            };

            return mimeMap[extension.toLowerCase()] || null;
        }

        // Format file size for display
        formatFileSize(bytes) {
            const units = ['B', 'KB', 'MB', 'GB'];
            let size = bytes;
            let unitIndex = 0;

            while (size >= 1024 && unitIndex < units.length - 1) {
                size /= 1024;
                unitIndex++;
            }

            return `${size.toFixed(1)} ${units[unitIndex]}`;
        }
    }

    // Export
    window.FileValidator = new FileValidator();
})();