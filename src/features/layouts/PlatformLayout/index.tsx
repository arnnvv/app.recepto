import CenterContentLayout from "@app/layouts/CenterContent";
import { Outlet } from "react-router-dom";

const PlatformLayout = () => {
  return (
    <CenterContentLayout>
      <Outlet />
    </CenterContentLayout>
  );
};

export default PlatformLayout;
