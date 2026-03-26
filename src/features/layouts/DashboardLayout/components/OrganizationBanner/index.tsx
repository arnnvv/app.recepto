import Avatar from "@components/Avatar";
import { useFetchCompaniesQuery, useFetchUserQuery } from "@services/api";
import { selectActiveCompany, setActiveCompany } from "@store/slices/superadmin";
import { selectOrganizationBreadcrumb } from "@store/slices/organization-breadcrumb";
import { useAppDispatch, useAppSelector } from "@store";
import { unsetOrganizationBreadcrumb } from "@app/store/slices/organization-breadcrumb";
import { useNavigate } from "react-router-dom";
import Styles from "./index.module.scss";
import Dropdown, { DropdownItem } from "../BasicDropdown";
import { useDeferredApi } from "@hooks/use-deferred-api";
import { useMemo, useEffect } from "react";
import { UserRole } from "@utils/constants/enums";
import { Building2, Handshake, TrendingUp, Zap } from "lucide-react";
import { Company } from "@app/types";

type SupportedPlan = NonNullable<Company["plan"]>;

const planPriority: Record<SupportedPlan, number> = {
  enterprise: 4,
  professional: 3,
  growth: 2,
  starter: 1,
};

const getPlanPriority = (plan?: Company["plan"]) => {
  if (!plan) {
    return 0;
  }

  return planPriority[plan];
};

const getPlanLabel = (plan?: Company["plan"]) => {
  if (!plan) {
    return "No plan";
  }

  return `${plan.charAt(0).toUpperCase()}${plan.slice(1)}`;
};

const formatCreditsLabel = (credits?: number) => {
  const safeCredits = typeof credits === "number" ? credits : 0;
  const formattedCredits = new Intl.NumberFormat("en-US").format(safeCredits);
  const creditSuffix = safeCredits === 1 ? "credit" : "credits";

  return `${formattedCredits} ${creditSuffix}`;
};

/** Same Lucide icons + sizing as `PricingDetails/components/PricingCard` (pricing page). */
const planIconProps = { size: 16, strokeWidth: 1.5 } as const;

const getPlanIcon = (plan?: Company["plan"]) => {
  const iconClassName = [
    Styles.organizationBannerPlanIcon,
    plan ? Styles[`organizationBannerPlanIcon${getPlanLabel(plan)}`] : Styles.organizationBannerPlanIconDefault,
  ]
    .filter(Boolean)
    .join(" ");

  const planIconMap: Record<SupportedPlan, JSX.Element> = {
    starter: <Zap {...planIconProps} />,
    growth: <TrendingUp {...planIconProps} />,
    professional: <Handshake {...planIconProps} />,
    enterprise: <Building2 {...planIconProps} />,
  };

  const icon = plan ? planIconMap[plan] : <Zap {...planIconProps} />;

  return <span className={iconClassName}>{icon}</span>;
};

const OraganizationBanner = () => {
  const organizationBreadcrumb = useAppSelector(selectOrganizationBreadcrumb);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const unsetTeammate = () => {
    if (!organizationBreadcrumb.name) return;
    try {
      dispatch(unsetOrganizationBreadcrumb());
      const path = "/dashboard/organization";
      navigate(path, { replace: true });
    } catch (error) {
      console.error("Failed to set organization breadcrumb:", JSON.stringify(error));
    }
  };

  const activeCompany = useAppSelector(selectActiveCompany);
  const user = useFetchUserQuery();
  const isSuperAdmin = useAppSelector((state) => state.superadmin.is_superadmin);

  const superAdmin = useMemo(() => {
    if (isSuperAdmin) {
      return true;
    }
    return user.data?.role === UserRole.SUPER_ADMIN;
  }, [isSuperAdmin, user.data?.role]);

  const canFetchSlowApis = useDeferredApi();

  const company = useMemo(() => {
    if (activeCompany) {
      return activeCompany;
    } else {
      if (user.data?.company) {
        return user.data.company;
      }
      return null;
    }
  }, [activeCompany, user.data?.company]);

  // Set active company in useEffect to avoid dispatching during render
  useEffect(() => {
    if (!activeCompany && user.data?.company) {
      dispatch(setActiveCompany({ companies: [user.data.company], index: 0 }));
    }
  }, [activeCompany, user.data?.company, dispatch]);

  const { data: companies } = useFetchCompaniesQuery(undefined, {
    skip: !canFetchSlowApis,
  });

  const handleActiveCompany = (item: DropdownItem) => {
    dispatch(
      setActiveCompany({
        companies: companies ?? [],
        index: item.index,
      })
    );
  };

  const organizationTriggerClassName = Styles.organizationBannerTrigger;
  const organizationTriggerLogoClassName = Styles.organizationBannerTriggerLogo;
  const organizationTriggerContentClassName = Styles.organizationBannerTriggerContent;
  const organizationTriggerNameClassName = Styles.organizationBannerTriggerName;
  const organizationTriggerMetaClassName = Styles.organizationBannerTriggerMeta;
  const organizationContainerClassName = Styles.organizationBannerContainer;

  const orgItems: DropdownItem[] = useMemo(() => {
    if (!companies?.length) {
      return [];
    }

    return companies
      .map((company, index) => ({
        company,
        index,
      }))
      .sort((left, right) => {
        const planDifference = getPlanPriority(right.company.plan) - getPlanPriority(left.company.plan);

        if (planDifference !== 0) {
          return planDifference;
        }

        const creditDifference = (right.company.credits ?? 0) - (left.company.credits ?? 0);

        if (creditDifference !== 0) {
          return creditDifference;
        }

        return left.company.name.localeCompare(right.company.name);
      })
      .map(({ company, index }) => ({
        label: (
          <span className={Styles.organizationBannerOption}>
            <span className={Styles.organizationBannerOptionName}>{company.name}</span>
            <span className={Styles.organizationBannerOptionMeta}>
              {`${getPlanLabel(company.plan)} Plan`}
              <span className={Styles.organizationBannerOptionMetaDivider}>•</span>
              {formatCreditsLabel(company.credits)}
            </span>
          </span>
        ),
        value: company.id,
        disabled: false,
        index,
        icon: getPlanIcon(company.plan),
        searchText: [
          company.name,
          company.domain,
          getPlanLabel(company.plan),
          formatCreditsLabel(company.credits),
        ].join(" "),
      }));
  }, [companies]);

  const companyPlanLabel = `${getPlanLabel(company?.plan)} Plan`;
  const companyCreditsLabel = formatCreditsLabel(company?.credits);

  return (
    <div>
      {superAdmin ? (
        <div className={organizationContainerClassName}>
          <Dropdown
            trigger={
              <div className={organizationTriggerClassName}>
                <Avatar
                  name={company?.name || "Organization"}
                  src={company?.photo_url}
                  size="md"
                  className={organizationTriggerLogoClassName}
                />
                <span className={organizationTriggerContentClassName}>
                  <span className={organizationTriggerNameClassName}>{company?.name}</span>
                  <span className={organizationTriggerMetaClassName}>
                    {companyPlanLabel}
                    <span className={Styles.organizationBannerTriggerMetaDivider}>•</span>
                    {companyCreditsLabel}
                  </span>
                </span>
              </div>
            }
            items={orgItems}
            onSelect={handleActiveCompany}
            scrollable
            searchable
            searchPlaceholder="Search organizations"
            menuMaxHeight="360px"
            width="320px"
          />
        </div>
      ) : (
        <div className={organizationTriggerClassName} onClick={unsetTeammate}>
          <Avatar
            name={company?.name || "Organization"}
            src={company?.photo_url}
            size="md"
            className={organizationTriggerLogoClassName}
          />
          <span className={organizationTriggerContentClassName}>
            <span className={organizationTriggerNameClassName}>{company?.name}</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default OraganizationBanner;
