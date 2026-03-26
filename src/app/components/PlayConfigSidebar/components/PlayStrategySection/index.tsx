import { Info, ArrowRight } from "lucide-react";
import { PlayStrategyVisualization } from "@app/components/PlayStrategyVisualization";
import PlayHypothesisBanner from "@features/pages/Dashboard/HomePage/components/PlayHypothesisBanner";
import { PlayConfiguration } from "@app/types/model/plays";
import { IntentEngine } from "@app/types/model/plays";
import Styles from "./index.module.scss";

export type PlayStrategySectionProps = {
  steps?: IntentEngine[];
  playTitle: string;
  playData: PlayConfiguration;
  selectedInstanceId?: string;
  preferHorizontalScroll?: boolean;
  onConfigureClick?: () => void;
};

const PlayStrategySection: React.FC<PlayStrategySectionProps> = ({
  steps,
  playTitle,
  playData,
  selectedInstanceId,
  preferHorizontalScroll = false,
  onConfigureClick,
}) => {
  const rootClassName = Styles.playStrategySection;

  const instanceHypothesis = selectedInstanceId
    ? playData.instances?.find((i) => i.id === selectedInstanceId)?.hypothesis
    : undefined;
  const playDataHypothesis = (playData as { hypothesis?: string }).hypothesis;
  const hypothesis = instanceHypothesis ?? playDataHypothesis;

  const strategyCardClassName = Styles.playStrategySectionCard;
  const strategyCardHeaderClassName = Styles.playStrategySectionCardHeader;
  const strategyCardHeaderLeftClassName = Styles.playStrategySectionCardHeaderLeft;
  const strategyCardTitleClassName = Styles.playStrategySectionCardTitle;
  const infoIconClassName = Styles.playStrategySectionCardInfoIcon;
  const tooltipWrapperClassName = Styles.tooltipWrapper;
  const strategyCardContentClassName = Styles.playStrategySectionCardContent;

  return (
    <div className={rootClassName}>
      <div className={strategyCardClassName}>
        <div className={strategyCardHeaderClassName}>
          <div className={strategyCardHeaderLeftClassName}>
            <h3 className={strategyCardTitleClassName}>Play Strategy</h3>
            <div
              className={`${infoIconClassName} ${tooltipWrapperClassName}`}
              data-tooltip="Visualize how this play processes leads through different stages from input to output"
            >
              <Info size={18} />
            </div>
          </div>
        </div>
        <div className={strategyCardContentClassName}>
          <PlayStrategyVisualization
            steps={steps}
            playTitle={playTitle}
            playId={selectedInstanceId ?? playData?.id}
            preferHorizontalScroll={preferHorizontalScroll}
          />
        </div>
      </div>

      <PlayHypothesisBanner hypothesis={hypothesis} playTitle={playTitle} playId={selectedInstanceId ?? playData?.id} />

      {onConfigureClick && (
        <div className={Styles.playStrategySectionCTA}>
          <button className={Styles.playStrategySectionCtaButton} onClick={onConfigureClick}>
            Configure this play
            <ArrowRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  );
};

export default PlayStrategySection;
