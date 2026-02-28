"use client";

import { useEffect, useState, useRef } from "react";
import {
  Box,
  Typography,
  Stack,
  Card,
  CardContent,
  Button,
  Alert,
  LinearProgress,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
} from "@mui/material";
import {
  CloudUpload as UploadIcon,
  InsertDriveFile as FileIcon,
  Image as ImageIcon,
  FolderZip as ZipIcon,
  Delete as DeleteIcon,
  CheckCircle as SuccessIcon,
  QrCode as QrCodeIcon,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";

interface UploadedFile {
  file: File;
  type: 'excel' | 'customerExcel' | 'photo' | 'zip' | 'wechat';
}

interface UploadResult {
  success: boolean;
  message: string;
  details?: {
    productExcel?: {
      name: string;
      size: number;
      savedAs?: string;
      latestUrl?: string;
      sheetName?: string;
      rowCount?: number;
      errorCount?: number;
    } | null;
    customerExcel?: {
      name: string;
      size: number;
      savedAs?: string;
      latestUrl?: string;
      sheetName?: string;
      rowCount?: number;
      errorCount?: number;
    } | null;
    photosCount: number;
    zip?: { name: string; size: number } | null;
    wechatQr?: { name: string; size: number; url: string };
    invalidFiles?: string[];
    excelErrors?: string[];
    excelErrorsTruncated?: boolean;
  };
  note?: string;
}

type FileWithPath = File & { webkitRelativePath?: string };
const THUMBS_FOLDER = "thumbs";

const isThumbsFolderFile = (file: FileWithPath) => {
  const relPath = file.webkitRelativePath;
  if (!relPath) return false;

  const normalized = relPath.replace(/\\/g, "/").toLowerCase();
  const segments = normalized.split("/").filter(Boolean);
  return segments.includes(THUMBS_FOLDER);
};

export default function FilesClient() {
  const t = useTranslations("admin.files");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [databaseProgress, setDatabaseProgress] = useState<number | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [isTrackingProgress, setIsTrackingProgress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExcelInstructions, setShowExcelInstructions] = useState(false);
  const [showCustomerExcelInstructions, setShowCustomerExcelInstructions] = useState(false);
  const [previousProductExcelUrl, setPreviousProductExcelUrl] = useState<string | null>(null);
  const [previousProductExcelLoading, setPreviousProductExcelLoading] = useState(true);

  const excelInputRef = useRef<HTMLInputElement>(null);
  const customerExcelInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const wechatInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;
    const loadPreviousExcel = async () => {
      try {
        const response = await fetch("/api/admin/files");
        if (!response.ok) {
          throw new Error("Failed to load previous Excel upload");
        }
        const data = await response.json();
        if (isMounted) {
          setPreviousProductExcelUrl(data.productExcelUrl ?? null);
        }
      } catch (err) {
        console.error("Failed to load previous product Excel:", err);
      } finally {
        if (isMounted) {
          setPreviousProductExcelLoading(false);
        }
      }
    };

    loadPreviousExcel();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isTrackingProgress || !uploadId) {
      return;
    }
    let isActive = true;
    let consecutiveNotFound = 0;

    const pollProgress = async () => {
      try {
        const response = await fetch(
          `/api/admin/files/progress?uploadId=${encodeURIComponent(uploadId)}`
        );
        if (!isActive) return;
        if (response.status === 404) {
          consecutiveNotFound += 1;
          if (consecutiveNotFound >= 3) {
            setIsTrackingProgress(false);
            setUploadId(null);
          }
          return;
        }
        consecutiveNotFound = 0;

        if (!response.ok) {
          console.error("Failed to poll database progress:", await response.text());
          return;
        }

        const data = await response.json();
        const percent =
          data.total > 0
            ? Math.min(Math.round((data.processed / data.total) * 100), 100)
            : 0;
        setDatabaseProgress(data.total > 0 ? percent : 0);
        if (data.status === "error") {
          setProgressError(data.message ?? t("database_progress_error"));
        } else {
          setProgressError(null);
        }

        if (data.status === "complete") {
          setDatabaseProgress(100);
          setIsTrackingProgress(false);
          setUploadId(null);
        } else if (data.status === "error") {
          setIsTrackingProgress(false);
          setUploadId(null);
        }
      } catch (err) {
        if (!isActive) return;
        console.error("Database progress poll failed:", err);
      }
    };

    const intervalId = setInterval(pollProgress, 1000);
    pollProgress();

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }, [isTrackingProgress, uploadId, t]);

  const handleFileSelect = (
    files: FileList | null,
    type: 'excel' | 'customerExcel' | 'photo' | 'zip' | 'wechat'
  ) => {
    if (!files) return;

    setUploadResult(null);
    setError(null);

    const selectedFiles = Array.from(files);
    const validFiles: File[] = [];
    const skippedThumbFiles: string[] = [];

    for (const file of selectedFiles) {
      if (type === 'photo' && isThumbsFolderFile(file as FileWithPath)) {
        skippedThumbFiles.push(file.name);
        continue;
      }
      validFiles.push(file);
    }

    if (!validFiles.length) {
      if (skippedThumbFiles.length) {
        setError(t("thumbs_upload_warning"));
      }
      return;
    }

    const newFiles: UploadedFile[] = validFiles.map(file => ({ file, type }));

    // Remove existing files of the same type and add new ones
    setUploadedFiles(prev => [
      ...prev.filter(f => f.type !== type),
      ...newFiles
    ]);

    if (skippedThumbFiles.length) {
      setError(t("thumbs_upload_warning"));
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    setUploadResult(null);
    setError(null);
  };

  const handleUpload = async () => {
    if (uploadedFiles.length === 0) {
      setError(t("no_files_selected"));
      return;
    }

    const newUploadId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setUploadId(newUploadId);
    setIsTrackingProgress(true);
    setDatabaseProgress(null);
    setProgressError(null);
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setUploadResult(null);

    try {
      const formData = new FormData();

      // Add files to form data
      const excelFile = uploadedFiles.find(f => f.type === 'excel')?.file;
      const customerExcelFile = uploadedFiles.find(f => f.type === 'customerExcel')?.file;
      const photoFiles = uploadedFiles.filter(f => f.type === 'photo').map(f => f.file);
      const zipFile = uploadedFiles.find(f => f.type === 'zip')?.file;
      const wechatFile = uploadedFiles.find(f => f.type === 'wechat')?.file;

      if (excelFile) {
        formData.append('excel', excelFile);
      }

      if (customerExcelFile) {
        formData.append('customerExcel', customerExcelFile);
      }

      photoFiles.forEach(photo => {
        formData.append('photos', photo);
      });

      if (zipFile) {
        formData.append('zip', zipFile);
      }

      if (wechatFile) {
        formData.append('wechatQr', wechatFile);
      }

      const result: UploadResult = await new Promise<UploadResult>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/admin/files");
        xhr.setRequestHeader("X-Upload-Id", newUploadId);

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            setUploadProgress(Math.min((event.loaded / event.total) * 100, 100));
          }
        };

        xhr.onload = () => {
          setUploadProgress(100);
          let parsedResponse: UploadResult;
          try {
            parsedResponse = JSON.parse(xhr.responseText) as UploadResult;
          } catch {
            reject(new Error("Failed to parse upload response"));
            return;
          }

          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(parsedResponse);
          } else {
            reject(new Error(parsedResponse?.message || t("upload_failed")));
          }
        };

        xhr.onerror = () => reject(new Error(t("upload_failed")));
        xhr.onabort = () => reject(new Error(t("upload_failed")));
        xhr.send(formData);
      });

      setUploadResult(result);
      if (result.details?.productExcel?.latestUrl) {
        setPreviousProductExcelUrl(result.details.productExcel.latestUrl);
      }

      // Clear files after successful upload
      if (result.success) {
        setUploadedFiles([]);
      }

    } catch (err) {
      console.error('Upload error:', err);
      const message = err instanceof Error ? err.message : t("upload_failed");
      setError(message);
      setProgressError(message);
      setIsTrackingProgress(false);
      setUploadId(null);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const hasWarnings = (result: UploadResult) =>
    !result.success ||
    (result.details?.excelErrors?.length ?? 0) > 0 ||
    (result.details?.invalidFiles?.length ?? 0) > 0;

  const getFileIcon = (type: 'excel' | 'customerExcel' | 'photo' | 'zip' | 'wechat') => {
    switch (type) {
      case 'excel': return <FileIcon color="primary" />;
      case 'customerExcel': return <FileIcon color="secondary" />;
      case 'photo': return <ImageIcon color="success" />;
      case 'zip': return <ZipIcon color="warning" />;
      case 'wechat': return <QrCodeIcon color="info" />;
    }
  };

  const getFileTypeLabel = (type: 'excel' | 'customerExcel' | 'photo' | 'zip' | 'wechat') => {
    switch (type) {
      case 'excel': return t("excel_file");
      case 'customerExcel': return t("customer_excel_file");
      case 'photo': return t("photo_file");
      case 'zip': return t("zip_file");
      case 'wechat': return t("wechat_file");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Box p={3}>
      <Typography variant="h5" mb={3}>
        {t("title")}
      </Typography>

      <Typography variant="body2" color="text.secondary" mb={4}>
        {t("description")}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {uploadResult && (
        <Alert
          severity={hasWarnings(uploadResult) ? "warning" : "success"}
          sx={{ mb: 3 }}
          icon={uploadResult.success ? <SuccessIcon /> : undefined}
        >
          <Typography variant="body2" fontWeight="medium">
            {uploadResult.message}
          </Typography>
          {uploadResult.details && (
            <Box mt={1}>
              {uploadResult.details.productExcel && (
                <Typography variant="caption" display="block">
                  Product Excel: {uploadResult.details.productExcel.name} ({formatFileSize(uploadResult.details.productExcel.size)})
                  {uploadResult.details.productExcel.sheetName
                    ? ` • sheet: ${uploadResult.details.productExcel.sheetName}`
                    : ""}
                  {uploadResult.details.productExcel.rowCount !== undefined
                    ? ` • rows: ${uploadResult.details.productExcel.rowCount}`
                    : ""}
                  {uploadResult.details.productExcel.errorCount
                    ? ` • warnings: ${uploadResult.details.productExcel.errorCount}`
                    : ""}
                  {uploadResult.details.productExcel.savedAs
                    ? ` • saved as: ${uploadResult.details.productExcel.savedAs}`
                    : ""}
                </Typography>
              )}
              {uploadResult.details.customerExcel && (
                <Typography variant="caption" display="block">
                  Customer Excel: {uploadResult.details.customerExcel.name} ({formatFileSize(uploadResult.details.customerExcel.size)})
                  {uploadResult.details.customerExcel.sheetName
                    ? ` • sheet: ${uploadResult.details.customerExcel.sheetName}`
                    : ""}
                  {uploadResult.details.customerExcel.rowCount !== undefined
                    ? ` • rows: ${uploadResult.details.customerExcel.rowCount}`
                    : ""}
                  {uploadResult.details.customerExcel.errorCount
                    ? ` • warnings: ${uploadResult.details.customerExcel.errorCount}`
                    : ""}
                  {uploadResult.details.customerExcel.savedAs
                    ? ` • saved as: ${uploadResult.details.customerExcel.savedAs}`
                    : ""}
                </Typography>
              )}
              {uploadResult.details.photosCount > 0 && (
                <Typography variant="caption" display="block">
                  Photos: {uploadResult.details.photosCount} files
                </Typography>
              )}
              {uploadResult.details.zip && (
                <Typography variant="caption" display="block">
                  Zip: {uploadResult.details.zip.name} ({formatFileSize(uploadResult.details.zip.size)})
                </Typography>
              )}
              {uploadResult.details.wechatQr && (
                <Box mt={1}>
                  <Typography variant="caption" display="block">
                    {t("wechat_saved_label", { name: uploadResult.details.wechatQr.name })}
                    {" "}
                    ({formatFileSize(uploadResult.details.wechatQr.size)})
                  </Typography>
                  <Typography
                    component="a"
                    variant="caption"
                    display="block"
                    href={uploadResult.details.wechatQr.url}
                    target="_blank"
                    rel="noreferrer"
                    sx={{ color: "primary.main" }}
                  >
                    {t("wechat_view_link")}
                  </Typography>
                </Box>
              )}
              {uploadResult.details.invalidFiles && uploadResult.details.invalidFiles.length > 0 && (
                <Typography variant="caption" display="block">
                  Skipped files (invalid files): {uploadResult.details.invalidFiles.join(", ")}
                </Typography>
              )}
              {uploadResult.details.excelErrors && uploadResult.details.excelErrors.length > 0 && (
                <Box mt={1}>
                  <Typography variant="caption" display="block" fontWeight="bold">
                    Excel warnings:
                  </Typography>
                  {uploadResult.details.excelErrors.slice(0, 5).map((msg, idx) => (
                    <Typography key={idx} variant="caption" display="block">
                      • {msg}
                    </Typography>
                  ))}
                  {uploadResult.details.excelErrorsTruncated && (
                    <Typography variant="caption" display="block" fontStyle="italic">
                      Showing first {uploadResult.details.excelErrors.length} warnings (truncated)
                    </Typography>
                  )}
                </Box>
              )}
            </Box>
          )}
          {uploadResult.note && (
            <Typography variant="caption" display="block" sx={{ mt: 1, fontStyle: 'italic' }}>
              {uploadResult.note}
            </Typography>
          )}
        </Alert>
      )}

      <Stack spacing={3}>
        {/* Product Excel File Upload */}
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" mb={2}>
              {t("excel_upload_title")}
            </Typography>
            <Box mb={2}>
              <Typography variant="body2" color="text.secondary" mb={1}>
                {t("excel_upload_description")}
              </Typography>
              <Button
                variant="text"
                size="small"
                sx={{ textTransform: "none", pl: 0, pr: 0 }}
                onClick={() => setShowExcelInstructions((prev) => !prev)}
                disabled={uploading}
              >
                {showExcelInstructions
                  ? t("excel_upload_instructions_hide")
                  : t("excel_upload_instructions_button")}
              </Button>
              <Button
                variant="text"
                size="small"
                sx={{ textTransform: "none", pl: 0, pr: 0, ml: 1 }}
                component="a"
                href={previousProductExcelUrl || undefined}
                target="_blank"
                rel="noreferrer"
                disabled={uploading || previousProductExcelLoading || !previousProductExcelUrl}
              >
                {t("download_previous_excel")}
              </Button>
              {showExcelInstructions && (
                <Typography variant="body2" color="text.secondary">
                  {t("excel_upload_instructions_details")}
                </Typography>
              )}
            </Box>

            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelect(e.target.files, 'excel')}
            />

            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={() => excelInputRef.current?.click()}
              disabled={uploading}
            >
              {t("select_excel")}
            </Button>
          </CardContent>
        </Card>

        {/* Customer Excel File Upload */}
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" mb={2}>
              {t("customer_excel_upload_title")}
            </Typography>
            <Box mb={2}>
              <Typography variant="body2" color="text.secondary" mb={1}>
                {t("customer_excel_upload_description")}
              </Typography>
              <Button
                variant="text"
                size="small"
                sx={{ textTransform: "none", pl: 0, pr: 0 }}
                onClick={() => setShowCustomerExcelInstructions((prev) => !prev)}
                disabled={uploading}
              >
                {showCustomerExcelInstructions
                  ? t("excel_upload_instructions_hide")
                  : t("customer_excel_instructions_button")}
              </Button>
              {showCustomerExcelInstructions && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {t("customer_excel_instructions_details")}
                </Typography>
              )}
            </Box>

            <input
              ref={customerExcelInputRef}
              type="file"
              accept=".xlsx,.xls"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelect(e.target.files, 'customerExcel')}
            />

            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={() => customerExcelInputRef.current?.click()}
              disabled={uploading}
            >
              {t("select_customer_excel")}
            </Button>
          </CardContent>
        </Card>

        {/* Photos Upload */}
        <Card variant="outlined">
          <CardContent>
              <Typography variant="h6" mb={2}>
                {t("photos_upload_title")}
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={1.5}>
                {t("photos_upload_description")}
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                {t("photos_upload_hint")}
              </Typography>

            <Stack direction="row" spacing={2}>
              <input
                ref={photosInputRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e.target.files, 'photo')}
              />

              <input
                ref={folderInputRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                multiple
                // @ts-expect-error non-standard but supported in chromium
                webkitdirectory=""
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e.target.files, 'photo')}
              />

              <Button
                variant="outlined"
                startIcon={<UploadIcon />}
                onClick={() => photosInputRef.current?.click()}
                disabled={uploading}
              >
                {t("select_photos")}
              </Button>

              <Button
                variant="outlined"
                startIcon={<UploadIcon />}
                onClick={() => folderInputRef.current?.click()}
                disabled={uploading}
              >
                {t("select_folder")}
              </Button>

              <input
                ref={zipInputRef}
                type="file"
                accept=".zip"
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e.target.files, 'zip')}
              />

              <Button
                variant="outlined"
                startIcon={<ZipIcon />}
                onClick={() => zipInputRef.current?.click()}
                disabled={uploading}
              >
                {t("select_zip")}
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {/* WeChat QR Upload */}
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" mb={2}>
              {t("wechat_upload_title")}
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={1}>
              {t("wechat_upload_description")}
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              {t("wechat_upload_hint")}
            </Typography>

            <input
              ref={wechatInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelect(e.target.files, 'wechat')}
            />

            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={() => wechatInputRef.current?.click()}
              disabled={uploading}
            >
              {t("select_wechat_qr")}
            </Button>
          </CardContent>
        </Card>

        {/* File List */}
        {uploadedFiles.length > 0 && (
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" mb={2}>
                {t("selected_files")}
              </Typography>

              <List dense>
                {uploadedFiles.map((uploadedFile, index) => (
                  <ListItem key={index}>
                    {getFileIcon(uploadedFile.type)}
                    <ListItemText
                      primary={uploadedFile.file.name}
                      secondary={
                        <Box component="span" display="flex" alignItems="center" gap={1}>
                          <Chip
                            label={getFileTypeLabel(uploadedFile.type)}
                            size="small"
                            variant="outlined"
                          />
                          <span>{formatFileSize(uploadedFile.file.size)}</span>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => removeFile(index)}
                        disabled={uploading}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        )}

        {/* Upload Button */}
        {uploadedFiles.length > 0 && (
          <Box display="flex" justifyContent="center">
            <Button
              variant="contained"
              size="large"
              onClick={handleUpload}
              disabled={uploading}
              startIcon={uploading ? undefined : <UploadIcon />}
            >
              {uploading ? t("uploading") : t("upload_files")}
            </Button>
          </Box>
        )}

        {uploading && (
          <Box sx={{ width: '100%' }}>
            <LinearProgress
              variant={databaseProgress !== null ? "determinate" : "indeterminate"}
              value={databaseProgress !== null ? Math.min(databaseProgress, 100) : undefined}
            />
            <Typography variant="body2" color="text.secondary" align="center" mt={1}>
              {databaseProgress !== null
                ? t("database_progress_label", {
                    percent: Math.min(Math.round(databaseProgress), 100),
                  })
                : uploadProgress > 0
                  ? t("upload_progress_label", {
                      percent: Math.min(Math.round(uploadProgress), 100),
                    })
                  : t("processing_files")}
            </Typography>
            {progressError && (
              <Typography
                variant="caption"
                color="error"
                align="center"
                mt={0.5}
              >
                {progressError}
              </Typography>
            )}
          </Box>
        )}
      </Stack>
    </Box>
  );
}
