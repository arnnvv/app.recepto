import React, { useState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import Styles from "./index.module.scss";

export interface Segment {
  id: string;
  label: string;
  value: string;
  forecast: number;
  forecastLabel?: string;
  barColor: string;
  fillPercentage: number;
}

export interface CardData {
  title: string;
  channelIcon?: string;
  rightIcon?: string;
  segments: Segment[];
}

interface StatCardProps {
  data: CardData;
  selectedTimePeriod: number;
  setSelectedTimePeriod: (period: number) => void;
  timePeriodOptions: Array<{ label: string; value: number }>;
  isDigitsLoading?: boolean;
}

const CountUp = ({ value }: { value: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest).toLocaleString());
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(count, value, { duration: 1, ease: "easeOut" });
    return controls.stop;
  }, [value]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
};

export const StatCard: React.FC<StatCardProps> = ({
  data,
  selectedTimePeriod,
  isDigitsLoading = false,
  // setSelectedTimePeriod, // Keeping props but unused for now
  // timePeriodOptions,
}) => {
  const [selectedId, setSelectedId] = useState<string>(data.segments[0].id);
  const [isHovered, setIsHovered] = useState(false);

  // Auto-cycle logic
  useEffect(() => {
    if (isHovered) return;

    const interval = setInterval(() => {
      setSelectedId((prevId) => {
        const currentIndex = data.segments.findIndex((s) => s.id === prevId);
        const nextIndex = (currentIndex + 1) % data.segments.length;
        return data.segments[nextIndex].id;
      });
    }, 5000); // 5 seconds interval

    return () => clearInterval(interval);
  }, [data.segments, isHovered]);

  const activeSegment = data.segments.find((s) => s.id === selectedId) || data.segments[0];

  // Helper to parse value string to number for CountUp (assuming value might be "1,234")
  const parseValue = (val: string) => parseInt(val.replace(/,/g, ""), 10) || 0;

  return (
    <div className={Styles.statCard} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
      {/* Header */}
      <div className={Styles.statCardHeader}>
        <div className={Styles.statCardHeaderLeft}>
          {data.channelIcon && <img src={data.channelIcon} alt="" className={Styles.statCardChannelIcon} />}
          <span className={Styles.statCardHeaderTitle}>{data.title}</span>
        </div>
        {data.rightIcon && <img src={data.rightIcon} alt="" className={Styles.statCardHeaderRightIcon} />}
        <div className={Styles.statsCardFooterTimeDifference}>
          In last {selectedTimePeriod === 1 ? "1 day" : `${selectedTimePeriod} days`}
        </div>
      </div>

      {/* Main Stat Area */}
      <div className={Styles.statCardMain}>
        <div className={Styles.statCardValue}>
          {isDigitsLoading ? (
            <span className={Styles.statCardValueLoader} aria-hidden>
              <Loader2 size={28} />
            </span>
          ) : (
            <CountUp value={parseValue(activeSegment.value)} />
          )}
        </div>
        <div className={Styles.statCardForecast}>
          <AnimatePresence mode="wait">
            <motion.span
              key={activeSegment.label}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2 }}
              className={Styles.statCardForecastLabel}
            >
              {activeSegment.label}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      {/* Segments / Bars Area */}
      <div className={Styles.statCardSegments}>
        {data.segments.map((segment, index) => {
          const isSelected = selectedId === segment.id;
          return (
            <div
              key={segment.id}
              onClick={() => setSelectedId(segment.id)}
              className={`${Styles.statCardSegment} ${index !== 0 ? Styles.statCardSegmentWithBorder : ""}`}
            >
              <div className={Styles.statCardSegmentTouchTarget} />
              <div className={Styles.statCardSegmentContent}>
                {/* Label */}
                <span
                  className={`${Styles.statCardSegmentLabel} ${
                    isSelected ? Styles.statCardSegmentLabelSelected : Styles.statCardSegmentLabelUnselected
                  }`}
                >
                  {segment.label}
                </span>

                {/* Bar */}
                <div className={Styles.statCardSegmentBarContainer}>
                  <motion.div
                    className={`${Styles.statCardSegmentBar} ${
                      isSelected ? Styles.statCardSegmentBarSelected : Styles.statCardSegmentBarUnselected
                    } ${Styles[segment.barColor]}`}
                    initial={false}
                    animate={{
                      width: `${segment.fillPercentage}%`, // Using opacity for selection mostly, but width also animates if data changes
                      opacity: isSelected ? 1 : 0.4,
                    }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatCard;
