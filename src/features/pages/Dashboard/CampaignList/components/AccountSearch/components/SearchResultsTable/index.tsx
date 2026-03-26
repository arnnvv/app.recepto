import React, { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import CampaignTable from "../../../CampaignTable";
import { CampaignAccountSearchResult } from "@services/api/backend/campaign";
import { highlightText } from "@utils/text-utils/highlight-text";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import Tooltip from "@components/Tooltip";
import Avatar from "@components/Avatar";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";
import { User } from "lucide-react";

// Get consistent color for company icon based on company name
const getCompanyIconColor = (companyName: string): string => {
  const colors = ["#2859df", "#5490ff", "#1e47c7"]; // Brand-500, Brand-400, Brand-600

  if (!companyName) {
    return colors[0]; // Default to first color
  }

  let hash = 0;
  for (let i = 0; i < companyName.length; i++) {
    hash = companyName.charCodeAt(i) + ((hash << 5) - hash);
  }

  const selectedColor = colors[Math.abs(hash) % colors.length];

  return selectedColor;
};

const CompanyImage: React.FC<{ src: string | null; alt: string; companyName: string }> = ({
  src,
  alt,
  companyName,
}) => {
  const [imageError, setImageError] = useState(false);
  const iconColor = useMemo(() => getCompanyIconColor(companyName || ""), [companyName]);

  if (!src || imageError) {
    return (
      <div className={Styles.searchResultsTableCompanyIcon} style={{ backgroundColor: iconColor }}>
        <Icon
          icon="lsicon:building-filled"
          width="20"
          height="20"
          className={Styles.searchResultsTableCompanyIconSvg}
        />
      </div>
    );
  }

  return (
    <img src={src} alt={alt} className={Styles.searchResultsTableCompanyImage} onError={() => setImageError(true)} />
  );
};

interface SearchResultsTableProps {
  results: CampaignAccountSearchResult[];
  query: string;
  onRowClick: (shortCode: string) => void;
}

type SearchResultRow = {
  id: string;
  short_code: string;
  company_name: string;
  company_description: string;
  company_image: string | null;
  campaign_name: string | null;
  campaign_id: string | null;
  contact1: { name: string; image: string | null } | null;
  contact2: { name: string; image: string | null } | null;
  contact3: { name: string; image: string | null } | null;
};

const SearchResultsTable: React.FC<SearchResultsTableProps> = ({ results, query, onRowClick }) => {
  // Transform search results into table rows
  const tableData = useMemo<SearchResultRow[]>(() => {
    return results.map((result, index) => {
      const personas = result.personas.slice(0, 3).map((persona) => ({
        name: persona.name,
        image: persona.images && persona.images.length > 0 ? persona.images[0] : null,
      }));

      return {
        id: result.short_code || `result-${index}`,
        short_code: result.short_code,
        company_name: result.company_details?.name || "",
        company_description: result.company_details?.description || "",
        company_image:
          result.company_details?.images && result.company_details.images.length > 0
            ? result.company_details.images[0]
            : null,
        campaign_name: result.campaign_name || null,
        campaign_id: result.campaign_id || null,
        contact1: personas[0] || null,
        contact2: personas[1] || null,
        contact3: personas[2] || null,
      };
    });
  }, [results]);

  const renderContactCell = (contact: { name: string; image: string | null } | null) => {
    if (!contact) {
      return (
        <div className={Styles.searchResultsTableContactCell}>
          <span className={Styles.searchResultsTableNoContact}>—</span>
        </div>
      );
    }

    return (
      <div className={Styles.searchResultsTableContactCell}>
        {contact.image ? (
          <img
            src={contact.image}
            alt={contact.name}
            className={Styles.searchResultsTableContactImage}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = "none";
              const avatarContainer = target.nextElementSibling as HTMLElement;
              if (avatarContainer) avatarContainer.style.display = "flex";
            }}
          />
        ) : null}
        <div
          className={Styles.searchResultsTableContactPlaceholder}
          style={{ display: contact.image ? "none" : "flex" }}
        >
          <Avatar name={contact.name || "Unknown Person"} size="sm" />
        </div>
        <div className={Styles.searchResultsTableContactInfo}>
          <div className={Styles.searchResultsTableContactName}>{highlightText(contact.name, query)}</div>
        </div>
      </div>
    );
  };

  const columns = useMemo<ColumnDef<SearchResultRow>[]>(() => {
    return [
      {
        accessorKey: "company",
        header: () => (
          <div className={Styles.searchResultsTableHeader}>
            <Icon
              icon="lsicon:building-filled"
              width="16"
              height="16"
              className={Styles.searchResultsTableHeaderIcon}
            />
            <span>Company</span>
          </div>
        ),
        cell: ({ row }) => {
          const campaignName = row.original.campaign_name;
          const campaignId = row.original.campaign_id;
          const colorScheme = campaignName || campaignId ? getPlayColorScheme(campaignId ?? campaignName ?? "") : null;
          const PlayIcon = campaignName ? getIconForPlay(campaignName) : null;

          return (
            <div className={Styles.searchResultsTableCompanyCell}>
              <div className={Styles.searchResultsTableCompanyImageContainer}>
                <CompanyImage
                  src={row.original.company_image}
                  alt={row.original.company_name || ""}
                  companyName={row.original.company_name || ""}
                />
                {campaignName && PlayIcon && colorScheme && (
                  <Tooltip content={campaignName} placement="top">
                    <div className={Styles.searchResultsTablePlayIcon} style={{ backgroundColor: colorScheme.primary }}>
                      <PlayIcon size={16} strokeWidth={2.5} color="white" />
                    </div>
                  </Tooltip>
                )}
              </div>
              <div className={Styles.searchResultsTableCompanyInfo}>
                <div className={Styles.searchResultsTableCompanyName}>
                  {highlightText(row.original.company_name, query)}
                </div>
                {row.original.company_description && (
                  <div className={Styles.searchResultsTableCompanyDescription}>
                    {highlightText(row.original.company_description.substring(0, 100), query)}
                    {row.original.company_description.length > 100 && "..."}
                  </div>
                )}
              </div>
            </div>
          );
        },
        meta: {
          maxWidth: "40rem",
        },
      },
      {
        accessorKey: "contact1",
        header: () => (
          <div className={Styles.searchResultsTableHeader}>
            <User className={Styles.searchResultsTableHeaderIcon} size={16} strokeWidth={2} />
            <span>Contact 1</span>
          </div>
        ),
        cell: ({ row }) => renderContactCell(row.original.contact1),
        meta: {
          maxWidth: "20rem",
        },
      },
      {
        accessorKey: "contact2",
        header: () => (
          <div className={Styles.searchResultsTableHeader}>
            <User className={Styles.searchResultsTableHeaderIcon} size={16} strokeWidth={2} />
            <span>Contact 2</span>
          </div>
        ),
        cell: ({ row }) => renderContactCell(row.original.contact2),
        meta: {
          maxWidth: "20rem",
        },
      },
      {
        accessorKey: "contact3",
        header: () => (
          <div className={Styles.searchResultsTableHeader}>
            <User className={Styles.searchResultsTableHeaderIcon} size={16} strokeWidth={2} />
            <span>Contact 3</span>
          </div>
        ),
        cell: ({ row }) => renderContactCell(row.original.contact3),
        meta: {
          maxWidth: "20rem",
        },
      },
    ];
  }, [query]);

  const handleRowClick = (row: SearchResultRow) => {
    onRowClick(row.short_code);
  };

  return (
    <div className={Styles.searchResultsTable}>
      <CampaignTable data={tableData} columns={columns} handleRowClick={handleRowClick} />
    </div>
  );
};

export default SearchResultsTable;
