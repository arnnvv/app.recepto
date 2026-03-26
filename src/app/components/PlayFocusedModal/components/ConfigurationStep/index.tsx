import EditableWidget from "@features/pages/Dashboard/Configuration/components/EditableWidget";
import ContentShimmer from "@app/components/ContentShimmer";
import { IntentEngine } from "@app/types/model/plays";
import Styles from "./index.module.scss";

export type ConfigurationStepProps = {
  detailedConfig: { steps: IntentEngine[] } | null | undefined;
  editedValues: Record<string, unknown>;
  onEditedValuesChange: (key: string, value: unknown) => void;
  isLoadingConfig: boolean;
};

const ConfigurationStep: React.FC<ConfigurationStepProps> = ({
  detailedConfig,
  editedValues,
  onEditedValuesChange,
  isLoadingConfig,
}) => {
  const sectionClassName = Styles.configurationStepSection;
  const blockClassName = Styles.configurationStepBlock;
  const emptyClassName = Styles.configurationStepEmpty;

  if (isLoadingConfig) {
    return (
      <div className={sectionClassName}>
        <div className={blockClassName}>
          <ContentShimmer variant="generic" rows={4} ariaLabel="Loading configuration" />
        </div>
      </div>
    );
  }

  if (!detailedConfig?.steps || detailedConfig.steps.length === 0) {
    return (
      <div className={sectionClassName}>
        <div className={blockClassName}>
          <div className={emptyClassName}>No configuration available for this play.</div>
        </div>
      </div>
    );
  }

  return (
    <div className={sectionClassName}>
      {detailedConfig.steps.map((intentEngine) => (
        <div key={intentEngine.intent_id} className={blockClassName}>
          {intentEngine.widgets.map((widget) => (
            <div key={widget.key} className={Styles.configurationStepWidget}>
              <EditableWidget
                widget={widget}
                value={editedValues[widget.key] ?? (widget.parameters.length === 1 ? null : {})}
                onChange={(key: string, value: unknown) => {
                  onEditedValuesChange(key, value);
                }}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default ConfigurationStep;
