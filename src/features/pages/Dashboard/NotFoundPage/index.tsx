import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Styles from "./index.module.scss";
import NotFoundImage from "@assets/images/404/404image.png";

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleBackToHome = () => {
    navigate("/dashboard");
  };

  useEffect(() => {
    const img = new Image();
    img.src = NotFoundImage;
    img.onload = () => {
      setImageLoaded(true);
    };
  }, []);

  return (
    <div className={Styles.notFoundPage}>
      <div className={Styles.notFoundPageContent}>
        <div className={Styles.notFoundPageImageContainer}>
          {!imageLoaded && <div className={Styles.notFoundPageImagePlaceholder} />}
          <img
            src={NotFoundImage}
            alt="404 Not Found"
            className={`${Styles.notFoundPageImage} ${imageLoaded ? Styles.notFoundPageImageLoaded : ""}`}
            onLoad={() => setImageLoaded(true)}
          />
        </div>
        <div className={Styles.notFoundPageText}>
          <h2 className={Styles.notFoundPageTitle}>Page Not Found</h2>
          <p className={Styles.notFoundPageDescription}>
            Oops! The page you're looking for doesn't exist or has been moved.
          </p>
        </div>
        <button onClick={handleBackToHome} className={Styles.notFoundPageButton}>
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default NotFoundPage;
