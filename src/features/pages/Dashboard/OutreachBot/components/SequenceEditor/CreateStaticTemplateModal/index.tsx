import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import ModalWrapper from "@app/components/Modal";
import Styles from "./index.module.scss";
import { useEscapeKey } from "@app/hooks/use-escape-key";
import { useFocusTrap } from "@app/hooks/use-focus-trap";
import type { DripTemplate } from "@app/services/api/backend/outreach";
import { useCreateDripTemplateMutation } from "@app/services/api/backend/outreach";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import { getBodyKeyForPlatform, STATIC_TEMPLATE_VARIABLE_LIBRARY } from "@utils/get-node-variable";

const PLATFORM_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "email", label: "Email" },
  { value: "linkedin_message", label: "LinkedIn Message" },
];

function insertAtCursor(
  el: HTMLInputElement | HTMLTextAreaElement,
  text: string
): { newValue: string; newCursor: number } {
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  const value = el.value;
  const newValue = value.slice(0, start) + text + value.slice(end);
  return { newValue, newCursor: start + text.length };
}

interface CreateStaticTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (template: DripTemplate) => void;
  defaultPlatform?: string;
}

const CreateStaticTemplateModal: React.FC<CreateStaticTemplateModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  defaultPlatform,
}) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id ?? "";
  const [createDripTemplate, { isLoading: isCreating }] = useCreateDripTemplateMutation();

  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState(defaultPlatform ?? "email");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEscapeKey(isOpen, onClose);
  useFocusTrap(isOpen, containerRef);

  useEffect(() => {
    if (!isOpen) {
      setTitle("");
      setPlatform(defaultPlatform ?? "email");
      setDescription("");
      setSubject("");
      setBody("");
    } else if (defaultPlatform) {
      setPlatform(defaultPlatform);
    }
  }, [isOpen, defaultPlatform]);

  const isEmail = platform === "email";
  const canSubmit = title.trim().length > 0 && description.trim().length > 0 && body.trim().length > 0;

  const insertVariable = (target: "subject" | "body", variableId: string) => {
    const text = `[[${variableId}]]`;
    const el = target === "subject" ? subjectRef.current : bodyRef.current;
    if (!el) return;
    const { newValue, newCursor } = insertAtCursor(el, text);
    if (target === "subject") {
      setSubject(newValue);
    } else {
      setBody(newValue);
    }
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(newCursor, newCursor);
    });
  };

  const handleSubmit = async () => {
    if (!canSubmit || !companyId) return;
    const bodyKey = getBodyKeyForPlatform(platform);
    const outputFormat: Array<{ key: string; template: string; comments?: string }> = [];
    if (isEmail) {
      outputFormat.push({ key: "subject", template: subject.trim(), comments: "" });
    }
    outputFormat.push({ key: bodyKey, template: body.trim(), comments: "" });

    try {
      const result = await createDripTemplate({
        companyId,
        data: {
          title: title.trim(),
          template_platform: platform,
          description: description.trim(),
          output_format: outputFormat,
          template_type: "static",
          tags: [],
          category: "",
        },
      }).unwrap();
      showToast.success("Template created", "Static template was created successfully.");
      onCreated?.(result);
      onClose();
    } catch (_err) {
      showToast.error("Failed to create template", "Please try again.");
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  if (!isOpen) return null;

  const rootClassName = Styles.createStaticTemplateModal;

  return createPortal(
    <div ref={containerRef} className={rootClassName} onClick={handleOverlayClick}>
      <ModalWrapper
        title="Create static template"
        onClose={onClose}
        className={Styles.modalContent}
        footer={
          <div className={Styles.modalFooter}>
            <button type="button" className={Styles.cancelButton} onClick={onClose} disabled={isCreating}>
              Cancel
            </button>
            <button
              type="button"
              className={Styles.saveButton}
              onClick={handleSubmit}
              disabled={!canSubmit || isCreating}
            >
              {isCreating ? "Creating…" : "Create template"}
            </button>
          </div>
        }
      >
        <div className={Styles.modalBody}>
          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="static-template-title">
              Title
            </label>
            <input
              id="static-template-title"
              type="text"
              className={Styles.inputField}
              placeholder="e.g. Follow-up email"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="static-template-platform">
              Platform
            </label>
            <select
              id="static-template-platform"
              className={Styles.selectField}
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
            >
              {PLATFORM_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="static-template-description">
              Description
            </label>
            <textarea
              id="static-template-description"
              className={Styles.textareaField}
              placeholder="Brief description of this template"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          {isEmail && (
            <div className={Styles.inputContainer}>
              <label className={Styles.inputLabel} htmlFor="static-template-subject">
                Subject (optional)
              </label>
              <div className={Styles.fieldWithInsert}>
                <input
                  ref={subjectRef}
                  id="static-template-subject"
                  type="text"
                  className={Styles.inputField}
                  placeholder="e.g. Quick question about [[company_name]]"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <div className={Styles.variableInsertRow}>
                  <span className={Styles.variableInsertLabel}>Insert variable:</span>
                  <div className={Styles.variableInsertButtons}>
                    {STATIC_TEMPLATE_VARIABLE_LIBRARY.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className={Styles.variableInsertButton}
                        onClick={() => insertVariable("subject", v.id)}
                      >
                        <Plus size={12} />
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="static-template-body">
              Body (required)
            </label>
            <div className={Styles.fieldWithInsert}>
              <textarea
                ref={bodyRef}
                id="static-template-body"
                className={Styles.textareaField}
                placeholder="Hi [[first_name]], ..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={6}
              />
              <div className={Styles.variableInsertRow}>
                <span className={Styles.variableInsertLabel}>Insert variable:</span>
                <div className={Styles.variableInsertButtons}>
                  {STATIC_TEMPLATE_VARIABLE_LIBRARY.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={Styles.variableInsertButton}
                      onClick={() => insertVariable("body", v.id)}
                    >
                      <Plus size={12} />
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        {!canSubmit && !isCreating && (
          <p className={Styles.validationHint}>
            {!title.trim()
              ? "Title is required."
              : !description.trim()
                ? "Description is required."
                : "Body content is required."}
          </p>
        )}
      </ModalWrapper>
    </div>,
    document.body
  );
};

export default CreateStaticTemplateModal;
