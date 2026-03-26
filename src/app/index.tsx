import { RouterProvider } from "react-router-dom";
import router from "./routes";
import { CustomToaster } from "@components/CustomToast";
import Styles from "./index.module.scss";

function App() {
  return (
    <div className={Styles.app}>
      <CustomToaster />
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </div>
  );
}

export default App;
