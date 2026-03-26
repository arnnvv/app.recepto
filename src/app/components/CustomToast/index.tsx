import React from "react";
import { toast, Toaster, ToasterProps, ToastOptions } from "react-hot-toast";
import { X, Info } from "lucide-react";
import Lottie from "lottie-react";
import ToastSuccessIcon from "@/app/assets/icons/new/toast-success.svg";
import ToastErrorIcon from "@/app/assets/icons/new/toast-error.svg";
import ToastWarningIcon from "@/app/assets/icons/new/toast-warning.svg";
import ToastInfoIcon from "@/app/assets/icons/new/toast-info.svg";
import FeedbackAnimation from "@assets/animations/feedback.json";
import Styles from "./index.module.scss";

export type ToastType = "success" | "error" | "warning" | "info";

interface CustomToastProps {
  type: ToastType;
  message: string;
  title: string;
}

interface ToastFunctionOptions {
  duration?: number;
  position?: ToasterProps["position"];
}

const CustomToast: React.FC<CustomToastProps> = ({ type, message, title }) => {
  const getIcon = (): React.ReactNode => {
    switch (type) {
      case "success":
        return <img src={ToastSuccessIcon} />;
      // return <Check size={24} color="white" strokeWidth={3} />;
      case "error":
        return <img src={ToastErrorIcon} />;
      // return <X size={24} color="white" strokeWidth={3} />;
      case "warning":
        return <img src={ToastWarningIcon} />;
      // return <AlertTriangle size={24} color="white" strokeWidth={3} />;
      case "info":
        return <img src={ToastInfoIcon} />;

      // return <Info size={24} color="white" strokeWidth={3} />;
      default:
        return <Info size={24} color="white" strokeWidth={3} />;
    }
  };

  const getToastContainerClass = () => {
    switch (type) {
      case "success":
        return `${Styles.toastContainer} ${Styles.toastContainerSuccess}`;
      case "error":
        return `${Styles.toastContainer} ${Styles.toastContainerError}`;
      case "warning":
        return `${Styles.toastContainer} ${Styles.toastContainerWarning}`;
      case "info":
        return `${Styles.toastContainer} ${Styles.toastContainerInfo}`;
      default:
        return Styles.toastContainer;
    }
  };

  const getIconContainerClass = () => {
    switch (type) {
      case "success":
        return `${Styles.toastIconContainer} ${Styles.toastIconContainerSuccess}`;
      case "error":
        return `${Styles.toastIconContainer} ${Styles.toastIconContainerError}`;
      case "warning":
        return `${Styles.toastIconContainer} ${Styles.toastIconContainerWarning}`;
      case "info":
        return `${Styles.toastIconContainer} ${Styles.toastIconContainerInfo}`;
      default:
        return Styles.toastIconContainer;
    }
  };

  return (
    <div className={getToastContainerClass()}>
      <div className={getIconContainerClass()}>{getIcon()}</div>
      <div className={Styles.toastContent}>
        <h3 className={Styles.toastTitle}>{title}</h3>
        <p className={Styles.toastMessage}>{message}</p>
      </div>
      <button className={Styles.toastCloseButton} onClick={() => toast.dismiss()} aria-label="Close">
        <X size={26} color="#344054" strokeWidth={2} />
      </button>
    </div>
  );
};

const FeedbackSuccessToast: React.FC = () => (
  <div className={Styles.feedbackSuccessToast}>
    <div className={Styles.feedbackSuccessToastLottie}>
      <Lottie animationData={FeedbackAnimation} style={{ width: 48, height: 48 }} />
    </div>
    <p className={Styles.feedbackSuccessToastText}>Thanks! Your feedback helps us improve.</p>
    <button className={Styles.toastCloseButton} onClick={() => toast.dismiss()} aria-label="Close">
      <X size={20} color="#344054" strokeWidth={2} />
    </button>
  </div>
);

interface ToastService {
  success: (message: string, title?: string, options?: ToastFunctionOptions) => void;
  error: (message: string, title?: string, options?: ToastFunctionOptions) => void;
  warning: (message: string, title?: string, options?: ToastFunctionOptions) => void;
  info: (message: string, title?: string, options?: ToastFunctionOptions) => void;
}

export const showToast: ToastService = {
  success: (message, title = "Success", options = {}) => {
    const toastOptions: ToastOptions = {
      duration: options.duration || 4000,
      ...options,
    };

    toast.custom(
      (t) => (
        <div className={t.visible ? Styles.toastEnter : Styles.toastExit}>
          <CustomToast type="success" message={message} title={title} />
        </div>
      ),
      toastOptions
    );
  },

  error: (message, title = "Error", options = {}) => {
    const toastOptions: ToastOptions = {
      duration: options.duration || 5000,
      ...options,
    };

    toast.custom(
      (t) => (
        <div className={t.visible ? Styles.toastEnter : Styles.toastExit}>
          <CustomToast type="error" message={message} title={title} />
        </div>
      ),
      toastOptions
    );
  },

  warning: (message, title = "Warning", options = {}) => {
    const toastOptions: ToastOptions = {
      duration: options.duration || 5000,
      ...options,
    };

    toast.custom(
      (t) => (
        <div className={t.visible ? Styles.toastEnter : Styles.toastExit}>
          <CustomToast type="warning" message={message} title={title} />
        </div>
      ),
      toastOptions
    );
  },

  info: (message, title = "Info", options = {}) => {
    const toastOptions: ToastOptions = {
      duration: options.duration || 4000,
      ...options,
    };

    toast.custom(
      (t) => (
        <div className={t.visible ? Styles.toastEnter : Styles.toastExit}>
          <CustomToast type="info" message={message} title={title} />
        </div>
      ),
      toastOptions
    );
  },

  feedbackSuccess: (options = {}) => {
    const toastOptions: ToastOptions = {
      duration: options.duration || 4000,
      ...options,
    };

    toast.custom(
      (t) => (
        <div className={t.visible ? Styles.toastEnter : Styles.toastExit}>
          <FeedbackSuccessToast />
        </div>
      ),
      toastOptions
    );
  },
};

interface CustomToasterProps {
  position?: ToasterProps["position"];
  toastOptions?: Partial<ToastOptions>;
}

export const CustomToaster: React.FC<CustomToasterProps> = ({ position = "top-right", toastOptions = {} }) => {
  const defaultToastOptions: ToastOptions = {
    duration: 4000,
    style: {
      background: "transparent",
      boxShadow: "none",
      padding: 0,
    },
    ...toastOptions,
  };

  return <Toaster position={position} toastOptions={defaultToastOptions} containerClassName="custom-toaster-wrapper" />;
};
