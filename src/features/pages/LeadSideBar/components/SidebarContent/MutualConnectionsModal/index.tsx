/**
 * Mutual connections modal - ON-DEMAND entry point for get-mutual-connections-by-company API.
 * This modal is opened when user clicks "Find mutuals" / "View" in the sidebar.
 * The API is triggered here (not on lead open) to avoid unnecessary calls.
 *
 * Layout matches DraftMessage modal: two-pane (left flex:2, right flex:3), same wrapper size.
 */
import { useEffect, useRef, useState } from "react";
import { useStore } from "react-redux";
import Avatar from "@app/components/Avatar";
import { useAppDispatch } from "@store";
import { setMutualConnectionsForLead } from "@store/slices/mutual-connections";
import mutualConnectionsApi, {
  useLazyGetMutualConnectionsByCompanyQuery,
  type MutualConnection,
  type MutualConnectionsResult,
} from "@services/api/backend/mutual-connections";
import { ChevronDown, X } from "lucide-react";
import Styles from "./index.module.scss";

export type DecisionMakerContact = {
  username: string;
  name: string | null;
  image: string | null;
  designation?: string | null;
};

type MutualConnectionsModalProps = {
  leadId: string;
  linkedinUsernames: string[];
  onClose?: () => void;
  decisionMakerContacts?: DecisionMakerContact[];
  companyName?: string | null;
  companyLogo?: string | null;
  companyIndustry?: string | null;
};

export function mergeResultsByConfig(allResults: MutualConnectionsResult[][]): MutualConnectionsResult[] {
  const byConfigId = new Map<string, { name: string; mutuals: Map<string, MutualConnection>; error: string | null }>();

  for (const results of allResults) {
    for (const result of results) {
      const existing = byConfigId.get(result.outreach_config_id);
      if (!existing) {
        const mutuals = new Map<string, MutualConnection>();
        (result.mutual_connections ?? []).forEach((m) => mutuals.set(m.id, m));
        byConfigId.set(result.outreach_config_id, {
          name: result.outreach_config_name,
          mutuals,
          error: result.error ?? null,
        });
      } else {
        (result.mutual_connections ?? []).forEach((m) => existing.mutuals.set(m.id, m));
        if (result.error) existing.error = result.error;
      }
    }
  }

  return Array.from(byConfigId.entries()).map(([outreach_config_id, { name, mutuals, error }]) => ({
    outreach_config_id,
    outreach_config_name: name,
    mutual_connections: Array.from(mutuals.values()),
    error,
  }));
}

type DecisionMakerGroup = { username: string; index: number; results: MutualConnectionsResult[] };

function getMutualsCountForGroup(group: DecisionMakerGroup): number {
  return group.results.reduce((sum, r) => sum + (r.mutual_connections?.length ?? 0), 0);
}

const BLINK_DURATION_MS = 600;

const MutualConnectionsModal = ({
  leadId,
  linkedinUsernames,
  onClose,
  decisionMakerContacts = [],
  companyName = null,
  companyLogo = null,
  companyIndustry = null,
}: MutualConnectionsModalProps) => {
  const dispatch = useAppDispatch();
  const store = useStore();
  const [selectedDmIndex, setSelectedDmIndex] = useState(0);
  const [tabBlinkIndex, setTabBlinkIndex] = useState<number | null>(null);
  const [completedCount, setCompletedCount] = useState(0);
  const [trigger, { isFetching, isSuccess, isError }] = useLazyGetMutualConnectionsByCompanyQuery();
  const [responsesByUsername, setResponsesByUsername] = useState<DecisionMakerGroup[]>([]);
  const [companyLogoError, setCompanyLogoError] = useState(false);
  const [dmImageErrors, setDmImageErrors] = useState<Record<string, boolean>>({});
  const [mutualImageErrors, setMutualImageErrors] = useState<Record<string, boolean>>({});
  const [expandedOutreach, setExpandedOutreach] = useState<Record<string, boolean>>({});
  const hasNavigatedToFirstWithMutuals = useRef(false);
  const hasDispatchedMerge = useRef(false);

  const toggleOutreach = (id: string) => {
    setExpandedOutreach((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    setSelectedDmIndex(0);
    setCompletedCount(0);
    setCompanyLogoError(false);
    setDmImageErrors({});
    setMutualImageErrors({});
    setExpandedOutreach({});
    hasNavigatedToFirstWithMutuals.current = false;
    hasDispatchedMerge.current = false;
  }, [leadId, linkedinUsernames.join(",")]);

  useEffect(() => {
    if (linkedinUsernames.length === 0) return;
    hasNavigatedToFirstWithMutuals.current = false;
    hasDispatchedMerge.current = false;
    setCompletedCount(0);
    const initialGroups: DecisionMakerGroup[] = linkedinUsernames.map((username, index) => ({
      username,
      index: index + 1,
      results: [],
    }));
    setResponsesByUsername(initialGroups);

    let cancelled = false;
    const state = store.getState();

    const onResult = (index: number, result: MutualConnectionsResult[] | undefined) => {
      if (cancelled) return;
      const results = result ?? [];
      setResponsesByUsername((prev) => prev.map((g, j) => (j === index ? { ...g, results } : g)));
      setCompletedCount((c) => c + 1);

      const count = results.reduce((sum, r) => sum + (r.mutual_connections?.length ?? 0), 0);
      if (count > 0 && !hasNavigatedToFirstWithMutuals.current) {
        hasNavigatedToFirstWithMutuals.current = true;
        setSelectedDmIndex(index);
      }
      setTabBlinkIndex(index);
      setTimeout(() => {
        if (!cancelled) setTabBlinkIndex(null);
      }, BLINK_DURATION_MS);
    };

    linkedinUsernames.forEach((username, index) => {
      const selectCached = mutualConnectionsApi.endpoints.getMutualConnectionsByCompany.select({
        linkedin_username: username,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- RTK select expects full store shape
      const cached = selectCached(state as any);
      const cachedResults = cached?.data?.results;

      if (cached?.isSuccess && cachedResults != null) {
        onResult(index, cachedResults);
        return;
      }

      trigger({ linkedin_username: username })
        .unwrap()
        .then((data) => {
          onResult(index, data?.results ?? []);
        })
        .catch(() => {
          if (!cancelled) onResult(index, []);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [leadId, linkedinUsernames.join(","), dispatch, store]);

  useEffect(() => {
    if (
      completedCount > 0 &&
      completedCount === linkedinUsernames.length &&
      responsesByUsername.length === linkedinUsernames.length &&
      !hasDispatchedMerge.current
    ) {
      hasDispatchedMerge.current = true;
      const countByUsername: Record<string, number> = {};
      responsesByUsername.forEach((g) => {
        countByUsername[g.username] = getMutualsCountForGroup(g);
      });
      dispatch(
        setMutualConnectionsForLead({
          leadId,
          data: mergeResultsByConfig(responsesByUsername.map((g) => g.results)),
          countByUsername,
        })
      );
    }
  }, [completedCount, linkedinUsernames.length, responsesByUsername, leadId, dispatch]);

  const groupsByDecisionMaker = responsesByUsername;

  const hasAnyMutuals = groupsByDecisionMaker.some((g) =>
    g.results.some((r) => (r.mutual_connections?.length ?? 0) > 0)
  );

  const isEmpty = groupsByDecisionMaker.length === 0;

  const selectedGroup = groupsByDecisionMaker[selectedDmIndex];
  const configsWithMutuals = selectedGroup
    ? selectedGroup.results.filter((r) => (r.mutual_connections?.length ?? 0) > 0)
    : [];
  const hasAnyForSelected = configsWithMutuals.length > 0;

  return (
    <div className={Styles.mutualConnectionsModal}>
      {/* Left panel: Company + Decision makers */}
      <div className={Styles.mutualConnectionsModalLeftPanel}>
        <div className={Styles.mutualConnectionsModalPanelHeader}>
          <h2 className={Styles.mutualConnectionsModalPanelTitle}>Mutual connections</h2>
          <p className={Styles.mutualConnectionsModalPanelSubtitle}>Pick a contact to see who you both know</p>
        </div>

        <div className={Styles.mutualConnectionsModalPanelContent}>
          {(companyName ?? companyLogo) && (
            <div className={Styles.mutualConnectionsModalCompany}>
              <div className={Styles.mutualConnectionsModalCompanyAvatar}>
                {companyLogo && !companyLogoError ? (
                  <img
                    className={Styles.mutualConnectionsModalCompanyAvatarImage}
                    src={companyLogo}
                    alt=""
                    onError={() => setCompanyLogoError(true)}
                  />
                ) : (
                  <Avatar name={companyName ?? "Company"} size="lg" />
                )}
              </div>
              <div className={Styles.mutualConnectionsModalCompanyInfo}>
                {companyName && (
                  <span className={Styles.mutualConnectionsModalCompanyName} title={companyName}>
                    {companyName}
                  </span>
                )}
                {companyIndustry && (
                  <span className={Styles.mutualConnectionsModalCompanyIndustry} title={companyIndustry}>
                    {companyIndustry}
                  </span>
                )}
              </div>
            </div>
          )}

          {groupsByDecisionMaker.length > 0 ? (
            <>
              <div className={Styles.mutualConnectionsModalDmLabel}>Decision makers</div>
              <div className={Styles.mutualConnectionsModalDmList} role="tablist">
                {groupsByDecisionMaker.map((group, idx) => {
                  const count = getMutualsCountForGroup(group);
                  const isActive = selectedDmIndex === idx;
                  const contact = decisionMakerContacts[idx];
                  const displayName = contact?.name ?? group.username;
                  const displayImage = contact?.image ?? null;
                  const designation = contact?.designation ?? null;
                  const linkedinUrl = `https://www.linkedin.com/in/${group.username}`;

                  return (
                    <div
                      key={group.username}
                      className={[
                        Styles.mutualConnectionsModalDmTab,
                        isActive ? Styles.mutualConnectionsModalDmTabActive : "",
                        tabBlinkIndex === idx ? Styles.mutualConnectionsModalDmTabBlink : "",
                      ].join(" ")}
                      onClick={() => setSelectedDmIndex(idx)}
                      role="tab"
                      aria-selected={isActive}
                    >
                      <div className={Styles.mutualConnectionsModalDmTabAvatar}>
                        {displayImage && !dmImageErrors[group.username] ? (
                          <img
                            className={Styles.mutualConnectionsModalDmTabImage}
                            src={displayImage}
                            alt=""
                            onError={() => setDmImageErrors((prev) => ({ ...prev, [group.username]: true }))}
                          />
                        ) : (
                          <Avatar name={displayName} size="sm" />
                        )}
                      </div>
                      <div className={Styles.mutualConnectionsModalDmTabInfo}>
                        <div className={Styles.mutualConnectionsModalDmTabNameRow}>
                          <div className={Styles.mutualConnectionsModalDmTabName} title={displayName}>
                            {displayName}
                          </div>
                          {count > 0 && (
                            <span
                              className={Styles.mutualConnectionsModalDmTabTag}
                              title="Number of shared connections with this contact"
                            >
                              {count} mutual{count !== 1 ? "s" : ""}
                            </span>
                          )}
                        </div>
                        {designation && (
                          <div className={Styles.mutualConnectionsModalDmTabDesignation} title={designation}>
                            {designation}
                          </div>
                        )}
                      </div>
                      <a
                        href={linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={Styles.mutualConnectionsModalDmTabLinkedin}
                        onClick={(e) => e.stopPropagation()}
                        title="View on LinkedIn"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          width="16"
                          height="16"
                        >
                          <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.22-.44-2.12-1.61-2.12a1.77 1.77 0 00-1.63 1.15.86.86 0 00-.06.42V19h-3v-9h2.9v1.3a2.89 2.89 0 012.63-1.45c1.92 0 3.37 1.28 3.37 4.02z" />
                        </svg>
                      </a>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className={Styles.mutualConnectionsModalDmPlaceholder}>
              <div className={Styles.mutualConnectionsModalDmPlaceholderIcon}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  width="32"
                  height="32"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <p className={Styles.mutualConnectionsModalDmPlaceholderText}>No decision makers found</p>
              <p className={Styles.mutualConnectionsModalDmPlaceholderSubtext}>
                Add contacts to this lead to view mutual connections
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right panel: Content */}
      <div className={Styles.mutualConnectionsModalRightPanel}>
        <div className={Styles.mutualConnectionsModalRightHeader}>
          <h3 className={Styles.mutualConnectionsModalRightTitle}>Shared connections</h3>
          {onClose && (
            <button type="button" className={Styles.mutualConnectionsModalClose} onClick={onClose} aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>
          )}
        </div>
        <div className={Styles.mutualConnectionsModalContent}>
          {isFetching && (
            <div className={Styles.mutualConnectionsModalLoader}>
              <div className={Styles.mutualConnectionsModalLoaderVisual}>
                <div className={Styles.mutualConnectionsModalLoaderRing} />
                <div
                  className={[Styles.mutualConnectionsModalLoaderRing, Styles.mutualConnectionsModalLoaderRing2].join(
                    " "
                  )}
                />
                <div
                  className={[Styles.mutualConnectionsModalLoaderRing, Styles.mutualConnectionsModalLoaderRing3].join(
                    " "
                  )}
                />
              </div>
              <div className={Styles.mutualConnectionsModalLoaderText}>
                <h4 className={Styles.mutualConnectionsModalLoaderTitle}>Analysing network overlap</h4>
                <p className={Styles.mutualConnectionsModalLoaderSubtitle}>
                  Mapping connections between your team and this profile...
                </p>
              </div>
            </div>
          )}

          {!isFetching && isError && (
            <div className={Styles.mutualConnectionsModalEmpty}>Something went wrong. Please try again.</div>
          )}

          {!isFetching && (isSuccess || !isEmpty) && !hasAnyMutuals && (
            <div className={Styles.mutualConnectionsModalEmpty}>No mutual connections found.</div>
          )}

          {!isFetching && selectedGroup && (
            <>
              {!hasAnyForSelected && hasAnyMutuals && (
                <p className={Styles.mutualConnectionsModalNoMutuals}>No mutuals for this decision maker.</p>
              )}
              {hasAnyForSelected && (
                <div className={Styles.mutualConnectionsModalOutreachList}>
                  {configsWithMutuals.map((config, idx) => {
                    const isExpanded = expandedOutreach[config.outreach_config_id] !== false;
                    const gradientVariant = idx % 4;
                    return (
                      <div key={config.outreach_config_id} className={Styles.mutualConnectionsModalOutreach}>
                        <button
                          type="button"
                          className={[
                            Styles.mutualConnectionsModalOutreachHeader,
                            Styles[`mutualConnectionsModalOutreachHeaderGradient${gradientVariant}`],
                          ].join(" ")}
                          onClick={() => toggleOutreach(config.outreach_config_id)}
                          aria-expanded={isExpanded}
                          title="Your team's outreach profile. Mutuals are grouped by who connected through this profile."
                        >
                          <div className={Styles.mutualConnectionsModalOutreachHeaderContent}>
                            <span className={Styles.mutualConnectionsModalOutreachName}>
                              {config.outreach_config_name}
                            </span>
                            <span
                              className={Styles.mutualConnectionsModalOutreachCount}
                              title="Number of mutual connections found for this outreach profile"
                            >
                              {config.mutual_connections?.length ?? 0} mutual
                              {(config.mutual_connections?.length ?? 0) !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <ChevronDown
                            className={Styles.mutualConnectionsModalOutreachChevron}
                            size={18}
                            style={{ transform: isExpanded ? "rotate(180deg)" : undefined }}
                          />
                        </button>
                        {config.error && (
                          <div className={Styles.mutualConnectionsModalSectionError}>{config.error}</div>
                        )}
                        {isExpanded && (
                          <div className={Styles.mutualConnectionsModalMutualList}>
                            {config.mutual_connections?.map((m) => (
                              <a
                                key={m.id}
                                href={m.profile_url || m.public_profile_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={Styles.mutualConnectionsModalMutualCard}
                              >
                                <div className={Styles.mutualConnectionsModalMutualCardAvatar}>
                                  {(m.profile_picture_url || m.profile_picture_url_large) &&
                                  !mutualImageErrors[m.id] ? (
                                    <img
                                      className={Styles.mutualConnectionsModalMutualCardImage}
                                      src={m.profile_picture_url || m.profile_picture_url_large}
                                      alt=""
                                      onError={() => setMutualImageErrors((prev) => ({ ...prev, [m.id]: true }))}
                                    />
                                  ) : (
                                    <Avatar name={m.name} size="sm" />
                                  )}
                                </div>
                                <div className={Styles.mutualConnectionsModalMutualCardBody}>
                                  <div className={Styles.mutualConnectionsModalMutualCardNameRow}>
                                    <span className={Styles.mutualConnectionsModalMutualCardName}>{m.name}</span>
                                    {m.shared_connections_count != null && (
                                      <span
                                        className={Styles.mutualConnectionsModalMutualCardStrength}
                                        title={`Relationship strength: ${m.shared_connections_count} shared connections between ${config.outreach_config_name} and ${m.name}`}
                                      >
                                        {m.shared_connections_count} shared
                                      </span>
                                    )}
                                  </div>
                                  {m.headline && (
                                    <div className={Styles.mutualConnectionsModalMutualCardHeadline} title={m.headline}>
                                      {m.headline}
                                    </div>
                                  )}
                                </div>
                                <span className={Styles.mutualConnectionsModalMutualCardCta} title="View on LinkedIn">
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                    width="20"
                                    height="20"
                                  >
                                    <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.22-.44-2.12-1.61-2.12a1.77 1.77 0 00-1.63 1.15.86.86 0 00-.06.42V19h-3v-9h2.9v1.3a2.89 2.89 0 012.63-1.45c1.92 0 3.37 1.28 3.37 4.02z" />
                                  </svg>
                                </span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MutualConnectionsModal;
