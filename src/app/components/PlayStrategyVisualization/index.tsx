import { useRef, useMemo } from "react";
import { AnimatedBeam } from "./AnimatedBeam";
import { IntentNode } from "./IntentNode";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";
import { IntentEngine } from "@app/types/model/plays";
import ReceptoLogo from "@assets/icons/new/recepto-logo.svg";
import { getPlayColorScheme } from "@utils/color-scheme";

interface PlayStrategyVisualizationProps {
  steps?: IntentEngine[];
  playTitle?: string;
  playId?: string;
  preferHorizontalScroll?: boolean;
}

// Helper to get icon for source based on name
const getIconForSource = (name: string): string => {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("job") || lowerName.includes("hiring") || lowerName.includes("career"))
    return "mdi:briefcase-outline";
  if (lowerName.includes("tech") || lowerName.includes("software") || lowerName.includes("stack"))
    return "mdi:monitor-dashboard";
  if (lowerName.includes("social") || lowerName.includes("linkedin") || lowerName.includes("profile"))
    return "mdi:account-group-outline";
  if (lowerName.includes("news") || lowerName.includes("article")) return "mdi:newspaper-variant-outline";
  if (lowerName.includes("company") || lowerName.includes("firm")) return "mdi:domain";
  if (lowerName.includes("financial") || lowerName.includes("funding")) return "mdi:cash-multiple";
  if (lowerName.includes("intent") || lowerName.includes("signal")) return "mdi:radar";
  return "mdi:folder-open";
};

// Helper to get icon for intent engine based on title or description
const getIconForIntent = (title: string, description: string): string => {
  const lowerTitle = title.toLowerCase();
  const lowerDesc = description.toLowerCase();

  if (
    lowerTitle.includes("scan") ||
    lowerTitle.includes("search") ||
    lowerDesc.includes("monitor") ||
    lowerDesc.includes("scan")
  ) {
    return "mdi:magnify";
  }
  if (
    lowerTitle.includes("downsizing") ||
    lowerTitle.includes("layoff") ||
    lowerTitle.includes("alert") ||
    lowerDesc.includes("detect")
  ) {
    return "mdi:alert";
  }
  if (lowerTitle.includes("funding") || lowerTitle.includes("raise") || lowerDesc.includes("fund")) {
    return "mdi:currency-usd";
  }
  if (lowerTitle.includes("hiring") || lowerTitle.includes("job") || lowerDesc.includes("job")) {
    return "mdi:briefcase";
  }
  if (lowerTitle.includes("growth") || lowerDesc.includes("grow")) {
    return "mdi:trending-up";
  }
  // Default icon for intent
  return "mdi:lightbulb-on";
};

type Source = {
  name: string;
  description: string;
};

export type ParsedSourceDescription = {
  sources: Source[];
  thinkingSteps: string[];
};

const SOURCE_THINKING_SEPARATOR = "\n|\n";

// Parse sourceDescription: content before "\n|\n" = sources (Name: Description);
// content after "\n|\n" = AI thinking steps (one per line)
const parseSourceDescription = (sourceDescription?: string): ParsedSourceDescription => {
  if (!sourceDescription) return { sources: [], thinkingSteps: [] };

  const separatorIdx = sourceDescription.indexOf(SOURCE_THINKING_SEPARATOR);
  const sourcesPart = separatorIdx >= 0 ? sourceDescription.substring(0, separatorIdx) : sourceDescription;
  const thinkingPart =
    separatorIdx >= 0 ? sourceDescription.substring(separatorIdx + SOURCE_THINKING_SEPARATOR.length) : "";

  const sources = sourcesPart
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(":");
      if (idx > 0) {
        return {
          name: line.substring(0, idx).trim(),
          description: line.substring(idx + 1).trim(),
        };
      }
      return { name: line, description: "" };
    })
    .slice(0, 3); // show up to 3 sources

  const thinkingSteps = thinkingPart
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return { sources, thinkingSteps };
};

export const PlayStrategyVisualization: React.FC<PlayStrategyVisualizationProps> = ({
  steps = [],
  playTitle = "",
  playId,
  preferHorizontalScroll = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sourceRef0 = useRef<HTMLDivElement>(null);
  const sourceRef1 = useRef<HTMLDivElement>(null);
  const sourceRef2 = useRef<HTMLDivElement>(null);
  const receptoLogoRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  // Create refs for up to 10 intent nodes (should be more than enough)
  const intentRef0 = useRef<HTMLDivElement>(null);
  const intentRef1 = useRef<HTMLDivElement>(null);
  const intentRef2 = useRef<HTMLDivElement>(null);
  const intentRef3 = useRef<HTMLDivElement>(null);
  const intentRef4 = useRef<HTMLDivElement>(null);
  const intentRef5 = useRef<HTMLDivElement>(null);
  const intentRef6 = useRef<HTMLDivElement>(null);
  const intentRef7 = useRef<HTMLDivElement>(null);
  const intentRef8 = useRef<HTMLDivElement>(null);
  const intentRef9 = useRef<HTMLDivElement>(null);

  // Map of refs for easy access
  const intentRefs = useMemo(() => {
    return [
      intentRef0,
      intentRef1,
      intentRef2,
      intentRef3,
      intentRef4,
      intentRef5,
      intentRef6,
      intentRef7,
      intentRef8,
      intentRef9,
    ];
  }, []);

  // Sources (from first step) and per-step thinking steps
  const parsedFirst = useMemo(
    () => parseSourceDescription((steps[0] as { source_description?: string })?.source_description),
    [steps]
  );
  const sources: Source[] =
    parsedFirst.sources.length > 0
      ? parsedFirst.sources
      : [{ name: "Recepto Proprietary Sources", description: "Source data for the play" }];

  const stepsWithThinking = useMemo(() => {
    return steps.map((step) => {
      const parsed = parseSourceDescription((step as { source_description?: string }).source_description);
      return { ...step, thinkingSteps: parsed.thinkingSteps };
    });
  }, [steps]);
  const sourceRefs = useMemo(() => [sourceRef0, sourceRef1, sourceRef2], []);

  // Get play color scheme for Intent Node icons
  const playColorScheme = useMemo(() => getPlayColorScheme(playId ?? playTitle), [playId, playTitle]);

  // Generate gradient colors for beams
  const gradientColors = [
    { start: "#AFC4FF", stop: "#335CFF" },
    { start: "#335CFF", stop: "#4B7BFF" },
    { start: "#98A2B3", stop: "#D0D5DD" },
    { start: "#FDB022", stop: "#12B76A" },
  ];

  const rootClassName = [
    Styles.playStrategyVisualization,
    preferHorizontalScroll ? Styles.playStrategyVisualizationConstrained : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName}>
      <div ref={containerRef} className={Styles.playStrategyVisualizationContainer}>
        <div className={Styles.playStrategyVisualizationGrid} />
        <div className={Styles.playStrategyVisualizationNodes}>
          <div className={Styles.playStrategyVisualizationSourceNodes}>
            {sources.map((source, index) => (
              <div
                key={`source-${index}`}
                className={`${Styles.playStrategyVisualizationNodeGroup} ${Styles.playStrategyVisualizationNodeGroupSource}`}
              >
                <IntentNode
                  ref={sourceRefs[index]}
                  icon={
                    <Icon icon={getIconForSource(source.name)} className={Styles.playStrategyVisualizationNodeIcon} />
                  }
                  title={source.name}
                  description={source.description || "Data source for the play"}
                  variant="input"
                  showDescription={false}
                />
              </div>
            ))}
            <span className={Styles.playStrategyVisualizationNodeLabel}>Sources</span>
          </div>

          {steps.length > 0 && (
            <div
              className={`${Styles.playStrategyVisualizationNodeGroup} ${Styles.playStrategyVisualizationNodeGroupProcessor}`}
            >
              <div
                ref={receptoLogoRef}
                className={`${Styles.playStrategyVisualizationProcessorChip} ${Styles.tooltipWrapper}`}
                data-tooltip="Hunter 3.5 AI Model processes and analyzes data from multiple sources to identify intent signals and generate qualified leads"
              >
                <div className={Styles.playStrategyVisualizationProcessorChipCore}>
                  <img src={ReceptoLogo} alt="Recepto" className={Styles.playStrategyVisualizationProcessorChipLogo} />
                </div>
                <span className={Styles.playStrategyVisualizationProcessorChipText}>Hunter 3.5</span>
              </div>
              <span className={Styles.playStrategyVisualizationNodeLabel}>Agent</span>
            </div>
          )}

          {steps.length > 0 && (
            <div className={Styles.playStrategyVisualizationIntentNodes}>
              {stepsWithThinking.map((step, index) => (
                <div
                  key={step.intent_id}
                  className={`${Styles.playStrategyVisualizationNodeGroup} ${Styles.playStrategyVisualizationNodeGroupIntent} ${index === 0 ? Styles.playStrategyVisualizationNodeGroupFirstIntent : ""}`}
                >
                  <IntentNode
                    ref={intentRefs[index]}
                    icon={
                      <Icon
                        icon={getIconForIntent(step.title, step.description)}
                        className={Styles.playStrategyVisualizationNodeIcon}
                        style={{ color: playColorScheme.primary }}
                      />
                    }
                    title={step.title}
                    description={step.description}
                    variant="intent"
                    showDescription={true}
                    iconBackgroundColor={playColorScheme.background}
                    thinkingSteps={step.thinkingSteps}
                  />
                  <span className={Styles.playStrategyVisualizationNodeLabelIntent}>Intent #{index + 1}</span>
                </div>
              ))}
            </div>
          )}

          <div
            className={`${Styles.playStrategyVisualizationNodeGroup} ${Styles.playStrategyVisualizationNodeGroupOther} ${Styles.playStrategyVisualizationNodeGroupFilter}`}
          >
            <div ref={filterRef} className={Styles.playStrategyVisualizationMatchBadge}>
              <div className={Styles.playStrategyVisualizationMatchBadgeInner}>
                <div className={Styles.playStrategyVisualizationMatchBadgeIcon}>
                  <Icon icon="mdi:account-check-outline" className={Styles.playStrategyVisualizationNodeIcon} />
                </div>
              </div>
            </div>
            <span className={Styles.playStrategyVisualizationNodeLabelFilter}>ICP MATCH</span>
          </div>

          <div
            className={`${Styles.playStrategyVisualizationNodeGroup} ${Styles.playStrategyVisualizationNodeGroupOther} ${Styles.playStrategyVisualizationNodeGroupOutput}`}
          >
            <IntentNode
              ref={outputRef}
              icon={<Icon icon="mdi:check-circle" className={Styles.playStrategyVisualizationNodeIcon} />}
              title="Leads"
              description="Verified prospects ready for outreach"
              variant="output"
              showDescription={false}
            />
            <span className={Styles.playStrategyVisualizationNodeLabel}>Output</span>
          </div>
        </div>

        {/* Animated Beams - Dynamic based on nodes */}
        {steps.length > 0 && (
          <>
            {/* Beams from Sources to Recepto Logo */}
            {sources.slice(0, 3).map((_, sourceIndex) => {
              const curvature = sources.length === 1 ? -20 : sourceIndex === 0 ? -25 : 25;
              return (
                <AnimatedBeam
                  key={`source-to-logo-${sourceIndex}`}
                  containerRef={containerRef}
                  fromRef={sourceRefs[sourceIndex]}
                  toRef={receptoLogoRef}
                  curvature={curvature}
                  gradientStartColor={gradientColors[0].start}
                  gradientStopColor={gradientColors[0].stop}
                  pathColor="rgba(208, 213, 221, 0.85)"
                  pathWidth={2}
                />
              );
            })}

            {/* Beam from Recepto Logo to first Intent */}
            <AnimatedBeam
              containerRef={containerRef}
              fromRef={receptoLogoRef}
              toRef={intentRefs[0]}
              curvature={10}
              gradientStartColor={gradientColors[1].start}
              gradientStopColor={gradientColors[1].stop}
              pathColor="rgba(208, 213, 221, 0.85)"
              pathWidth={2}
              delay={0.3}
            />

            {/* Beams between Intent nodes */}
            {steps.slice(1).map((_, index) => {
              const fromIndex = index;
              const toIndex = index + 1;
              return (
                <AnimatedBeam
                  key={`intent-${toIndex}`}
                  containerRef={containerRef}
                  fromRef={intentRefs[fromIndex]}
                  toRef={intentRefs[toIndex]}
                  curvature={index % 2 === 0 ? 0 : 15}
                  gradientStartColor={gradientColors[Math.min(toIndex, gradientColors.length - 1)].start}
                  gradientStopColor={gradientColors[Math.min(toIndex, gradientColors.length - 1)].stop}
                  pathColor="rgba(208, 213, 221, 0.85)"
                  pathWidth={2}
                  delay={toIndex * 0.5}
                />
              );
            })}

            {/* Beam from last Intent to Filter */}
            {steps.length > 0 && (
              <AnimatedBeam
                containerRef={containerRef}
                fromRef={intentRefs[steps.length - 1]}
                toRef={filterRef}
                curvature={5}
                gradientStartColor={gradientColors[Math.min(steps.length, gradientColors.length - 1)].start}
                gradientStopColor={gradientColors[Math.min(steps.length, gradientColors.length - 1)].stop}
                pathColor="rgba(208, 213, 221, 0.85)"
                pathWidth={2}
                delay={steps.length * 0.5}
              />
            )}

            {/* Beam from Filter to Output */}
            <AnimatedBeam
              containerRef={containerRef}
              fromRef={filterRef}
              toRef={outputRef}
              curvature={-10}
              gradientStartColor="#f59e0b"
              gradientStopColor="#22c55e"
              pathColor="rgba(208, 213, 221, 0.85)"
              pathWidth={2}
              delay={(steps.length + 1) * 0.5}
            />
          </>
        )}

        {/* Fallback: If no steps, show simple Source(s) -> Filter -> Output flow */}
        {steps.length === 0 && (
          <>
            {sources.slice(0, 3).map((_, sourceIndex) => {
              const curvature = sources.length === 1 ? 0 : sourceIndex === 0 ? -20 : 20;
              return (
                <AnimatedBeam
                  key={`source-to-filter-${sourceIndex}`}
                  containerRef={containerRef}
                  fromRef={sourceRefs[sourceIndex]}
                  toRef={filterRef}
                  curvature={curvature}
                  gradientStartColor={gradientColors[0].start}
                  gradientStopColor="#f59e0b"
                  pathColor="rgba(208, 213, 221, 0.85)"
                  pathWidth={2}
                />
              );
            })}
            <AnimatedBeam
              containerRef={containerRef}
              fromRef={filterRef}
              toRef={outputRef}
              curvature={-10}
              gradientStartColor="#f59e0b"
              gradientStopColor="#22c55e"
              pathColor="rgba(208, 213, 221, 0.85)"
              pathWidth={2}
              delay={0.5}
            />
          </>
        )}
      </div>
    </div>
  );
};
