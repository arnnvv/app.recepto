const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>, defaultImage: string) => {
  event.currentTarget.src = defaultImage;
};

export default handleImageError;
