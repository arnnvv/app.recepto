import React from "react";
import { MessageSquare } from "lucide-react";
import type { DripNode, DripEdge } from "@services/api/backend";
import { AbstractedDripGraph } from "../AbstractedDripGraph";
import Styles from "../index.module.scss";

export interface MessageGenerationStepProps {
  expectedActionNodesCount: number;
  generatedNodeIds: Set<string>;
  dripNodes: DripNode[];
  dripEdges: DripEdge[];
  isGenerating: boolean;
  getChannelIcon: (channel: string) => React.ReactNode;
}

export function MessageGenerationStep({
  expectedActionNodesCount,
  generatedNodeIds,
  dripNodes,
  dripEdges,
  isGenerating,
  getChannelIcon,
}: MessageGenerationStepProps) {
  if (expectedActionNodesCount === 0) {
    return (
      <div className={`${Styles.aiOnboardingPanel} ${Styles.fullHeightPanel}`}>
        <div className={Styles.panelInnerCol}>
          <div className={Styles.emptyBlock} aria-live="polite">
            <div className={Styles.emptyBlockIcon}>
              <MessageSquare size={32} strokeWidth={1.5} />
            </div>
            <p className={Styles.emptyBlockTitle}>No messages to generate</p>
            <p className={Styles.emptyBlockDescription}>This sequence has no message steps.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${Styles.aiOnboardingPanel} ${Styles.fullHeightPanel}`}>
      <div className={Styles.panelInnerCol}>
        <AbstractedDripGraph
          dripNodes={dripNodes}
          dripEdges={dripEdges}
          generatedNodeIds={generatedNodeIds}
          isGenerating={isGenerating}
          getChannelIcon={getChannelIcon}
        />
      </div>
    </div>
  );
}
