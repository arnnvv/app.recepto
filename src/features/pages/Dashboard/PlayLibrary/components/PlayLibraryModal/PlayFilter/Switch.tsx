import styled from "@emotion/styled";

interface SearchModeToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const SearchModeToggle = ({ checked, onChange }: SearchModeToggleProps) => {
  return (
    <StyledWrapper $checked={checked}>
      <div className="segmented-control">
        {/* Active indicator - slides based on checked state */}
        <div className={`active-indicator ${checked ? "right" : "left"}`} />

        {/* Search Tab */}
        <button type="button" className={`segment ${!checked ? "active" : ""}`} onClick={() => onChange(false)}>
          <div className="icon-wrapper">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.33" />
              <path d="M11 11L14 14" stroke="currentColor" strokeWidth="1.33" strokeLinecap="round" />
            </svg>
          </div>
          <span className="label">Search</span>
        </button>

        {/* Divider */}
        <div className={`divider ${checked ? "hidden" : ""}`} />

        {/* AI Search Tab */}
        <button type="button" className={`segment ${checked ? "active" : ""}`} onClick={() => onChange(true)}>
          <div className="icon-wrapper">
            {/* mingcute:ai-line icon */}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                fill="currentColor"
                d="M9.107 5.448c.598-1.75 3.016-1.803 3.725-.159l.06.16l.807 2.36a4 4 0 0 0 2.276 2.411l.217.081l2.36.806c1.75.598 1.803 3.016.16 3.725l-.16.06l-2.36.807a4 4 0 0 0-2.412 2.276l-.081.216l-.806 2.361c-.598 1.75-3.016 1.803-3.724.16l-.062-.16l-.806-2.36a4 4 0 0 0-2.276-2.412l-.216-.081l-2.36-.806c-1.751-.598-1.804-3.016-.16-3.724l.16-.062l2.36-.806A4 4 0 0 0 8.22 8.025l.081-.216zM11 6.094l-.806 2.36a6 6 0 0 1-3.49 3.649l-.25.091l-2.36.806l2.36.806a6 6 0 0 1 3.649 3.49l.091.25l.806 2.36l.806-2.36a6 6 0 0 1 3.49-3.649l.25-.09l2.36-.807l-2.36-.806a6 6 0 0 1-3.649-3.49l-.09-.25zM19 2a1 1 0 0 1 .898.56l.048.117l.35 1.026l1.027.35a1 1 0 0 1 .118 1.845l-.118.048l-1.026.35l-.35 1.027a1 1 0 0 1-1.845.117l-.048-.117l-.35-1.026l-1.027-.35a1 1 0 0 1-.118-1.845l.118-.048l1.026-.35l.35-1.027A1 1 0 0 1 19 2"
              />
            </svg>
          </div>
          <span className="label">AI Search</span>
          <span className="new-badge">New</span>
        </button>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div<{ $checked: boolean }>`
  display: inline-flex;

  .segmented-control {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 32px;
    background: rgba(0, 0, 0, 0.039);
    border-radius: 8px;
    box-shadow:
      inset 0px 0.25px 0.25px 0px rgba(0, 0, 0, 0.04),
      inset 0px 0.75px 0.75px 0px rgba(0, 0, 0, 0.02),
      inset 0px 4px 8px 0px rgba(0, 0, 0, 0.02);
    padding: 2px;
  }

  .active-indicator {
    position: absolute;
    height: 28px;
    top: 2px;
    background: #ffffff;
    border-radius: 6px;
    box-shadow:
      0px 0.5px 0.5px 0px rgba(0, 0, 0, 0.06),
      0px 1px 2px 0px rgba(0, 0, 0, 0.04),
      0px 3px 6px -1px rgba(0, 0, 0, 0.04),
      0px 6px 12px -3px rgba(0, 0, 0, 0.04);
    transition:
      left 0.2s ease,
      width 0.2s ease;

    &.left {
      left: 2px;
      width: 72px;
    }

    &.right {
      left: 76px;
      width: 130px;
    }
  }

  .divider {
    width: 1px;
    height: 12px;
    background: rgba(0, 0, 0, 0.051);
    opacity: 1;
    transition: opacity 0.2s ease;

    &.hidden {
      opacity: 0;
    }
  }

  .segment {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    padding: 4px 10px 4px 8px;
    border: none;
    background: transparent;
    cursor: pointer;
    transition: all 0.2s ease;
    gap: 4px;

    &.active .label {
      color: #262626;
    }

    &:not(.active) .label {
      color: rgba(38, 38, 38, 0.6);
    }

    &.active .icon-wrapper svg {
      color: #262626;
    }

    &:not(.active) .icon-wrapper svg {
      color: #71717a;
    }
  }

  .icon-wrapper {
    width: 14px;
    height: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .label {
    font-size: 12px;
    font-weight: 500;
    font-family: "Inter", sans-serif;
    line-height: 16px;
  }

  .new-badge {
    padding: 1px 4px;
    background: rgba(0, 0, 0, 0.039);
    border-radius: 3px;
    font-size: 10px;
    font-weight: 500;
    font-family: "Inter", sans-serif;
    line-height: 14px;
    color: rgba(38, 38, 38, 0.6);
    margin-left: 2px;
    margin-right: 4px;
  }
`;

export default SearchModeToggle;
export { SearchModeToggle as Switch };
