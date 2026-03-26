import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import { IsEmailValid } from "@utils/validators/email";
import { useFetchUserQuery, useInviteUserMutation } from "@services/api";
import { useFetchTeamQuery } from "@services/api/backend/company";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { UserRole } from "@utils/constants/enums";
import LoadingIcons from "react-loading-icons";
import { showToast } from "@components/CustomToast";
import Avatar from "@app/components/Avatar";
import { UserPlus, Users } from "lucide-react";
import Styles from "./index.module.scss";

const InviteUser = () => {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState("member");
  const [isEmailValid, setIsEmailValid] = useState(false);
  const { data: user } = useFetchUserQuery();
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: teamMembers = [] } = useFetchTeamQuery(activeCompany);
  const emailRef = useRef<HTMLInputElement>(null);

  const [inviteUser, { isSuccess: isInviteSuccess, isLoading: isInvitingUser }] = useInviteUserMutation();

  // Show max 4 avatars, then show count for remaining
  const displayMembers = teamMembers.slice(0, 4);
  const remainingCount = Math.max(0, teamMembers.length - 4);

  const handleRoleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setSelectedRole(event.target.value);
  };
  const handleInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = (e.target as HTMLFormElement).email.value;
    const role = selectedRole === "admin" ? "admin" : "user";
    if (!isEmailValid) {
      emailRef.current?.reportValidity();
      return;
    }
    await inviteUser({ email, role });
  };
  useEffect(() => {
    if (isInviteSuccess) {
      const email = emailRef.current?.value;
      const role = selectedRole === "admin" ? "admin" : "user";
      showToast.success(`Invitation sent to ${email} with role ${role}`, "Invitation Sent");
      setShowInviteModal(false);
      setIsEmailValid(false);
      if (emailRef.current) {
        emailRef.current.value = "";
      }
    }
  }, [isInviteSuccess, selectedRole]);

  const handleEmailValidation = (e: React.ChangeEvent<HTMLInputElement>) => {
    const email = (e.target as HTMLInputElement).value;
    const isValid = IsEmailValid(email);
    setIsEmailValid(isValid);
  };

  const handleModalClose = () => {
    setShowInviteModal(false);
    setIsEmailValid(false);
    if (emailRef.current) {
      emailRef.current.value = "";
    }
  };

  return (
    <div className={Styles.inviteContainer}>
      {/* Team Avatars Section */}
      <div className={Styles.teamAvatars}>
        {displayMembers.map((member, index) => (
          <div key={member.id} className={Styles.avatarWrapper}>
            <Avatar src={member.photo_url} name={member.name} size="sm" />
          </div>
        ))}
        {remainingCount > 0 && (
          <div className={Styles.avatarCount}>
            <span>+{remainingCount}</span>
          </div>
        )}
      </div>

      {/* Invite Button */}
      <button className={Styles.inviteButton} onClick={() => setShowInviteModal(true)}>
        <UserPlus size={14} />
        <span>Invite</span>
      </button>

      <Dialog open={showInviteModal} onOpenChange={(open) => !open && handleModalClose()}>
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle icon={<Users size={24} />}>Invite Team Member</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <form className={Styles.inviteForm} onSubmit={handleInvite} autoComplete="off" id="invite-form">
              <div className={Styles.inviteFormField}>
                <label htmlFor="invite-email" className={Styles.inviteFormLabel}>
                  Email Address
                </label>
                <input
                  ref={emailRef}
                  type="email"
                  name="email"
                  id="invite-email"
                  placeholder="colleague@company.com"
                  onChange={handleEmailValidation}
                  className={Styles.inviteFormInput}
                  required
                />
              </div>
              <div className={Styles.inviteFormField}>
                <label htmlFor="invite-role" className={Styles.inviteFormLabel}>
                  Role
                </label>
                <select
                  name="role"
                  id="invite-role"
                  value={selectedRole}
                  onChange={handleRoleChange}
                  className={Styles.inviteFormInput}
                >
                  <option value="member">Member</option>
                  {user && user.role != UserRole.USER && <option value="admin">Admin</option>}
                </select>
              </div>
            </form>
          </DialogBody>
          <DialogFooter>
            <button type="button" onClick={handleModalClose} className={Styles.inviteFormCancelButton}>
              Cancel
            </button>
            <button type="submit" form="invite-form" disabled={isInvitingUser} className={Styles.inviteFormButton}>
              {isInvitingUser && (
                <LoadingIcons.TailSpin
                  className={Styles.inviteFormButtonLoader}
                  stroke="#fff"
                  strokeWidth={3}
                  width={16}
                  height={16}
                />
              )}
              {isInvitingUser ? "Inviting..." : "Send Invitation"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InviteUser;
