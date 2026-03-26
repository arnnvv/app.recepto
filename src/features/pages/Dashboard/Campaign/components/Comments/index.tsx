import React, { useState, useEffect, useRef } from "react";
import Styles from "./index.module.scss";
import { CRMEvents } from "@utils/constants/mixpanel-events";
import { track } from "@services/analytics/mixpanel";
import useClickOutside from "@hooks/use-click-outside";
import { useDebounce } from "@hooks/debounce";
import { useAddCommentMutation } from "@services/api/backend/comment";

interface CommentsProps {
  leadId: string;
  initialValue: string;
}

const Comments: React.FC<CommentsProps> = ({ leadId, initialValue }) => {
  const [value, setValue] = useState(initialValue);
  const [recentlyUpdated, setRecentlyUpdated] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const clickOutsideRef = useRef<HTMLDivElement>(null);

  useClickOutside(() => {
    if (isFocused) {
      setIsFocused(false);
      setRecentlyUpdated(true);
    }
  }, clickOutsideRef);

  const [addComment, { isSuccess: isAddCommentSuccess }] = useAddCommentMutation();

  const handleSubmit = async () => {
    track(CRMEvents.Comment, {
      lead_id: leadId,
      comment: value,
    });
    await addComment({
      leadId: leadId,
      comment: value,
      commentId: "",
    });
  };

  const debouncedHandleSubmit = useDebounce(() => {
    if (value !== initialValue) {
      handleSubmit();
    }
  }, 2000);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    debouncedHandleSubmit();
  };

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue, leadId]);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (recentlyUpdated) {
      timer = setTimeout(() => {
        setRecentlyUpdated(false);
      }, 3000);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [recentlyUpdated]);

  useEffect(() => {
    if (isAddCommentSuccess) {
      setRecentlyUpdated(true);
    }
  }, [isAddCommentSuccess]);

  return (
    <div
      ref={clickOutsideRef}
      onClick={(e) => {
        e.stopPropagation();
        setIsFocused(true);
      }}
      className={Styles.commentsTextareaContainer}
    >
      <textarea
        value={value}
        onChange={handleChange}
        placeholder="Add a comment..."
        className={[
          Styles.commentsTextarea,
          value ? Styles.commentsTextareaFilled : "",
          recentlyUpdated ? Styles.commentsTextareaUpdated : "",
          isFocused ? Styles.commentsTextareaFocused : Styles.commentsTextareaNofocused,
        ].join(" ")}
      />
    </div>
  );
};

export default Comments;
