import { PropsWithChildren } from "react";
import SSEWhatsappListener from "./listeners/whatsapp";
import SSEHelpdeskListener from "./listeners/helpdesk";
import SSESlackListener from "./listeners/slack";
import SSECreditsListener from "./listeners/credits";
import SSELeadEnrichmentListener from "./listeners/enrichment";
import SSEUnlockedLeadsListener from "./listeners/unlocked_lead";
import SSECampaignListListener from "./listeners/campaign_list";
import SSECampaignListener from "./listeners/campaign";
import SSEPlanDataListener from "./listeners/plan_data";
import SSEPaymentMethodsListener from "./listeners/payment_methods";
import SSELeadsListener from "./listeners/leads";
import SSEScoutUnlockedListener from "./listeners/scout_unlocked";

const SSEChannelsListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  return (
    <SSEWhatsappListener>
      <SSESlackListener>
        <SSELeadsListener>
          <SSEScoutUnlockedListener>
            <SSEHelpdeskListener>
              <SSELeadEnrichmentListener>
                <SSEUnlockedLeadsListener>
                  <SSECampaignListListener>
                    <SSECampaignListener>
                      <SSECreditsListener>
                        <SSEPlanDataListener>
                          <SSEPaymentMethodsListener>{children}</SSEPaymentMethodsListener>
                        </SSEPlanDataListener>
                      </SSECreditsListener>
                    </SSECampaignListener>
                  </SSECampaignListListener>
                </SSEUnlockedLeadsListener>
              </SSELeadEnrichmentListener>
            </SSEHelpdeskListener>
          </SSEScoutUnlockedListener>
        </SSELeadsListener>
      </SSESlackListener>
    </SSEWhatsappListener>
  );
};

export default SSEChannelsListener;
