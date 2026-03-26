import React, { useState } from "react";
import styles from "./index.module.scss";
import PlayIcon from "@assets/icons/new/play-button.png";
import ModalWrapper from "@components/Modal";
import BluePlayIcon from "@assets/icons/blue-play-button.svg";

interface MediaInfoCardProps {
  youtubeUrl?: string;
  title?: string;
  description?: string;
  className?: string;
  isClicked?: (value: boolean) => void;
}

const getAutoplayUrl = (url: string) => {
  if (url.includes("autoplay=1")) return url;
  return url.includes("?") ? `${url}&autoplay=1` : `${url}?autoplay=1`;
};

const getYoutubeThumbnail = (url: string) => {
  const videoId = url.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
  )?.[1];

  return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : "";
};

const MediaInfoCard: React.FC<MediaInfoCardProps> = ({ youtubeUrl, title, description, className, isClicked }) => {
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isThumbnailLoaded, setIsThumbnailLoaded] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  return (
    <div className={[styles.mediaInfoCard, className].join(" ")}>
      <div
        className={styles.mediaInfoCardImageWrapper}
        onClick={() => {
          setIsVideoPlaying(true);
          isClicked && isClicked(false);
        }}
      >
        {youtubeUrl ? (
          <>
            <img
              onLoadStart={() => setIsThumbnailLoaded(false)}
              src={getYoutubeThumbnail(youtubeUrl || "")}
              alt={title}
              className={[styles.mediaInfoCardImage, isThumbnailLoaded && styles.loaded].join(" ")}
              onLoad={() => setIsThumbnailLoaded(true)}
            />
            {!isThumbnailLoaded && <div className={styles.mediaInfoCardShimmer} />}
          </>
        ) : (
          <div className={styles.mediaInfoCardImagePlaceholder} />
        )}
        <div className={styles.mediaInfoCardPlayOverlay}>
          <img src={PlayIcon} alt="Play" />
        </div>
      </div>

      <h3 className={styles.mediaInfoCardTitle}>{title}</h3>
      <p className={styles.mediaInfoCardDescription}>{description}</p>

      {isVideoPlaying && (
        <ModalWrapper
          className="video-modal"
          title={
            <div className="video-modal-title">
              <img className="video-modal-title-icon" src={BluePlayIcon} alt="blue play icon" />
              <h2 className="video-modal-title-text">{title}</h2>
            </div>
          }
          onClose={() => {
            setIsVideoPlaying(false);
            setIsVideoLoaded(false);
          }}
        >
          <div className={styles.videoModalBody}>
            <iframe
              className={[styles.videoModalBodyVideo, isVideoLoaded && styles.loaded].join(" ")}
              src={getAutoplayUrl(youtubeUrl || "")}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => setIsVideoLoaded(true)}
            ></iframe>
            {!isVideoLoaded && <div className={styles.mediaInfoCardShimmer} />}
          </div>
        </ModalWrapper>
      )}
    </div>
  );
};

export default MediaInfoCard;
