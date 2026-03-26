import { ChangeEvent, useEffect, useState } from "react";
import { Plus, X, Check, PencilLine, Trash2 } from "lucide-react";
import {
  getGlobalConfig,
  GlobalConfigPayload,
  ReachoutTone,
  updateGlobalConfig,
} from "@app/services/api/backend/config";
import CardBackground1 from "@/app/assets/images/template_module/CardBackground1.png";
import CardBackground2 from "@/app/assets/images/template_module/CardBackground2.png";
import CardBackground3 from "@/app/assets/images/template_module/CardBackground3.png";
import CardBackground4 from "@/app/assets/images/template_module/CardBackground4.png";
import CardBackground5 from "@/app/assets/images/template_module/CardBackground5.png";
import ContentShimmer from "@app/components/ContentShimmer";
import Styles from "./index.module.scss";

const CARD_BACKGROUNDS = [CardBackground1, CardBackground2, CardBackground3, CardBackground4, CardBackground5];

type StatusMessage = {
  type: "success" | "error";
  text: string;
};

type ToneModalMode = "create" | "edit";

type ToneModalProps = {
  isOpen: boolean;
  mode: ToneModalMode;
  initialTone?: ReachoutTone;
  onClose: () => void;
  onSave: (toneName: string, examples: string[], originalName?: string) => void;
};

const ToneModal = ({ isOpen, mode, initialTone, onClose, onSave }: ToneModalProps) => {
  const [toneName, setToneName] = useState("");
  const [examples, setExamples] = useState<string[]>([""]);

  useEffect(() => {
    if (isOpen && mode === "edit" && initialTone) {
      setToneName(initialTone.name);
      setExamples(initialTone.examples.length > 0 ? [...initialTone.examples] : [""]);
    } else if (!isOpen) {
      setToneName("");
      setExamples([""]);
    }
  }, [isOpen, mode, initialTone]);

  if (!isOpen) return null;

  const handleExampleChange = (index: number, value: string) => {
    setExamples((prev) => prev.map((example, idx) => (idx === index ? value : example)));
  };

  const handleAddExample = () => {
    setExamples((prev) => [...prev, ""]);
  };

  const handleRemoveExample = (index: number) => {
    setExamples((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveTone = () => {
    const trimmedName = toneName.trim();
    const validExamples = examples.map((example) => example.trim()).filter(Boolean);

    if (!trimmedName || validExamples.length === 0) {
      return;
    }

    onSave(trimmedName, validExamples, mode === "edit" ? initialTone?.name : undefined);
    setToneName("");
    setExamples([""]);
  };

  const isSaveDisabled = !toneName.trim() || examples.every((example) => example.trim() === "");
  const isEditMode = mode === "edit";

  return (
    <>
      <div className={Styles.customToneDrawerOverlay} onClick={onClose} />
      <div className={Styles.customToneDrawer}>
        <div className={Styles.customToneDrawerHeader}>
          <h3>{isEditMode ? "Edit Tone" : "Create Custom Tone"}</h3>
          <button className={Styles.customToneDrawerCloseButton} onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <div className={Styles.customToneDrawerContent}>
          <div className={Styles.formField}>
            <label htmlFor="tone-name">Tone Name *</label>
            <input
              id="tone-name"
              type="text"
              placeholder="e.g., My Personal Style"
              value={toneName}
              onChange={(event) => setToneName(event.target.value)}
              className={Styles.formInput}
            />
          </div>
          <div className={Styles.formField}>
            <label htmlFor="tone-examples">Examples * (At least one required, more is better)</label>
            <p className={Styles.formFieldHint}>
              Share examples of how you typically communicate. This helps us understand your unique style.
            </p>
            {examples.map((example, index) => (
              <div key={index} className={Styles.exampleInputWrapper}>
                <textarea
                  placeholder={`Example ${index + 1}...`}
                  value={example}
                  onChange={(event) => handleExampleChange(index, event.target.value)}
                  className={Styles.formTextarea}
                  rows={3}
                />
                {examples.length > 1 && (
                  <button
                    type="button"
                    className={Styles.removeExampleButton}
                    onClick={() => handleRemoveExample(index)}
                    aria-label="Remove example"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            ))}
            <button type="button" className={Styles.addExampleButton} onClick={handleAddExample}>
              <Plus size={16} />
              <span>Add Another Example</span>
            </button>
          </div>
        </div>
        <div className={Styles.customToneDrawerFooter}>
          <button className={Styles.cancelFormButton} onClick={onClose}>
            Cancel
          </button>
          <button className={Styles.saveFormButton} onClick={handleSaveTone} disabled={isSaveDisabled}>
            <Check size={16} />
            <span>{isEditMode ? "Save Changes" : "Create Tone"}</span>
          </button>
        </div>
      </div>
    </>
  );
};

const TemplateConfig = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [guidelines, setGuidelines] = useState("");
  const [tonalities, setTonalities] = useState<ReachoutTone[]>([]);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ToneModalMode>("create");
  const [editingTone, setEditingTone] = useState<ReachoutTone | undefined>(undefined);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const config = await getGlobalConfig();
        setGuidelines(config.reachout_guidelines || "");
        setTonalities(config.reachout_tonality || []);
      } catch (_error) {
        setStatus({ type: "error", text: "Failed to load template configuration." });
      } finally {
        setIsLoading(false);
      }
    };

    fetchConfig();
  }, []);

  const handleToneSelection = (selectedToneName: string) => {
    setTonalities((prev) => prev.map((tone) => ({ ...tone, active: tone.name === selectedToneName })));
    setStatus(null);
  };

  const handleGuidelinesChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setGuidelines(event.target.value);
    setStatus(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setStatus(null);

    const payload: GlobalConfigPayload = {
      config: {
        reachout_guidelines: guidelines,
        reachout_tonality: tonalities,
      },
    };

    // eslint-disable-next-line no-console
    console.log("Saving global config with payload:", JSON.stringify(payload, null, 2));

    try {
      await updateGlobalConfig(payload);
      // eslint-disable-next-line no-console
      console.log("Global config saved successfully");
      setStatus({ type: "success", text: "Configuration saved!" });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to save global config:", error);
      setStatus({ type: "error", text: "Unable to save configuration. Please try again." });
    } finally {
      setIsSaving(false);
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditingTone(undefined);
    setModalOpen(true);
  };

  const openEditModal = (tone: ReachoutTone, event: React.MouseEvent) => {
    event.stopPropagation();
    setModalMode("edit");
    setEditingTone(tone);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTone(undefined);
  };

  const handleToneSave = (toneName: string, examplesArray: string[], originalName?: string) => {
    if (modalMode === "edit" && originalName) {
      // Edit existing tone
      setTonalities((prev) =>
        prev.map((tone) => (tone.name === originalName ? { ...tone, name: toneName, examples: examplesArray } : tone))
      );
    } else {
      // Create new tone
      setTonalities((prev) => {
        const updatedTonalities = prev.map((tone) => ({ ...tone, active: false }));
        const newTone: ReachoutTone = {
          name: toneName,
          examples: examplesArray,
          active: true,
        };
        return [...updatedTonalities, newTone];
      });
    }
    closeModal();
    setStatus(null);
  };

  const handleDeleteTone = (toneName: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setTonalities((prev) => {
      const filtered = prev.filter((tone) => tone.name !== toneName);
      // If the deleted tone was active, make the first remaining tone active
      const wasActive = prev.find((tone) => tone.name === toneName)?.active;
      if (wasActive && filtered.length > 0) {
        filtered[0].active = true;
      }
      return filtered;
    });
    setStatus(null);
  };

  if (isLoading) {
    return (
      <div className={Styles.templateConfig}>
        <div className={Styles.pageHeader}>
          <h1>Template Config</h1>
          <div className={Styles.pageHeaderRow}>
            <p>Configure your messaging tonality and guidelines for all outreach communications.</p>
          </div>
        </div>
        <div className={Styles.loadingState}>
          <ContentShimmer variant="generic" rows={4} ariaLabel="Loading template config" />
        </div>
      </div>
    );
  }

  const activeToneName = tonalities.find((tone) => tone.active)?.name;

  return (
    <div className={Styles.templateConfig}>
      <div className={Styles.pageHeader}>
        <h1>Template Config</h1>
        <div className={Styles.pageHeaderRow}>
          <p>Configure your messaging tonality and guidelines for all outreach communications.</p>
          <button className={Styles.saveFormButton} onClick={handleSave} disabled={isSaving}>
            <Check size={16} />
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {status && (
        <div
          className={[Styles.statusBanner, status.type === "error" ? Styles.errorBanner : Styles.successBanner].join(
            " "
          )}
        >
          {status.text}
        </div>
      )}

      <div className={Styles.contentWrapper}>
        <div className={Styles.section}>
          <div className={Styles.sectionHeader}>
            <h2>Tonality</h2>
            <p className={Styles.sectionDescription}>
              Select a tone that matches your communication style. You can also create a custom tone by providing
              examples of how you typically communicate.
            </p>
          </div>

          <div className={Styles.tonesGrid}>
            {tonalities.map((tone, index) => (
              <div
                key={tone.name}
                className={[Styles.toneCard, tone.active ? Styles.toneCardSelected : ""].join(" ")}
                style={{ backgroundImage: `url(${CARD_BACKGROUNDS[index % CARD_BACKGROUNDS.length]})` }}
                onClick={() => handleToneSelection(tone.name)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && handleToneSelection(tone.name)}
              >
                <div className={Styles.toneCardHeader}>
                  <div className={Styles.toneCardRadio}>
                    {tone.active && <div className={Styles.toneCardRadioSelected} />}
                  </div>
                  <h3>{tone.name}</h3>
                  <div className={Styles.toneCardActions}>
                    <button
                      className={Styles.toneCardActionButton}
                      onClick={(e) => openEditModal(tone, e)}
                      aria-label="Edit tone"
                    >
                      <PencilLine size={16} />
                    </button>
                    <button
                      className={[Styles.toneCardActionButton, Styles.toneCardActionButtonDelete].join(" ")}
                      onClick={(e) => handleDeleteTone(tone.name, e)}
                      aria-label="Delete tone"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {tone.examples.length > 0 && (
                  <div className={Styles.toneCardExamples}>
                    <span className={Styles.toneCardExamplesLabel}>Examples:</span>
                    <ul>
                      {tone.examples.map((example, idx) => (
                        <li key={idx}>{example}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}

            <button className={Styles.addCustomToneButton} onClick={openCreateModal}>
              <Plus size={20} />
              <span>Add Custom Tone</span>
            </button>
          </div>
        </div>

        <div className={Styles.section}>
          <div className={Styles.sectionHeader}>
            <h2>Guidelines</h2>
            <p className={Styles.sectionDescription}>
              Define high-level messaging guidelines, do&apos;s and don&apos;ts for all your outreach communications.
            </p>
          </div>

          <div className={Styles.guidelinesWrapper}>
            <textarea
              placeholder="Enter your messaging guidelines here...&#10;&#10;Examples:&#10;- Don't mention proprietary data&#10;- Keep messages non-salesy&#10;- Always be respectful and professional&#10;- Focus on value and solutions"
              value={guidelines}
              onChange={handleGuidelinesChange}
              className={Styles.guidelinesTextarea}
              rows={12}
            />
          </div>
        </div>
      </div>

      <ToneModal
        isOpen={modalOpen}
        mode={modalMode}
        initialTone={editingTone}
        onClose={closeModal}
        onSave={handleToneSave}
      />

      {activeToneName && (
        <div className={Styles.activeToneHelper}>
          <p>
            Active tone: <strong>{activeToneName}</strong>
          </p>
        </div>
      )}
    </div>
  );
};

export default TemplateConfig;
