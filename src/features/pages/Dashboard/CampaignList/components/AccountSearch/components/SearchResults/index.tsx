import React from "react";
import { Loader2 } from "lucide-react";
import Styles from "./index.module.scss";
import { highlightText } from "@utils/text-utils/highlight-text";
import { CampaignAccountSearchResult } from "@services/api/backend/campaign";

interface SearchResultsProps {
  results: CampaignAccountSearchResult[] | null;
  query: string;
  isLoading: boolean;
  onResultClick: (shortCode: string) => void;
}

const SearchResults: React.FC<SearchResultsProps> = ({ results, query, isLoading, onResultClick }) => {
  if (isLoading) {
    return (
      <div className={Styles.searchResults}>
        <div className={Styles.searchResultsLoading}>
          <Loader2 className={Styles.searchResultsLoadingSpinner} size={20} />
          <span>Searching...</span>
        </div>
      </div>
    );
  }

  if (!results || results.length === 0) {
    return (
      <div className={Styles.searchResults}>
        <div className={Styles.searchResultsEmpty}>
          <span>No results found</span>
        </div>
      </div>
    );
  }

  const totalResults = results.reduce((acc, result) => acc + result.personas.length + 1, 0);

  return (
    <div className={Styles.searchResults}>
      <div className={Styles.searchResultsHeader}>
        <span className={Styles.searchResultsHeaderTitle}>Search Results</span>
        <span className={Styles.searchResultsHeaderCount}>{totalResults} found</span>
      </div>
      <div className={Styles.searchResultsContent}>
        {results.map((result, resultIndex) => (
          <div key={resultIndex} className={Styles.searchResultsItem}>
            <div
              className={Styles.searchResultsCompany}
              onClick={() => onResultClick(result.short_code)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onResultClick(result.short_code);
                }
              }}
            >
              <div className={Styles.searchResultsCompanyContent}>
                <div className={Styles.searchResultsCompanyIcon}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M8 1L2 4V7C2 10.5 4.5 13.5 8 15C11.5 13.5 14 10.5 14 7V4L8 1Z" fill="currentColor" />
                  </svg>
                </div>
                <div className={Styles.searchResultsCompanyText}>
                  <div className={Styles.searchResultsCompanyName}>
                    {highlightText(result.company_details.name, query)}
                  </div>
                  {result.company_details.description && (
                    <div className={Styles.searchResultsCompanyDescription}>
                      {highlightText(result.company_details.description, query)}
                    </div>
                  )}
                </div>
              </div>
            </div>
            {result.personas.length > 0 && (
              <div className={Styles.searchResultsPersonas}>
                {result.personas.map((persona, personaIndex) => (
                  <div
                    key={personaIndex}
                    className={Styles.searchResultsPersona}
                    onClick={() => onResultClick(result.short_code)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onResultClick(result.short_code);
                      }
                    }}
                  >
                    <div className={Styles.searchResultsPersonaContent}>
                      {persona.images && persona.images.length > 0 ? (
                        <img src={persona.images[0]} alt={persona.name} className={Styles.searchResultsPersonaImage} />
                      ) : (
                        <div className={Styles.searchResultsPersonaPlaceholder}>
                          {persona.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className={Styles.searchResultsPersonaText}>
                        <div className={Styles.searchResultsPersonaName}>{highlightText(persona.name, query)}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SearchResults;
