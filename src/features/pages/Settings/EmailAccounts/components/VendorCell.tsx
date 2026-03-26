import React from "react";
import Styles from "./VendorCell.module.scss";

interface VendorCellProps {
  vendor: string;
}

const VendorCell: React.FC<VendorCellProps> = ({ vendor }) => {
  return (
    <div className={Styles.vendorCell}>
      <span className={Styles.vendor}>{vendor}</span>
    </div>
  );
};

export default VendorCell;
