import React from "react";
import { Slider } from "@mui/material";
import "./index.scss";

interface CreditsSliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  markerStep?: number;
}

const CreditsSlider: React.FC<CreditsSliderProps> = ({
  value,
  onChange,
  min = 10,
  max = 120,
  step = 1,
  markerStep = 10,
}) => {
  const handleChange = (_event: Event, newValue: number | number[]) => {
    const numValue = newValue as number;
    if (onChange) {
      onChange(numValue);
    }
  };

  return (
    <div className="buy-credits-page-content-left-credits-slider">
      <div className="slider-container">
        <Slider
          value={value}
          sx={{
            color: "#2859DF",
            "& .MuiSlider-root": {
              padding: "0.5rem 0",
            },
            "& .MuiSlider-thumb": {
              backgroundColor: "white",
              width: 15,
              height: 15,
              "&:focus, &:hover, &.Mui-active, &.Mui-focusVisible": {
                boxShadow: "0 0 0 8px rgba(40, 89, 223, 0.16)",
              },
            },
            "& .MuiSlider-rail": {
              backgroundColor: "#E5EBFA",
              height: "0.5rem",
              opacity: 1,
            },
            "& .MuiSlider-track": {
              backgroundColor: "#2859DF",
              height: "0.5rem",
            },
            "& .MuiSlider-valueLabel": {
              backgroundColor: "#2859DF",
              borderRadius: "0.45rem",
              fontSize: "0.75rem",
              fontWeight: 600,
              padding: "0.25rem 0.5rem",
              top: -10,
              transformOrigin: "bottom center",
            },
          }}
          valueLabelDisplay="on"
          step={step}
          min={min}
          max={max}
          onChange={handleChange}
        />
      </div>
      <div className="slider-marks-container">
        {Array.from({ length: (max - min) / markerStep + 1 }).map((_, index) => {
          const markValue = min + index * markerStep;
          return (
            <div className="slider-mark" key={index}>
              <div className="slider-mark-indicator" />
              <div className="slider-mark-text">{markValue}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CreditsSlider;
