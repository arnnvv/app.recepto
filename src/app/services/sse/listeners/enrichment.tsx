import { useSSE } from "../tools";
import { PropsWithChildren, useEffect } from "react";
import { EnrichedOrganization, EnrichedPersona } from "@app/types";
import infuseApi from "@services/api/backend/infuse";
import store, { useAppDispatch } from "@store";
import { popluateInfusePersona } from "@services/api/utils/lead-cta-utils";

type LeadEnrichedEvent = {
  lead_id: string;
  entity_type: "persona" | "organization";
  entity: EnrichedOrganization | EnrichedPersona;
};

const SSELeadEnrichmentListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();

  const leadEnrichedEvent = useSSE<LeadEnrichedEvent | null>("lead_enriched", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  useEffect(() => {
    if (leadEnrichedEvent != null) {
      // showToast.success(`Lead has been enriched!`, "", {
      //   duration: 5000,
      //   position: "top-right",
      // });

      const { lead_id, entity_type, entity: profile } = leadEnrichedEvent;

      const state = store.getState();
      const allQueries = state[infuseApi.reducerPath]?.queries || {};

      const cacheKey = Object.keys(allQueries).find(
        (key) => key.includes("fetchInfusedContacts") && key.includes(`"leadId":"${lead_id}"`)
      );

      if (cacheKey && profile && Object.keys(profile).length > 0) {
        const queryArg = { leadId: lead_id };

        dispatch(
          infuseApi.util.updateQueryData("fetchInfusedContacts", queryArg, (draft) => {
            if (entity_type === "persona") {
              const personaIndex = draft.data.persona.findIndex((persona) => persona.id === profile.id);

              if (personaIndex !== -1) {
                // If updated profile has deleted = true, remove it
                if ((profile as EnrichedPersona).deleted) {
                  draft.data.persona.splice(personaIndex, 1);
                  return;
                }
                // Otherwise, update the existing persona

                draft.data.persona[personaIndex] = popluateInfusePersona(profile as EnrichedPersona);
              } else if (!(profile as EnrichedPersona).deleted) {
                draft.data.persona.push(popluateInfusePersona(profile as EnrichedPersona));
              }
            } else if (entity_type === "organization") {
              const orgIndex = draft.data.organization.findIndex((org) => org.id === profile.id);

              if (orgIndex !== -1) {
                // If updated profile has deleted = true, remove it
                if ((profile as EnrichedOrganization).deleted) {
                  draft.data.organization.splice(orgIndex, 1);
                  return;
                }
                draft.data.organization[orgIndex] = profile as EnrichedOrganization;
              } else if (!(profile as EnrichedOrganization).deleted) {
                draft.data.organization.push(profile as EnrichedOrganization);
              }
            }
          })
        );
      }
    }
  }, [leadEnrichedEvent, dispatch]);

  return <>{children}</>;
};

export default SSELeadEnrichmentListener;
