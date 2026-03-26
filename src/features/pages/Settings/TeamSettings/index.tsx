import React, { useRef, useState, ChangeEvent, useEffect } from "react";
import { useAppSelector } from "@app/store";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { MoreVertical, UserPlus, Plus, X, Users, UserX } from "lucide-react";
import { TeamMember, useFetchTeamQuery } from "@app/services/api/backend/company";
import Avatar from "@app/components/Avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import { IsEmailValid } from "@utils/validators/email";
import {
  useFetchUserQuery,
  useInviteUserMutation,
  useDisableUserMutation,
  useRemoveInactiveUserMutation,
} from "@app/services/api/backend/auth";
import { UserRole } from "@utils/constants/enums";
import Styles from "./index.module.scss";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage } from "@utils/error";

type TabKey = "all" | "admins";

const getSeatLimit = (plan?: string) => {
  switch (plan) {
    case "starter":
      return 1;
    case "growth":
      return 5;
    case "professional":
      return 25;
    case "enterprise":
      return 99; // effectively unlimited for display purposes
    default:
      return 3;
  }
};

const getPlanPrice = (plan?: string) => {
  switch (plan) {
    case "starter":
      return "$297/quarter";
    case "growth":
      return "$999/quarter";
    case "professional":
      return "$2,999/quarter";
    case "enterprise":
      return "Custom";
    default:
      return "—";
  }
};

const roleLabel = (role: string) => {
  switch (role) {
    case "super_admin":
      return "SUPER ADMIN";
    case "admin":
      return "ADMIN";
    default:
      return "MEMBER";
  }
};

const StatusBadge: React.FC<{ status: "active" | "pending" | "disabled" } & React.HTMLAttributes<HTMLSpanElement>> = ({
  status,
  className = "",
  ...rest
}) => (
  <span
    className={`${Styles.statusBadge} ${status === "active" ? Styles.statusActive : status === "pending" ? Styles.statusPending : Styles.statusDisabled} ${className}`}
    {...rest}
  >
    {status === "active" ? "Active" : status === "pending" ? "Invite Pending" : "Disabled"}
  </span>
);

const RolePill: React.FC<{ role: string }> = ({ role }) => {
  const label = roleLabel(role);
  return (
    <span
      className={`${Styles.rolePill} ${
        label === "SUPER ADMIN" ? Styles.roleAdmin : label === "ADMIN" ? Styles.roleAdmin : Styles.roleMember
      }`}
    >
      {label}
    </span>
  );
};

type TeamRowProps = {
  user: TeamMember;
  onDisable: (member: TeamMember) => void;
  onRequestCancelInvite: (member: TeamMember) => void;
  disableState: {
    isProcessing: boolean;
    targetUserId: string | null;
  };
  cancelInviteState: {
    isProcessing: boolean;
    targetUserId: string | null;
  };
};

const TeamRow: React.FC<TeamRowProps> = ({
  user,
  onDisable,
  onRequestCancelInvite,
  disableState,
  cancelInviteState,
}) => {
  const isActive = user.is_active ?? false;
  const status: "active" | "pending" | "disabled" =
    isActive && !user.disabled ? "active" : user.disabled ? "disabled" : "pending";
  const isDisableBusy = disableState.isProcessing && disableState.targetUserId === user.id;
  const isCancelInviteBusy = cancelInviteState.isProcessing && cancelInviteState.targetUserId === user.id;
  const teamActionInFlight = disableState.isProcessing || cancelInviteState.isProcessing;
  const cancelInviteButtonTitle = isCancelInviteBusy ? "Removing invitation…" : "Cancel invitation";
  const cancelInviteAriaLabel = isCancelInviteBusy ? "Removing invitation" : "Cancel invitation";
  const userName = user.name?.trim() || user.email?.trim() || "Unknown user";
  const userEmail = user.email?.trim();

  return (
    <div className={Styles.tableRow}>
      <div className={Styles.colUser}>
        <Avatar src={user.photo_url} name={userName} size="sm" />
        <div className={Styles.userMeta}>
          <div className={Styles.userName}>{userName}</div>
          {userEmail ? <div className={Styles.userEmail}>{userEmail}</div> : null}
        </div>
      </div>
      <div className={Styles.colRole}>
        <RolePill role={user.role} />
      </div>
      <div className={Styles.colStatus}>
        <StatusBadge status={status} />
      </div>
      <div className={Styles.colActions}>
        {status === "pending" ? (
          <button
            type="button"
            className={Styles.iconBtn}
            title={cancelInviteButtonTitle}
            aria-label={cancelInviteAriaLabel}
            onClick={() => onRequestCancelInvite(user)}
            disabled={teamActionInFlight}
            aria-busy={isCancelInviteBusy}
          >
            <X size={16} />
          </button>
        ) : (
          <button
            className={Styles.iconBtn}
            title={disableState.isProcessing ? "Disabling user..." : "Disable user"}
            aria-label="Disable user"
            onClick={() => onDisable(user)}
            disabled={disableState.isProcessing}
            aria-busy={isDisableBusy}
          >
            <MoreVertical size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

const TeamSettings: React.FC = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: teamMembers = [], refetch: refetchTeam } = useFetchTeamQuery(activeCompany);
  const { data: user } = useFetchUserQuery();
  const [inviteUser, { isSuccess: isInviteSuccess, isLoading: isInvitingUser }] = useInviteUserMutation();
  const [disableUser, { isLoading: isDisablingUser }] = useDisableUserMutation();
  const [removeInactiveUser, { isLoading: isRemovingInactiveUser }] = useRemoveInactiveUserMutation();

  const [tab, setTab] = useState<TabKey>("all");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState("member");
  const [isEmailValid, setIsEmailValid] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const [pendingDisableUserId, setPendingDisableUserId] = useState<string | null>(null);
  const [memberPendingCancelInvite, setMemberPendingCancelInvite] = useState<TeamMember | null>(null);
  const [pendingRemoveInactiveUserId, setPendingRemoveInactiveUserId] = useState<string | null>(null);

  const seats = teamMembers.length;
  const maxSeats = getSeatLimit(activeCompany?.plan);

  const members = teamMembers;
  const visibleMembers =
    tab === "admins" ? members.filter((m) => m.role === "admin" || m.role === "super_admin") : members;

  const handleRoleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setSelectedRole(event.target.value);
  };

  const handleInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement & { email: HTMLInputElement };
    const email = form.email.value;
    const role = selectedRole === "admin" ? "admin" : "user";
    if (!isEmailValid) {
      emailRef.current?.reportValidity();
      return;
    }
    await inviteUser({ email, role });
  };

  const handleDisableUser = async (member: TeamMember) => {
    const confirmed = window.confirm(`Disable access for ${member.name}? They will no longer be able to sign in.`);
    if (!confirmed) return;

    try {
      setPendingDisableUserId(member.id);
      await disableUser({ user_id: member.id }).unwrap();
      showToast.success(`${member.name} has been disabled.`, "User Disabled", {
        duration: 4000,
      });
      await refetchTeam();
    } catch (error: unknown) {
      console.error("Error disabling user:", error);
      const errorMessage = getErrorMessage(error) ?? "Please try again.";
      showToast.error(`Failed to disable user. ${errorMessage}`, "Disable Failed", {
        duration: 5000,
      });
    } finally {
      setPendingDisableUserId(null);
    }
  };

  const closeCancelInviteModal = () => {
    if (isRemovingInactiveUser) return;
    setMemberPendingCancelInvite(null);
  };

  const handleCancelInviteDialogOpenChange = (open: boolean) => {
    if (!open) {
      closeCancelInviteModal();
    }
  };

  const handleConfirmCancelInvite = async () => {
    const member = memberPendingCancelInvite;
    if (!member) return;

    try {
      setPendingRemoveInactiveUserId(member.id);
      await removeInactiveUser({ user_id: member.id }).unwrap();
      setMemberPendingCancelInvite(null);
      showToast.success(`Invitation for ${member.name} was removed.`, "Invitation removed", {
        duration: 4000,
      });
      await refetchTeam();
    } catch (error: unknown) {
      console.error("Error removing pending invitation:", error);
      const errorMessage = getErrorMessage(error) ?? "Please try again.";
      showToast.error(`Could not remove invitation. ${errorMessage}`, "Remove failed", {
        duration: 5000,
      });
    } finally {
      setPendingRemoveInactiveUserId(null);
    }
  };

  useEffect(() => {
    if (isInviteSuccess) {
      // optional: toast could be added later
      setShowInviteModal(false);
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

  const showCancelInviteModal = memberPendingCancelInvite !== null;
  const cancelInviteMemberName = memberPendingCancelInvite?.name ?? "";
  const cancelInviteConfirmDisabled = isRemovingInactiveUser;

  return (
    <div className={Styles.teamSettings}>
      <div className={Styles.pageHeader}>
        <h1>My Team</h1>
        <p>Manage your team members here.</p>
      </div>

      {/* Seats header card */}
      <div className={Styles.seatsSection}>
        <div className={Styles.seatsCard}>
          <div className={Styles.planInfoBox}>
            <div className={Styles.planTitle}>
              {activeCompany?.plan
                ? `${activeCompany.plan.charAt(0).toUpperCase() + activeCompany.plan.slice(1)} Plan`
                : "Pilot Plan"}
            </div>
            <div className={Styles.planDescription}>Organization plan — collaborate on projects with your team.</div>
          </div>
          <div className={Styles.planPriceBox}>
            <div className={Styles.price}>{getPlanPrice(activeCompany?.plan)}</div>
            <div className={Styles.perUser}>+ $90/quarter per user</div>
          </div>
          <div className={Styles.seatsActions}>
            <button className={Styles.inviteBtn} onClick={() => setShowInviteModal(true)}>
              <UserPlus size={16} />
              <span>Invite User(s)</span>
            </button>
            <button className={Styles.addSeatsBtn} onClick={() => console.log("Add seats clicked")} title="Coming Soon">
              <Plus size={16} />
              <span>Add Seats</span>
            </button>
          </div>
          <div className={Styles.seatCount} aria-label="Seats used">
            {seats}/{maxSeats} Seats
          </div>
        </div>
      </div>

      {/* Team list */}
      <div className={Styles.teamSection}>
        <div className={Styles.sectionHeaderRow}>
          <h3>Your Team</h3>
          <span className={Styles.sectionHint}>Invite other users to collaborate on your project.</span>
        </div>

        <div className={Styles.tabs} role="tablist">
          <button
            role="tab"
            aria-selected={tab === "all"}
            className={`${Styles.tab} ${tab === "all" ? Styles.activeTab : ""}`}
            onClick={() => setTab("all")}
          >
            All
          </button>
          <button
            role="tab"
            aria-selected={tab === "admins"}
            className={`${Styles.tab} ${tab === "admins" ? Styles.activeTab : ""}`}
            onClick={() => setTab("admins")}
          >
            Admins
          </button>
        </div>

        <div className={Styles.table} role="table">
          <div className={`${Styles.tableRow} ${Styles.tableHead}`} role="row">
            <div className={Styles.colUser}>Member Name</div>
            <div className={Styles.colRole}>User Role</div>
            <div className={Styles.colLastActive}>Last Active</div>
            <div className={Styles.colStatus}>Status</div>
            <div className={Styles.colActions} />
          </div>
          {visibleMembers.length > 0 ? (
            visibleMembers.map((m) => (
              <TeamRow
                key={m.id}
                user={m}
                onDisable={handleDisableUser}
                onRequestCancelInvite={setMemberPendingCancelInvite}
                disableState={{ isProcessing: isDisablingUser, targetUserId: pendingDisableUserId }}
                cancelInviteState={{
                  isProcessing: isRemovingInactiveUser,
                  targetUserId: pendingRemoveInactiveUserId,
                }}
              />
            ))
          ) : (
            <div className={Styles.emptyState}>
              <p>{tab === "admins" ? "No admins yet." : "No members found."}</p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showCancelInviteModal} onOpenChange={handleCancelInviteDialogOpenChange}>
        <DialogContent showCloseButton={!isRemovingInactiveUser}>
          <DialogHeader>
            <DialogTitle icon={<UserX size={24} />}>Cancel invitation?</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p className={Styles.cancelInviteModalBody}>
              This removes <strong>{cancelInviteMemberName}</strong> from your team. Their invite link will stop
              working. You can send a new invitation to the same email later.
            </p>
          </DialogBody>
          <DialogFooter>
            <button
              type="button"
              onClick={closeCancelInviteModal}
              className={Styles.inviteFormCancelButton}
              disabled={isRemovingInactiveUser}
            >
              Keep invitation
            </button>
            <button
              type="button"
              onClick={handleConfirmCancelInvite}
              disabled={cancelInviteConfirmDisabled}
              className={Styles.cancelInviteConfirmButton}
            >
              {isRemovingInactiveUser ? "Removing…" : "Yes, cancel invitation"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showInviteModal} onOpenChange={(open) => !open && handleModalClose()}>
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle icon={<Users size={24} />}>Invite Team Member</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <form className={Styles.inviteForm} onSubmit={handleInvite} autoComplete="off" id="team-invite-form">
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
            <button type="submit" form="team-invite-form" disabled={isInvitingUser} className={Styles.inviteFormButton}>
              {isInvitingUser ? "Inviting..." : "Send Invitation"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamSettings;
