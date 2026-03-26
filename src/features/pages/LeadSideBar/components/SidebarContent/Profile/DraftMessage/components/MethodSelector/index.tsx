import React from "react";
import Styles from "./index.module.scss";

interface OutreachMethod {
  id: string;
  name: string;
  icon: string;
  value: string | null;
}

interface MethodSelectorProps {
  methods: OutreachMethod[];
  selectedMethodId: {
    id: string;
    value: string;
  } | null;
  onMethodSelect: (methodId: string, value: string) => void;
}

const MethodSelector: React.FC<MethodSelectorProps> = ({ methods, selectedMethodId, onMethodSelect }) => {
  return (
    <div className={Styles.methodSelector}>
      <h3 className={Styles.methodSelectorTitle}>Select outreach method</h3>
      <div className={Styles.methodSelectorList}>
        {methods.map((method) => (
          <div
            key={method.id}
            className={Styles.methodSelectorItem}
            onClick={() => onMethodSelect(method.id, method.value ?? "")}
          >
            <div className={Styles.methodSelectorIcon}>
              <img src={method.icon} alt={method.name} className={Styles.methodSelectorIconImage} />
            </div>
            <span className={Styles.methodSelectorName}>{method.name}</span>
            <div
              className={`${Styles.methodSelectorRadioButton} ${selectedMethodId?.id === method.id ? Styles.selected : ""}`}
            >
              {selectedMethodId?.id === method.id && <div className={Styles.methodSelectorRadioSelected} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MethodSelector;
