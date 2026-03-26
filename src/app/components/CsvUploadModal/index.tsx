import React, { useState, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Upload, ArrowRight, AlertCircle, HelpCircle, ChevronUp, ChevronDown } from "lucide-react";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";

export interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileSelect: (file: File) => void;
  title?: string;
  description?: string;
  instructions?: Array<{ text: string; code?: string } | string>;
  accept?: string;
  maxFileSize?: number; // in MB
  className?: string;
}

const CsvUploadModal: React.FC<CsvUploadModalProps> = ({
  isOpen,
  onClose,
  onFileSelect,
  title = "Import LinkedIn URLs From a CSV File",
  description = "Make sure your CSV file matches the required format.",
  instructions = [
    "One LinkedIn URL per line (no headers needed)",
    { text: "URLs must start with ", code: "https://www.linkedin.com/" },
    { text: " or contain ", code: "linkedin.com/" },
    "Maximum 5,000 URLs per file",
    "Empty lines will be automatically skipped",
  ],
  accept = ".csv,text/csv",
  maxFileSize,
  className = "",
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInstructionsExpanded, setIsInstructionsExpanded] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset error when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setIsDragging(false);
    }
  }, [isOpen]);

  const validateFile = useCallback(
    (file: File): string | null => {
      // Check if file exists
      if (!file) {
        return "No file selected.";
      }

      // Check file extension
      const fileName = file.name.toLowerCase();
      const acceptedExtensions = accept.split(",").map((ext) => ext.trim().toLowerCase());

      const isValidExtension = acceptedExtensions.some((ext) => {
        // Handle extensions with or without dot
        const normalizedExt = ext.startsWith(".") ? ext : `.${ext}`;
        return fileName.endsWith(normalizedExt);
      });

      if (!isValidExtension) {
        const acceptedTypes = acceptedExtensions.map((ext) => ext.replace(".", "")).join(", ");
        return `Invalid file type. Please upload a ${acceptedTypes} file.`;
      }

      // Check file size if specified
      if (maxFileSize) {
        const maxSizeBytes = maxFileSize * 1024 * 1024;
        if (file.size > maxSizeBytes) {
          const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
          return `File size (${fileSizeMB} MB) exceeds the maximum allowed size of ${maxFileSize} MB.`;
        }
      }

      return null;
    },
    [accept, maxFileSize]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setError(null);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files?.[0];
      if (file) {
        const validationError = validateFile(file);
        if (validationError) {
          setError(validationError);
          return;
        }

        setError(null);
        onFileSelect(file);
      }
    },
    [validateFile, onFileSelect]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        // Reset input to allow selecting the same file again after error
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }

      setError(null);
      onFileSelect(file);
    }
  };

  const handleFileInputClick = () => {
    setError(null);
    fileInputRef.current?.click();
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  // Parse description to handle line breaks
  const descriptionLines = description.split("\n");

  return createPortal(
    <div className={Styles.csvUploadModalOverlay} onClick={handleOverlayClick}>
      <div className={`${Styles.csvUploadModalContent} ${className}`} onClick={(e) => e.stopPropagation()}>
        <button className={Styles.csvUploadModalCloseButton} onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        <div className={Styles.csvUploadModalHeader}>
          <div className={Styles.csvUploadModalHeaderIcons}>
            <div className={[Styles.csvUploadModalIconBox, Styles.csvUploadModalIconBoxYellow].join(" ")}>
              <Icon icon="mage:file-2-fill" width="28" height="28" style={{ color: "#fbbf24" }} />
            </div>
            <ArrowRight size={20} className={Styles.csvUploadModalArrowIcon} />
            <div className={Styles.csvUploadModalIconBox}>
              <Icon icon="fluent:people-community-32-filled" width="32" height="32" />
            </div>
          </div>
          <h2 className={Styles.csvUploadModalTitle}>{title}</h2>
          <p className={Styles.csvUploadModalDescription}>
            {descriptionLines.map((line, index) => (
              <React.Fragment key={index}>
                {line}
                {index < descriptionLines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        </div>

        <div
          className={`${Styles.csvUploadModalDropZone} ${isDragging ? Styles.csvUploadModalDropZoneActive : ""} ${error ? Styles.csvUploadModalDropZoneError : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleFileInputClick}
        >
          <div className={Styles.csvUploadModalDropZoneIconWrapper}>
            <Upload size={24} className={Styles.csvUploadModalDropZoneIcon} />
          </div>
          <p className={Styles.csvUploadModalDropZoneText}>Click or drag and drop a CSV file</p>
          <p className={Styles.csvUploadModalDropZoneHint}>CSV files only</p>
        </div>

        {instructions.length > 0 && (
          <div className={Styles.csvUploadModalInstructions}>
            <button
              className={Styles.csvUploadModalInstructionsHeader}
              onClick={() => setIsInstructionsExpanded(!isInstructionsExpanded)}
            >
              <div className={Styles.csvUploadModalInstructionsHeaderLeft}>
                <HelpCircle size={16} className={Styles.csvUploadModalInstructionsHelpIcon} />
                <h3 className={Styles.csvUploadModalInstructionsTitle}>CSV Format Requirements:</h3>
              </div>
              {isInstructionsExpanded ? (
                <ChevronUp size={16} className={Styles.csvUploadModalInstructionsCaret} />
              ) : (
                <ChevronDown size={16} className={Styles.csvUploadModalInstructionsCaret} />
              )}
            </button>
            {isInstructionsExpanded && (
              <div className={Styles.csvUploadModalInstructionsContent}>
                <ul className={Styles.csvUploadModalInstructionsList}>
                  {instructions.map((instruction, index) => {
                    if (typeof instruction === "string") {
                      return <li key={index}>{instruction}</li>;
                    }
                    return (
                      <li key={index}>
                        {instruction.text}
                        {instruction.code && <code>{instruction.code}</code>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className={Styles.csvUploadModalError}>
            <AlertCircle size={16} className={Styles.csvUploadModalErrorIcon} />
            <span className={Styles.csvUploadModalErrorText}>{error}</span>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className={Styles.csvUploadModalFileInput}
          onChange={handleFileInputChange}
        />
      </div>
    </div>,
    document.body
  );
};

export default CsvUploadModal;
