import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import ModalWrapper from "@components/Modal";
import { showToast } from "@components/CustomToast";
import Tooltip from "@components/Tooltip";
import { usePostHelpdeskMessageMutation } from "@services/api/backend/helpdesk";
import { Layers, CheckCircle2, Sparkles, Zap, Trophy, Activity, Star, Rocket, Sparkle, X } from "lucide-react";
import BinButton from "@components/BinButton";
import Styles from "./index.module.scss";
import PlayLibraryModal from "./components/PlayLibraryModal";
import DeactivatedPlaysDialog from "./components/DeactivatedPlaysDialog";
import AddIcon from "@assets/icons/play-library/add.svg";
import { useGetPlaysQuery, usePlaySearchMutation } from "@services/api/backend/plays";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { getCategoryIcon, getCategoryIconColor } from "./components/getCategoryIcon";
import Avatar from "@components/Avatar";
import OraganizationBanner from "@features/layouts/DashboardLayout/components/OrganizationBanner";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getPlayColorScheme } from "@utils/color-scheme";

const PlayLibrary = () => {
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestName, setRequestName] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [submittedRequestName, setSubmittedRequestName] = useState("");
  const [isAiSearch, setIsAiSearch] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [postHelpdeskMessage, { isSuccess: isPostHelpdeskMessageSuccess, isLoading: isPostHelpdeskMessageLoading }] =
    usePostHelpdeskMessageMutation();

  const [playSearch, { data: playSearchData, isLoading: isPlaySearchLoading }] = usePlaySearchMutation();

  const activeCompany = useAppSelector(selectActiveCompany);
  const isSuperAdmin = useAppSelector((state) => state.superadmin.is_superadmin);
  const { data: plays, isLoading: isLoadingPlays } = useGetPlaysQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );

  // State for filters and view
  const [searchInputValue, setSearchInputValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedPlayView, setSelectedPlayView] = useState<"all" | "activated" | "available">("all");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [playToOpen, setPlayToOpen] = useState<string | null>(null);
  const [instanceToOpen, setInstanceToOpen] = useState<{ playId: string; instanceId: string } | null>(null);
  const [showDeactivatedPlaysDialog, setShowDeactivatedPlaysDialog] = useState(false);
  const [inactiveInstances, setInactiveInstances] = useState<Array<{ instance: any; play: any }>>([]);
  const [isTrashAnimating, setIsTrashAnimating] = useState(false);
  const trashIconRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const vanishCanvasRef = useRef<HTMLCanvasElement>(null);
  const newDataRef = useRef<{ x: number; y: number; r: number; color: string }[]>([]);
  const [isVanishAnimating, setIsVanishAnimating] = useState(false);

  const categories = useMemo(() => {
    if (!plays) return [];
    const uniqueCategories = plays.map((play) => play.super_category);
    const uniqueSet = [...new Set(uniqueCategories)];
    return ["All", ...uniqueSet];
  }, [plays]);

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSearchTerm("");
    setSearchInputValue("");
    // Switch to normal search when category is clicked during AI search mode
    if (isAiSearch) {
      setIsAiSearch(false);
    }
  };

  const handleSearchInputChange = (value: string) => {
    setSearchInputValue(value);
    setSearchError(""); // Clear error when user types
    // Open dropdown if there's a value, close if cleared
    if (value.trim()) {
      setIsSearchFocused(true);
    } else {
      setIsSearchFocused(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchInputValue.trim()) {
      setSearchTerm(searchInputValue);
      setIsSearchFocused(false);
      // Always use AI search
      setIsAiSearch(true);
      if (activeCompany?.id) {
        playSearch({ companyId: activeCompany.id, query: searchInputValue.trim() });
      }
    }
  };

  const handleSearchFocus = () => {
    if (searchInputValue.trim()) {
      setIsSearchFocused(true);
    }
  };

  const handleSearchBlur = () => {
    // Delay to allow click events on dropdown items
    setTimeout(() => {
      setIsSearchFocused(false);
    }, 200);
  };

  const handlePlayViewChange = (view: "all" | "activated" | "available") => {
    if (view === selectedPlayView) return;
    setSelectedPlayView(view);
  };

  const handleSubmitRequest = async () => {
    const trimmedName = requestName.trim();
    const trimmedDescription = requestDescription.trim();

    if (!trimmedName || !trimmedDescription) {
      toast.error("Please fill in both name and description fields.");
      return;
    }

    try {
      setSubmittedRequestName(trimmedName);
      await postHelpdeskMessage({
        message: `new play idea request: ${trimmedName}: ${trimmedDescription}`,
      }).unwrap();

      setRequestName("");
      setRequestDescription("");
      setShowRequestModal(false);
    } catch (_error) {
      toast.error("Failed to submit your request. Please try again.");
    }
  };

  // Draw function to render text to canvas and extract pixel data
  const draw = useCallback(() => {
    if (!searchInputRef.current) return;
    const canvas = vanishCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 800;
    ctx.clearRect(0, 0, 800, 800);
    const computedStyles = getComputedStyle(searchInputRef.current);

    const fontSize = parseFloat(computedStyles.getPropertyValue("font-size"));
    ctx.font = `${fontSize * 2}px ${computedStyles.fontFamily}`;
    ctx.fillStyle = "#262626";
    ctx.fillText(searchInputValue, 0, 28);

    const imageData = ctx.getImageData(0, 0, 800, 800);
    const pixelData = imageData.data;
    const newData: { x: number; y: number; r: number; color: string }[] = [];

    for (let t = 0; t < 800; t++) {
      const i = 4 * t * 800;
      for (let n = 0; n < 800; n++) {
        const e = i + 4 * n;
        if (pixelData[e] !== 0 && pixelData[e + 1] !== 0 && pixelData[e + 2] !== 0) {
          newData.push({
            x: n,
            y: t,
            r: 1,
            color: `rgba(${pixelData[e]}, ${pixelData[e + 1]}, ${pixelData[e + 2]}, ${pixelData[e + 3]})`,
          });
        }
      }
    }

    newDataRef.current = newData;
  }, [searchInputValue]);

  // Animate function for the vanish effect
  const animateVanish = (start: number) => {
    const animateFrame = (pos: number = 0) => {
      requestAnimationFrame(() => {
        const newArr: { x: number; y: number; r: number; color: string }[] = [];
        for (let i = 0; i < newDataRef.current.length; i++) {
          const current = newDataRef.current[i];
          if (current.x < pos) {
            newArr.push(current);
          } else {
            if (current.r <= 0) {
              current.r = 0;
              continue;
            }
            current.x += Math.random() > 0.5 ? 1 : -1;
            current.y += Math.random() > 0.5 ? 1 : -1;
            current.r -= 0.05 * Math.random();
            newArr.push(current);
          }
        }
        newDataRef.current = newArr;
        const ctx = vanishCanvasRef.current?.getContext("2d");
        if (ctx) {
          ctx.clearRect(pos, 0, 800, 800);
          newDataRef.current.forEach((t) => {
            const { x: n, y: i, r: s, color: color } = t;
            if (n > pos) {
              ctx.beginPath();
              ctx.rect(n, i, s, s);
              ctx.fillStyle = color;
              ctx.strokeStyle = color;
              ctx.stroke();
            }
          });
        }
        if (newDataRef.current.length > 0) {
          animateFrame(pos - 8);
        } else {
          setSearchInputValue("");
          setSearchTerm("");
          setIsSearchFocused(false);
          setIsVanishAnimating(false);
        }
      });
    };
    animateFrame(start);
  };

  // Trigger the vanish animation
  const handleVanishClear = () => {
    if (isVanishAnimating) return;
    setIsVanishAnimating(true);
    draw();

    if (searchInputValue && searchInputRef.current) {
      const maxX = newDataRef.current.reduce((prev, current) => (current.x > prev ? current.x : prev), 0);
      animateVanish(maxX);
    } else {
      setSearchInputValue("");
      setSearchTerm("");
      setIsSearchFocused(false);
      setIsVanishAnimating(false);
    }
  };

  useEffect(() => {
    if (isPostHelpdeskMessageSuccess && submittedRequestName) {
      showToast.success(`Thank you! We've received your play idea: ${submittedRequestName}.`);
      setSubmittedRequestName("");
    }
  }, [isPostHelpdeskMessageSuccess, submittedRequestName]);

  return (
    <div className={Styles.playLibraryPage}>
      <div className={Styles.playLibraryPageHeader}>
        <div className={Styles.playLibraryPageHeaderControls}>
          {/* Same org switcher as navbar — search, plan sort, pricing icons */}
          {isSuperAdmin ? <OraganizationBanner /> : null}
          <h1 className={Styles.playLibraryTitle}>Play Library</h1>
          <div className={Styles.playViewTabs}>
            <button
              type="button"
              className={`${Styles.playViewTab} ${selectedPlayView === "all" ? Styles.playViewTabActive : ""}`}
              onClick={() => handlePlayViewChange("all")}
            >
              <Layers className={Styles.playViewTabIcon} />
              <span className={Styles.playViewTabText}>All Plays</span>
            </button>
            <button
              type="button"
              className={`${Styles.playViewTab} ${selectedPlayView === "activated" ? Styles.playViewTabActive : ""}`}
              onClick={() => handlePlayViewChange("activated")}
            >
              <CheckCircle2 className={Styles.playViewTabIcon} />
              <span className={Styles.playViewTabText}>Activated Plays</span>
            </button>
            <button
              type="button"
              className={`${Styles.playViewTab} ${selectedPlayView === "available" ? Styles.playViewTabActive : ""}`}
              onClick={() => handlePlayViewChange("available")}
            >
              <Sparkles className={Styles.playViewTabIcon} />
              <span className={Styles.playViewTabText}>Available Plays</span>
            </button>
          </div>
          <div className={Styles.headerRightControls}>
            <Tooltip content={<div className={Styles.tooltipContent}>View Deactivated Plays</div>} placement="top">
              <BinButton
                ref={trashIconRef}
                isAnimating={isTrashAnimating}
                onClick={() => setShowDeactivatedPlaysDialog(true)}
              />
            </Tooltip>
            <button
              className={Styles.requestCustomPlayBannerButton}
              onClick={() => {
                // Find Custom Play and open it
                const customPlay = plays?.find((play) => play.title === "Custom Play");
                if (customPlay) {
                  setPlayToOpen(customPlay.id);
                }
              }}
            >
              <img src={AddIcon} alt="Add" />
              Create Play
            </button>
          </div>
        </div>
      </div>

      <div className={Styles.playLibraryPageBody}>
        <div className={Styles.playLibraryHero}>
          <div className={Styles.heroIconsRow}>
            <div className={Styles.heroIconWrapper} style={{ background: "linear-gradient(135deg, #22d3ee, #3b82f6)" }}>
              <Zap className={Styles.heroIcon} />
            </div>
            <div className={Styles.heroIconWrapper} style={{ background: "linear-gradient(135deg, #fbbf24, #f97316)" }}>
              <Trophy className={Styles.heroIcon} />
            </div>
            <div className={Styles.heroIconWrapper} style={{ background: "linear-gradient(135deg, #34d399, #10b981)" }}>
              <Activity className={Styles.heroIcon} />
            </div>
            <div className={Styles.heroIconWrapper} style={{ background: "linear-gradient(135deg, #a78bfa, #6366f1)" }}>
              <Star className={Styles.heroIcon} />
            </div>
            <div className={Styles.heroIconWrapper} style={{ background: "linear-gradient(135deg, #fb7185, #ec4899)" }}>
              <Rocket className={Styles.heroIcon} />
            </div>
          </div>
          <h2 className={Styles.heroTitle}>
            Setup the best plays for{" "}
            {activeCompany ? (
              <>
                <Avatar
                  name={activeCompany.name}
                  src={activeCompany.photo_url}
                  size="md"
                  className={Styles.companyLogo}
                />
                {activeCompany.name}
              </>
            ) : (
              "your business"
            )}
          </h2>

          <div className={Styles.heroSearchContainer}>
            {/* Search Mode Toggle - Commented for future use
            <div className={Styles.searchModeToggleWrapper}>
              <Switch checked={isAiSearch} onChange={setIsAiSearch} />
            </div>
            */}

            {/* Search Bar Card */}
            <div className={Styles.heroSearchCard}>
              <div className={Styles.heroSearchCardInner}>
                {/* Search Icon Container */}
                <div className={Styles.heroSearchIconContainer}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="7" cy="7" r="5.25" stroke="#a3a3a3" strokeWidth="1.5" />
                    <path d="M11 11L14 14" stroke="#a3a3a3" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <div className={Styles.heroSearchIconBorder} />
                </div>

                {/* Input */}
                <div className={Styles.heroSearchInputWrapper}>
                  <canvas
                    className={`${Styles.vanishCanvas} ${!isVanishAnimating ? Styles.vanishCanvasHidden : ""}`}
                    ref={vanishCanvasRef}
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search..."
                    value={searchInputValue}
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    onFocus={handleSearchFocus}
                    onBlur={handleSearchBlur}
                    className={`${Styles.heroSearchInput} ${isVanishAnimating ? Styles.heroSearchInputAnimating : ""}`}
                  />
                </div>

                {/* Clear button */}
                {searchInputValue.trim() && !isVanishAnimating && (
                  <button
                    type="button"
                    className={Styles.heroSearchClearButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleVanishClear();
                    }}
                  >
                    <X size={16} />
                  </button>
                )}

                {/* Error Message */}
                {searchError && <span className={Styles.heroSearchError}>{searchError}</span>}

                {/* Search Button - always visible */}
                <button
                  type="button"
                  className={Styles.heroSearchButtonPrimary}
                  onClick={() => {
                    if (!searchInputValue.trim()) {
                      setSearchError("Please enter a search term");
                      searchInputRef.current?.focus();
                      return;
                    }
                    setSearchError("");
                    // Always use AI search
                    setIsAiSearch(true);
                    setSearchTerm(searchInputValue);
                    setIsSearchFocused(false);
                    if (activeCompany?.id) {
                      playSearch({ companyId: activeCompany.id, query: searchInputValue.trim() });
                    }
                  }}
                  disabled={isPlaySearchLoading}
                >
                  <AnimatePresence mode="wait">
                    {isPlaySearchLoading ? (
                      <motion.span
                        key="searching"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        style={{ display: "flex", alignItems: "center", gap: "4px" }}
                      >
                        <motion.span
                          animate={{ opacity: [1, 0.5, 1] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                        >
                          Searching
                        </motion.span>
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: 0 }}
                        >
                          .
                        </motion.span>
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                        >
                          .
                        </motion.span>
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                        >
                          .
                        </motion.span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="search-with-ai"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        style={{ display: "flex", alignItems: "center", gap: "6px" }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path
                            fill="currentColor"
                            d="M9.107 5.448c.598-1.75 3.016-1.803 3.725-.159l.06.16l.807 2.36a4 4 0 0 0 2.276 2.411l.217.081l2.36.806c1.75.598 1.803 3.016.16 3.725l-.16.06l-2.36.807a4 4 0 0 0-2.412 2.276l-.081.216l-.806 2.361c-.598 1.75-3.016 1.803-3.724.16l-.062-.16l-.806-2.36a4 4 0 0 0-2.276-2.412l-.216-.081l-2.36-.806c-1.751-.598-1.804-3.016-.16-3.724l.16-.062l2.36-.806A4 4 0 0 0 8.22 8.025l.081-.216zM11 6.094l-.806 2.36a6 6 0 0 1-3.49 3.649l-.25.091l-2.36.806l2.36.806a6 6 0 0 1 3.649 3.49l.091.25l.806 2.36l.806-2.36a6 6 0 0 1 3.49-3.649l.25-.09l2.36-.807l-2.36-.806a6 6 0 0 1-3.649-3.49l-.09-.25zM19 2a1 1 0 0 1 .898.56l.048.117l.35 1.026l1.027.35a1 1 0 0 1 .118 1.845l-.118.048l-1.026.35l-.35 1.027a1 1 0 0 1-1.845.117l-.048-.117l-.35-1.026l-1.027-.35a1 1 0 0 1-.118-1.845l.118-.048l1.026-.35l.35-1.027A1 1 0 0 1 19 2"
                          />
                        </svg>
                        <span>Search with AI</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            </div>
            {isSearchFocused && searchInputValue.trim() && !isAiSearch && (
              <div className={Styles.heroSearchResults}>
                {(() => {
                  const searchLower = searchInputValue.toLowerCase().trim();

                  // Create a flat list of results including both plays and instances
                  const allResults: Array<{
                    type: "play" | "instance";
                    play: any;
                    instance?: any;
                    title: string;
                    description: string;
                    id: string;
                  }> = [];

                  plays?.forEach((play) => {
                    const playMatches =
                      play.title.toLowerCase().includes(searchLower) ||
                      (play.description && play.description.toLowerCase().includes(searchLower));

                    // Check if any instance matches
                    const matchingInstances =
                      play.instances?.filter(
                        (instance) =>
                          (instance.title && instance.title.toLowerCase().includes(searchLower)) ||
                          (instance.description && instance.description.toLowerCase().includes(searchLower))
                      ) || [];

                    if (playMatches) {
                      // Add the play itself
                      allResults.push({
                        type: "play",
                        play,
                        title: play.title,
                        description: play.description || "",
                        id: play.id,
                      });
                    }

                    // Add matching instances as separate results
                    matchingInstances.forEach((instance) => {
                      allResults.push({
                        type: "instance",
                        play,
                        instance,
                        title: instance.title || play.title,
                        description: instance.description || play.description || "",
                        id: instance.id,
                      });
                    });
                  });

                  const filteredResults = allResults;
                  const totalResults = allResults.length;

                  // Find similar plays for "Do you mean" suggestions
                  const getSimilarPlays = () => {
                    if (!plays || searchLower.length < 1) return [];

                    // If no exact matches, show some plays as suggestions
                    if (allResults.length === 0) {
                      const searchWords = searchLower.split(/\s+/).filter((w) => w.length > 0);

                      // Try to find plays with similar words
                      const scoredPlays = plays
                        .map((play) => {
                          const playTitleLower = play.title.toLowerCase();
                          const playDescLower = (play.description || "").toLowerCase();
                          let score = 0;

                          if (searchWords.length > 0) {
                            searchWords.forEach((word) => {
                              // Exact word match in title
                              if (playTitleLower.includes(word)) score += 5;
                              // Exact word match in description
                              if (playDescLower.includes(word)) score += 2;
                              // Partial match (first 3+ chars)
                              if (word.length >= 3) {
                                const partial = word.substring(0, 3);
                                if (playTitleLower.includes(partial)) score += 2;
                                if (playDescLower.includes(partial)) score += 1;
                              }
                              // Character similarity
                              if (playTitleLower.includes(word[0])) score += 1;
                            });
                          } else {
                            // If search is too short, just show first few plays
                            score = 1;
                          }

                          return { play, score };
                        })
                        .filter((item) => item.score > 0)
                        .sort((a, b) => b.score - a.score)
                        .slice(0, 3)
                        .map((item) => item.play);

                      // If we have scored results, return them
                      if (scoredPlays.length > 0) return scoredPlays;

                      // Otherwise, return first 3 plays as fallback
                      return plays.slice(0, 3);
                    }

                    return [];
                  };

                  const similarPlays = filteredResults.length === 0 ? getSimilarPlays() : [];

                  return (
                    <>
                      <div className={Styles.heroSearchResultsHeader}>
                        <span>Results</span>
                        <span className={Styles.heroSearchResultsCount}>{totalResults}</span>
                      </div>
                      <div className={Styles.heroSearchResultsContent}>
                        {filteredResults.length === 0 ? (
                          <>
                            <div className={Styles.heroSearchNoResults}>
                              <div className={Styles.heroSearchNoResultsMessage}>
                                <span className={Styles.heroSearchNoResultsEmoji}>😔</span>
                                <div className={Styles.heroSearchNoResultsText}>
                                  <div className={Styles.heroSearchNoResultsTitle}>No results found</div>
                                </div>
                              </div>
                            </div>
                            {similarPlays.length > 0 ? (
                              <div className={Styles.heroSearchDoYouMean}>
                                <div className={Styles.heroSearchDoYouMeanTitle}>Do you mean:</div>
                                {similarPlays.map((play) => {
                                  const IconComponent = getIconForPlay(play.title);
                                  const colorScheme = getPlayColorScheme(play.id);
                                  return (
                                    <div
                                      key={play.id}
                                      className={Styles.heroSearchResultItem}
                                      onClick={() => {
                                        setSearchInputValue(play.title);
                                        setSearchTerm(play.title);
                                        setPlayToOpen(play.id);
                                        setIsSearchFocused(false);
                                      }}
                                    >
                                      <div className={Styles.heroSearchResultItemContent}>
                                        <div
                                          className={Styles.heroSearchResultItemIconBadge}
                                          style={{ backgroundColor: colorScheme.primary }}
                                        >
                                          <IconComponent
                                            className={Styles.heroSearchResultItemIcon}
                                            strokeWidth={2.5}
                                          />
                                        </div>
                                        <div className={Styles.heroSearchResultItemText}>
                                          <div className={Styles.heroSearchResultItemTitle}>{play.title}</div>
                                          <div className={Styles.heroSearchResultItemMeta}>
                                            {play.description
                                              ? play.description.substring(0, 50) +
                                                (play.description.length > 50 ? "..." : "")
                                              : "No description"}
                                          </div>
                                        </div>
                                        <div className={Styles.heroSearchResultItemTag}>
                                          {play.super_category || "Play"}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}
                            <div
                              className={Styles.heroSearchCreateCustomPlay}
                              onClick={() => {
                                // Find Custom Play and open it
                                const customPlay = plays?.find((play) => play.title === "Custom Play");
                                if (customPlay) {
                                  setPlayToOpen(customPlay.id);
                                }
                                setIsSearchFocused(false);
                              }}
                            >
                              <div className={Styles.heroSearchCreateCustomPlayIcon}>
                                <Sparkle className={Styles.heroSearchCreateCustomPlaySparkle} />
                              </div>
                              <div className={Styles.heroSearchCreateCustomPlayText}>
                                Create a custom play: "{searchInputValue}"
                              </div>
                              <div className={Styles.heroSearchCreateCustomPlayTag}>New</div>
                            </div>
                          </>
                        ) : (
                          filteredResults.map((result) => {
                            // Use instance title for icon/color when it's an instance, otherwise use play title
                            const titleForIcon = result.type === "instance" ? result.title : result.play.title;
                            const IconComponent = getIconForPlay(titleForIcon);
                            const colorScheme = getPlayColorScheme(
                              result.type === "instance" && result.instance ? result.instance.id : result.play.id
                            );
                            const displayTitle = result.title;
                            const displayDescription = result.description;
                            const category = result.play.super_category || "Play";
                            const resultId =
                              result.type === "instance" && result.instance ? result.instance.id : result.play.id;

                            return (
                              <div
                                key={`${result.type}-${resultId}`}
                                className={Styles.heroSearchResultItem}
                                onClick={() => {
                                  setSearchInputValue(displayTitle);
                                  setSearchTerm(displayTitle);
                                  if (result.type === "instance" && result.instance) {
                                    // Navigate to instance edit mode
                                    setInstanceToOpen({
                                      playId: result.play.id,
                                      instanceId: result.instance.id,
                                    });
                                  } else {
                                    // Navigate to play create mode
                                    setPlayToOpen(result.play.id);
                                  }
                                  setIsSearchFocused(false);
                                }}
                              >
                                <div className={Styles.heroSearchResultItemContent}>
                                  <div
                                    className={Styles.heroSearchResultItemIconBadge}
                                    style={{ backgroundColor: colorScheme.primary }}
                                  >
                                    <IconComponent className={Styles.heroSearchResultItemIcon} strokeWidth={2.5} />
                                  </div>
                                  <div className={Styles.heroSearchResultItemText}>
                                    <div className={Styles.heroSearchResultItemTitle}>{displayTitle}</div>
                                    <div className={Styles.heroSearchResultItemMeta}>
                                      {displayDescription
                                        ? displayDescription.substring(0, 50) +
                                          (displayDescription.length > 50 ? "..." : "")
                                        : "No description"}
                                    </div>
                                  </div>
                                  <div className={Styles.heroSearchResultItemTag}>{category}</div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          <div className={Styles.heroCategories}>
            {isLoadingPlays || !plays
              ? Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className={Styles.categoryFilterButtonShimmer} />
                ))
              : categories.map((cat) => {
                  const iconName = getCategoryIcon(cat);
                  const iconColor = getCategoryIconColor(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`${Styles.categoryFilterButton} ${selectedCategory === cat ? Styles.categoryFilterButtonActive : ""}`}
                      onClick={() => handleCategoryChange(cat)}
                    >
                      <Icon
                        icon={iconName}
                        className={Styles.categoryFilterButtonIcon}
                        width={20}
                        height={20}
                        style={{ color: iconColor }}
                      />
                      <span>{cat === "All" ? "All" : cat}</span>
                    </button>
                  );
                })}
          </div>
        </div>

        {/* Normalize aiSearchResults to handle both raw and transformed response */}
        {(() => {
          // Handle both formats: raw API response { data: [...] } or transformed response [...]
          const normalizedAiResults = playSearchData
            ? Array.isArray(playSearchData)
              ? playSearchData
              : (playSearchData as any)?.data
            : undefined;

          return (
            <PlayLibraryModal
              searchTerm={searchTerm}
              selectedCategory={selectedCategory}
              selectedPlayView={selectedPlayView}
              playToOpen={playToOpen}
              instanceToOpen={instanceToOpen}
              trashIconRef={trashIconRef}
              isAiSearch={isAiSearch}
              aiSearchResults={normalizedAiResults}
              isAiLoading={isPlaySearchLoading}
              onTrashAnimationTrigger={() => {
                setIsTrashAnimating(true);
                setTimeout(() => setIsTrashAnimating(false), 400);
              }}
              onClearFilters={() => {
                setSearchTerm("");
                setSelectedCategory("All");
                setPlayToOpen(null);
                setInstanceToOpen(null);
              }}
              onPlayOpened={() => {
                setPlayToOpen(null);
              }}
              onInstanceOpened={() => {
                setInstanceToOpen(null);
              }}
              onInactiveInstancesChange={(instances) => {
                setInactiveInstances(instances);
              }}
              onInstanceEdit={() => {
                // This will be handled by the dialog
                setShowDeactivatedPlaysDialog(false);
              }}
              onCreateVariant={() => {
                // This will be handled by the dialog
                setShowDeactivatedPlaysDialog(false);
              }}
              onSwitchToNormalSearch={() => {
                setIsAiSearch(false);
                setSearchTerm("");
                setSearchInputValue("");
                setSelectedCategory("All");
              }}
            />
          );
        })()}
      </div>

      {showRequestModal && (
        <ModalWrapper
          title="Request Play Ideas"
          onClose={() => {
            setShowRequestModal(false);
            setRequestName("");
            setRequestDescription("");
          }}
          className={Styles.requestModalWrapper}
          showCloseX={true}
        >
          <div className={Styles.requestModalContent}>
            <div className={Styles.requestModalField}>
              <label className={Styles.requestModalLabel}>Play Idea</label>
              <input
                type="text"
                className={Styles.requestModalInput}
                placeholder="e.g.,ICPs wanting to cut costs and laying off employees, etc."
                value={requestName}
                onChange={(e) => setRequestName(e.target.value)}
              />
            </div>

            <div className={Styles.requestModalField}>
              <label className={Styles.requestModalLabel}>Description</label>
              <textarea
                className={Styles.requestModalTextarea}
                placeholder="Tell us how you'd use this play and why it's important for your business..."
                value={requestDescription}
                onChange={(e) => setRequestDescription(e.target.value)}
                rows={5}
              />
            </div>

            <div className={Styles.requestModalActions}>
              <button
                className={Styles.requestModalCancelBtn}
                onClick={() => {
                  setShowRequestModal(false);
                  setRequestName("");
                  setRequestDescription("");
                }}
                disabled={isPostHelpdeskMessageLoading}
              >
                Cancel
              </button>
              <button
                className={Styles.requestModalSubmitBtn}
                onClick={handleSubmitRequest}
                disabled={isPostHelpdeskMessageLoading}
              >
                Submit Request
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}

      {/* Deactivated Plays Dialog - lower z-index so play config (1000) opens on top */}
      {showDeactivatedPlaysDialog && (
        <div style={{ position: "fixed", inset: 0, zIndex: 999 }}>
          <DeactivatedPlaysDialog
            isOpen={showDeactivatedPlaysDialog}
            onClose={() => setShowDeactivatedPlaysDialog(false)}
            inactiveInstances={inactiveInstances}
            onInstanceEdit={(play, instanceId) => {
              setInstanceToOpen({ playId: play.id, instanceId });
            }}
            onCreateVariant={(playId) => {
              setPlayToOpen(playId);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default PlayLibrary;
