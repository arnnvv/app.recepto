import React, { useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useGetCompanyPlaysQuery } from "@services/api";
import { useGetOutreachTemplatesQuery, useGetPlayTemplateMappingsQuery } from "@services/api/backend/outreach";
import { getPlayColorScheme } from "@utils/color-scheme";
import InstanceOutboxView from "../index";
import UniboxTableShimmer from "@features/pages/Dashboard/Unibox/UniboxTableShimmer";
import Styles from "./index.module.scss";

const InstanceOutboxViewRoute: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { decisionMakersCount } = (location.state as { decisionMakersCount?: number }) || {};
  const navigate = useNavigate();
  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: plays, isLoading: isPlaysLoading } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id },
    { skip: !activeCompany?.id }
  );

  const { data: playTemplateMappings } = useGetPlayTemplateMappingsQuery(
    {
      companyId: activeCompany?.id || "",
    },
    { skip: !activeCompany?.id }
  );

  const { data: templates } = useGetOutreachTemplatesQuery(
    { companyId: activeCompany?.id ?? "" },
    { skip: !activeCompany?.id }
  );

  // Create instance template map
  const instanceTemplateMap = useMemo(() => {
    if (!playTemplateMappings) return {};
    const map: Record<string, string> = {};
    playTemplateMappings.forEach((mapping) => {
      if (mapping.play?.play_id && mapping.template?.template_id) {
        map[mapping.play.play_id] = mapping.template.template_id;
      }
    });
    return map;
  }, [playTemplateMappings]);

  // Create template type map
  const templateTypeMap = useMemo(() => {
    if (!templates || !playTemplateMappings) return {};
    const typeMap: Record<string, "auto" | "manual" | "semi" | "notSet"> = {};

    playTemplateMappings.forEach((mapping) => {
      if (mapping.play?.play_id && mapping.template?.template_id) {
        const templateId = mapping.template.template_id;
        const template = templates.find((t) => t.template_id === templateId);

        if (template && template.steps && template.steps.length > 0) {
          const allAutomated = template.steps.every((step) => step.is_automated);
          const allManual = template.steps.every((step) => !step.is_automated);

          if (allAutomated) {
            typeMap[mapping.play.play_id] = "auto";
          } else if (allManual) {
            typeMap[mapping.play.play_id] = "manual";
          } else {
            typeMap[mapping.play.play_id] = "semi";
          }
        } else {
          typeMap[mapping.play.play_id] = "notSet";
        }
      }
    });

    return typeMap;
  }, [templates, playTemplateMappings]);

  // Find the instance from plays data
  const instanceData = useMemo(() => {
    if (!plays || !id || isPlaysLoading) return null;

    // Find the instance across all plays
    for (const play of plays) {
      const instance = play.instances.find((inst) => inst.id === id);
      if (instance) {
        const playColor = getPlayColorScheme(instance.id);
        const templateId = instanceTemplateMap[instance.id];
        const templateType = templateId ? templateTypeMap[instance.id] || "notSet" : "notSet";

        return {
          instanceId: instance.id,
          instanceName: instance.title || `Instance ${instance.id.slice(0, 8)}`,
          instanceDescription: instance.description || "",
          templateType,
          selectedTemplateId: templateId || null,
          playColor,
          playTitle: play.title || "",
        };
      }
    }
    return null;
  }, [plays, id, isPlaysLoading, instanceTemplateMap, templateTypeMap]);

  if (isPlaysLoading) {
    return (
      <div className={Styles.pageWrapper}>
        <div className={Styles.pageContainer}>
          <div className={Styles.pageBody}>
            <div className={Styles.mainColumn}>
              <UniboxTableShimmer rows={8} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!id || !instanceData) {
    return <div>Instance not found</div>;
  }

  return (
    <div className={Styles.pageWrapper}>
      <div className={Styles.pageContainer}>
        <div className={Styles.pageBody}>
          <div className={Styles.mainColumn}>
            <InstanceOutboxView
              instanceId={instanceData.instanceId}
              instanceName={instanceData.instanceName}
              instanceDescription={instanceData.instanceDescription}
              playColor={instanceData.playColor}
              playTitle={instanceData.playTitle}
              decisionMakersCount={decisionMakersCount}
              onBack={() => navigate("/dashboard/outreach-bot")}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstanceOutboxViewRoute;
