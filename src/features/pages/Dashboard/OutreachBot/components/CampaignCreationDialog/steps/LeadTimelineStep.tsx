import React from "react";
import Tooltip from "@app/components/Tooltip";
import { LEAD_TABLE_PAGE_SIZE } from "../constants";
import Styles from "../index.module.scss";

interface LeadContact {
  id: string;
  prospect: { name?: string; company?: string };
  created_at: string;
}

interface LeadTimelineStepProps {
  leadTimelineMode: "last_14_days" | "no_leads";
  setLeadTimelineMode: (v: "last_14_days" | "no_leads") => void;
  includeLeadsAddedFromHereOn: boolean;
  playId: string | undefined;
  leadContacts: LeadContact[];
  totalLeadCount: number;
  totalLeadPages: number;
  leadTablePage: number;
  setLeadTablePage: (v: number | ((p: number) => number)) => void;
  selectedLeadIds: Set<string>;
  toggleLeadSelection: (id: string) => void;
  isAllOnPageSelected: boolean;
  toggleSelectAllOnPage: () => void;
  formatLeadAddedDate: (dateStr: string) => string;
}

const last14DaysOptionClassName = [Styles.leadTimelineOption, Styles.leadTimelineOptionComingSoon]
  .filter(Boolean)
  .join(" ");

export function LeadTimelineStep({
  leadTimelineMode,
  setLeadTimelineMode,
  includeLeadsAddedFromHereOn,
  playId,
  leadContacts,
  totalLeadCount,
  totalLeadPages,
  leadTablePage,
  setLeadTablePage,
  selectedLeadIds,
  toggleLeadSelection,
  isAllOnPageSelected,
  toggleSelectAllOnPage,
  formatLeadAddedDate,
}: LeadTimelineStepProps) {
  return (
    <div className={Styles.aiOnboardingPanel}>
      <div className={Styles.panelInnerCol}>
        <p className={Styles.stepDescription}>
          Choose which leads to include: last 14 days or no leads. You can also include new leads added to the play from
          here on.
        </p>
        <div className={Styles.panelForm}>
          <div className={Styles.panelFormField}>
            <fieldset className={`${Styles.leadTimelineFieldset} ${Styles.leadTimelineFieldsetRow}`}>
              <legend className={Styles.labelBoldTextLight}>Include leads</legend>
              <label className={last14DaysOptionClassName}>
                <span className={Styles.leadTimelineOptionRow}>
                  <input
                    type="radio"
                    name="lead-timeline"
                    checked={leadTimelineMode === "last_14_days"}
                    onChange={() => setLeadTimelineMode("last_14_days")}
                    className={Styles.radioInput}
                    disabled
                    aria-disabled="true"
                  />
                  <span className={Styles.leadTimelineOptionLabel}>Last 14 days + New</span>
                  <span className={Styles.leadTimelineComingSoonBadge}>Coming soon</span>
                </span>
              </label>
              <label className={Styles.leadTimelineOption}>
                <span className={Styles.leadTimelineOptionRow}>
                  <input
                    type="radio"
                    name="lead-timeline"
                    checked={leadTimelineMode === "no_leads"}
                    onChange={() => setLeadTimelineMode("no_leads")}
                    className={Styles.radioInput}
                  />
                  <span className={Styles.leadTimelineOptionLabel}>Only New leads</span>
                </span>
              </label>
            </fieldset>
          </div>
          <div className={Styles.panelFormField}>
            <div className={Styles.leadTimelineAdditionWrap}>
              <Tooltip content="New leads added to the play will be included by default. Customization will be available soon.">
                <label className={Styles.checkboxWrap}>
                  <input
                    type="checkbox"
                    checked={includeLeadsAddedFromHereOn}
                    disabled
                    className={Styles.leadTimelineAdditionCheckbox}
                    aria-label="Include new leads added to play"
                  />
                  <span className={Styles.leadTimelineAdditionLabel}>
                    Also include all leads that get added to this play from here on
                  </span>
                </label>
              </Tooltip>
              <span className={Styles.panelFormFieldHint}>
                When selected (default), any new leads added to the play after launch will also be part of this outreach
                sequence.
              </span>
            </div>
          </div>
          {playId ? (
            <div className={Styles.leadTimelineTableWrapOutreach}>
              <div className={Styles.leadTimelineTableHeader}>
                <h4 className={Styles.leadTimelineTableHeaderTitle}>List of key contacts</h4>
                <span className={Styles.leadTimelineTableHeaderTag}>
                  {totalLeadCount} lead{totalLeadCount !== 1 ? "s" : ""}
                </span>
              </div>
              <div className={Styles.leadTimelineTableBlurred}>
                <div className={Styles.leadTimelineTableScroll}>
                  <table className={Styles.leadTimelineTable} role="grid">
                    <thead>
                      <tr>
                        <th className={Styles.leadTimelineThCheck}>
                          <label className={Styles.leadTimelineCheckboxLabel}>
                            <input
                              type="checkbox"
                              checked={leadContacts.length > 0 && isAllOnPageSelected}
                              ref={(el) => {
                                if (el) {
                                  const someSelected = leadContacts.some((c) => selectedLeadIds.has(c.id));
                                  el.indeterminate = leadContacts.length > 0 && !isAllOnPageSelected && someSelected;
                                }
                              }}
                              onChange={toggleSelectAllOnPage}
                              className={Styles.leadTimelineCheckbox}
                              aria-label="Select all on page"
                            />
                          </label>
                        </th>
                        <th className={Styles.leadTimelineTh}>Key contact name</th>
                        <th className={Styles.leadTimelineTh}>Company</th>
                        <th className={Styles.leadTimelineTh}>Lead added</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leadContacts.length === 0 ? (
                        <tr>
                          <td colSpan={4} className={Styles.leadTimelineEmptyCell}>
                            No key contacts in this play yet.
                          </td>
                        </tr>
                      ) : (
                        leadContacts.map((contact) => (
                          <tr key={contact.id} className={Styles.leadTimelineTr}>
                            <td className={Styles.leadTimelineTdCheck}>
                              <label className={Styles.leadTimelineCheckboxLabel}>
                                <input
                                  type="checkbox"
                                  checked={selectedLeadIds.has(contact.id)}
                                  onChange={() => toggleLeadSelection(contact.id)}
                                  className={Styles.leadTimelineCheckbox}
                                  aria-label={`Select ${contact.prospect.name}`}
                                />
                              </label>
                            </td>
                            <td className={Styles.leadTimelineTd}>{contact.prospect.name || "—"}</td>
                            <td className={Styles.leadTimelineTd}>{contact.prospect.company || "—"}</td>
                            <td className={Styles.leadTimelineTd}>{formatLeadAddedDate(contact.created_at)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                {totalLeadCount > LEAD_TABLE_PAGE_SIZE && (
                  <div className={Styles.leadTimelinePagination}>
                    <button
                      type="button"
                      className={Styles.leadTimelinePageBtn}
                      disabled={leadTablePage <= 1}
                      onClick={() => setLeadTablePage((p) => Math.max(1, p - 1))}
                      aria-label="Previous page"
                    >
                      Previous
                    </button>
                    <span className={Styles.leadTimelinePageInfo}>
                      Page {leadTablePage} of {totalLeadPages}
                    </span>
                    <button
                      type="button"
                      className={Styles.leadTimelinePageBtn}
                      disabled={leadTablePage >= totalLeadPages}
                      onClick={() => setLeadTablePage((p) => Math.min(totalLeadPages, p + 1))}
                      aria-label="Next page"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
