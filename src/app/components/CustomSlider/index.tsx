import Styles from "./index.module.scss";
import Slider from "@mui/material/Slider/Slider.js";

type ColorVariant = "primary" | "secondary";

interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  markerStep?: number;
  variant?: ColorVariant;
  showMarks?: boolean;
  className?: string;
  showLabel?: boolean;
}

const CustomSlider = ({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 5,
  markerStep = 5,
  variant = "primary",
  showMarks = false,
  className = "",
  showLabel = false,
}: SliderProps) => {
  const handleChange = (_event: Event, newValue: number | number[]) => {
    onChange(newValue as number);
  };

  const getVariantColors = (variant: ColorVariant) => {
    const colors = {
      primary: {
        main: "var(--brand-500)",
        background: "var(--brand-50)",
        shadow: "var(--brand-500-16)", // 16% opacity
      },
      secondary: {
        main: "var(--warning-500)",
        background: "var(--warning-50)",
        shadow: "var(--warning-500-16)", // 16% opacity
      },
    };
    return colors[variant];
  };

  const colors = getVariantColors(variant);

  return (
    <div className={`${Styles.customSlider} ${className}`} data-variant={variant}>
      <Slider
        value={value}
        sx={{
          color: colors.main,
          "& .MuiSlider-root": {
            padding: "0.5rem 0",
          },
          "& .MuiSlider-thumb": {
            backgroundColor: "white",
            width: 15,
            height: 15,
            border: `2px solid ${colors.main}`,
            "&:focus, &:hover, &.Mui-active, &.Mui-focusVisible": {
              boxShadow: `0 0 0 8px ${colors.shadow}`,
            },
          },
          "& .MuiSlider-rail": {
            backgroundColor: "var(--brand-50)",
            height: "0.5rem",
            opacity: 1,
          },
          "& .MuiSlider-track": {
            backgroundColor: colors.main,
            height: "0.5rem",
          },
          "& .MuiSlider-valueLabel": {
            backgroundColor: colors.main,
            borderRadius: "0.45rem",
            fontSize: "0.75rem",
            fontWeight: 600,
            padding: "0.25rem 0.5rem",
            top: -10,
            transformOrigin: "bottom center",
          },
        }}
        valueLabelDisplay={showLabel ? "on" : "off"}
        step={step}
        min={min}
        max={max}
        onChange={handleChange}
      />

      {showMarks && (
        <div className={Styles.sliderMarksContainer}>
          {Array.from({ length: (max - min) / markerStep + 1 }).map((_, index) => {
            const markValue = min + index * markerStep;
            return (
              <div className={Styles.sliderMark} key={index}>
                <div className={Styles.sliderMarkIndicator} />
                <div className={Styles.sliderMarkText}>{markValue}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomSlider;
