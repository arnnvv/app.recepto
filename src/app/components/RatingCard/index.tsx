import Styles from "./index.module.scss";

type RatingCardProps = {
  rating: number;
};

const RatingCard: React.FC<RatingCardProps> = (props) => {
  const { rating } = props;

  return (
    <div className={`${Styles.ratingCard} s${rating} is-solid`}>
      <div className={Styles.ratingCardRating}>{rating}</div>
    </div>
  );
};

export default RatingCard;
