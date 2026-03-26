import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import store from "@store";
import "./index.scss";
import App from "@app";

createRoot(document.getElementById("root")!).render(
  <Provider store={store}>
    <App />
  </Provider>
);

if (import.meta.env.PROD) {
  void Promise.all([import("@services/sentry"), import("@services/newrelic")]);
}
