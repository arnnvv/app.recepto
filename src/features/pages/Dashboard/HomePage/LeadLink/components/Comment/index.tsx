import React, { useState, useRef } from "react";
import Avatar from "@app/components/Avatar";
import Styles from "./index.module.scss";
import SendIcon from "@assets/icons/lead-link/send.svg";
import { formatRelativeDate, handleLeadTime } from "@utils/date";
import { useAddCommentMutation, useUpdateCommentMutation } from "@app/services/api/backend/comment";
import { Comment as CommentType } from "@app/types";
import CommentSkeleton from "./CommentSkeleton";

type CommentProps = {
  leadId: string;
  userName: string;
  photoUrl: string;
  comments: CommentType[];
};

const Comment: React.FC<CommentProps> = ({ leadId, userName, photoUrl, comments }) => {
  const [isEditMode, setIsEditMode] = useState<{ id: string; isEditMode: boolean } | null>(null);
  const commentTextRef = useRef<HTMLTextAreaElement>(null);

  const [addComment, { isLoading: isAddCommentLoading }] = useAddCommentMutation();
  const [updateComment] = useUpdateCommentMutation();

  const handleSaveChanges = () => {
    const commentText = commentTextRef.current?.value || "";
    if (isEditMode && commentText.trim()) {
      updateComment({
        leadId: leadId,
        comment: commentText,
        commentId: isEditMode.id,
      });

      setIsEditMode(null);
      if (commentTextRef.current) {
        commentTextRef.current.value = "";
      }
    }
  };

  const handleEditComment = (comment: CommentType) => {
    setIsEditMode({ id: comment.id, isEditMode: true });
    if (commentTextRef.current) {
      commentTextRef.current.value = comment.comment;
    }
  };

  const handleCancel = () => {
    setIsEditMode(null);
    if (commentTextRef.current) {
      commentTextRef.current.value = "";
    }
  };

  const handleSendComment = () => {
    const commentText = commentTextRef.current?.value || "";
    if (isEditMode?.isEditMode) {
      handleSaveChanges();
    } else {
      if (commentText.trim()) {
        addComment({
          leadId: leadId,
          comment: commentText,
          commentId: isEditMode?.id ?? "",
        });
      }
    }
    if (commentTextRef.current) {
      commentTextRef.current.value = "";
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendComment();
    }
  };

  const isCommentEdited = (comment: CommentType) => {
    const createdTime = new Date(comment.created_at).getTime();
    const updatedTime = new Date(comment.updated_at).getTime();
    return createdTime !== updatedTime;
  };

  return (
    <div className={Styles.comment}>
      <h1 className={Styles.commentTitle}>Comments</h1>
      <div className={Styles.commentBox}>
        <Avatar src={photoUrl} name={userName || "Unknown User"} size="sm" />
        <textarea
          ref={commentTextRef}
          placeholder="Add a comment"
          className={Styles.commentBoxInput}
          rows={1}
          onKeyDown={handleKeyPress}
        />
        <div className={Styles.commentBoxSendButton} onClick={() => handleSendComment()}>
          <img className={Styles.commentBoxSendButtonIcon} src={SendIcon} alt="sendButton" />
        </div>
      </div>
      {isAddCommentLoading && <CommentSkeleton />}

      {comments.map((comment: CommentType) => (
        <div className={Styles.commentList} key={comment.id}>
          <p className={Styles.commentListText}>{comment.comment}</p>
          <div className={Styles.commentListFooter}>
            <div className={Styles.commentListFooterUser}>
              <Avatar src={comment.author.photo_url} name={comment.author.name} size="sm" />

              <span className={Styles.commentListFooterUserName}>{comment.author.name}</span>
            </div>

            <div className={Styles.commentListFooterActions}>
              {isEditMode?.id === comment.id && isEditMode.isEditMode ? (
                <>
                  <div className={Styles.commentListFooterActionsCancel} onClick={handleCancel}>
                    Cancel
                  </div>
                  <div className={Styles.commentListFooterActionsSave} onClick={() => handleSaveChanges()}>
                    Save Changes
                  </div>
                </>
              ) : (
                <>
                  <div className={Styles.commentListFooterActionsEdit} onClick={() => handleEditComment(comment)}>
                    Edit Comment
                  </div>
                  <span className={Styles.commentListFooterActionsTime}>
                    {formatRelativeDate(handleLeadTime(comment.updated_at))}
                    {isCommentEdited(comment) && <span>(Edited)</span>}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Comment;
