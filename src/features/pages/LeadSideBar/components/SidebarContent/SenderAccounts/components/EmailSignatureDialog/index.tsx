import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import { useSetUnipileSignatureMutation } from "@app/services/api/backend/outreach-config";
import Styles from "./index.module.scss";

type EmailSignatureDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outreachConfigId: string;
  fromEmail: string;
  initialSignature?: string;
  initialSignatureImage?: string;
};

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const EmailSignatureDialog: React.FC<EmailSignatureDialogProps> = ({
  open,
  onOpenChange,
  outreachConfigId,
  fromEmail,
  initialSignature = "",
  initialSignatureImage,
}) => {
  const [signature, setSignature] = useState(initialSignature);
  const [signatureImage, setSignatureImage] = useState<string | undefined>(initialSignatureImage);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(initialSignatureImage ?? null);

  const [setUnipileSignature, { isLoading, isSuccess, isError }] = useSetUnipileSignatureMutation();

  useEffect(() => {
    if (open) {
      setSignature(initialSignature);
      setSignatureImage(initialSignatureImage);
      setImagePreviewUrl(initialSignatureImage ?? null);
    }
  }, [open, initialSignature, initialSignatureImage]);

  useEffect(() => {
    if (isSuccess && open) {
      onOpenChange(false);
      setSignature("");
      setSignatureImage(undefined);
      setImagePreviewUrl(null);
    }
  }, [isSuccess, open, onOpenChange]);

  const handleClose = () => {
    onOpenChange(false);
    setSignature("");
    setSignatureImage(undefined);
    setImagePreviewUrl(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    readFileAsDataUrl(file)
      .then((dataUrl) => {
        setSignatureImage(dataUrl);
        setImagePreviewUrl(dataUrl);
      })
      .catch(() => {
        setSignatureImage(undefined);
        setImagePreviewUrl(null);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      outreach_config_id: outreachConfigId,
      from_email: fromEmail,
      signature: signature.trim() || "",
      ...(signatureImage ? { signature_image: signatureImage } : {}),
    };
    setUnipileSignature(payload);
  };

  const hasExistingSignature = Boolean(initialSignature?.trim() || initialSignatureImage);

  const handleDelete = () => {
    setUnipileSignature({
      outreach_config_id: outreachConfigId,
      from_email: fromEmail,
      signature: "",
    });
  };

  const rootClassName = Styles.emailSignatureDialog;
  const formGroupClassName = Styles.emailSignatureDialogFormGroup;
  const labelClassName = Styles.emailSignatureDialogLabel;
  const inputClassName = Styles.emailSignatureDialogInput;
  const fileWrapClassName = Styles.emailSignatureDialogFileWrap;
  const fileInputClassName = Styles.emailSignatureDialogFileInput;
  const imagePreviewClassName = Styles.emailSignatureDialogImagePreview;
  const errorClassName = Styles.emailSignatureDialogError;
  const primaryButtonClassName = Styles.emailSignatureDialogPrimaryButton;
  const secondaryButtonClassName = Styles.emailSignatureDialogSecondaryButton;
  const deleteButtonClassName = Styles.emailSignatureDialogDeleteButton;
  const emailHintClassName = Styles.emailSignatureDialogEmailHint;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby="email-signature-dialog-description">
        <DialogHeader>
          <DialogTitle>Email signature</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="email-signature-dialog-description" className={emailHintClassName}>
            Set the signature for <strong>{fromEmail}</strong>
          </p>
          <form id="email-signature-form" onSubmit={handleSubmit} className={rootClassName}>
            <div className={formGroupClassName}>
              <label htmlFor="email-signature-text" className={labelClassName}>
                Signature text
              </label>
              <textarea
                id="email-signature-text"
                className={inputClassName}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="e.g. Best regards,&#10;Your Name"
                rows={4}
              />
            </div>
            <div className={formGroupClassName}>
              <label htmlFor="email-signature-image" className={labelClassName}>
                Signature image (optional)
              </label>
              <div className={fileWrapClassName}>
                <input
                  id="email-signature-image"
                  type="file"
                  accept="image/*"
                  className={fileInputClassName}
                  onChange={handleImageChange}
                  aria-label="Choose signature image"
                />
                {imagePreviewUrl && (
                  <img src={imagePreviewUrl} alt="Signature preview" className={imagePreviewClassName} />
                )}
              </div>
            </div>
            {isError && <p className={errorClassName}>Failed to save signature. Please try again.</p>}
          </form>
        </DialogBody>
        <DialogFooter>
          {hasExistingSignature && (
            <button type="button" className={deleteButtonClassName} onClick={handleDelete} disabled={isLoading}>
              Delete signature
            </button>
          )}
          <button type="button" className={secondaryButtonClassName} onClick={() => handleClose()}>
            Cancel
          </button>
          <button type="submit" form="email-signature-form" className={primaryButtonClassName} disabled={isLoading}>
            {isLoading ? "Saving…" : "Save signature"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EmailSignatureDialog;
