import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useFetchUserQuery } from "@services/api";

// Onboarding status enum type
export type OnboardingStatus = "play_activation_pending" | "lead_population_pending" | "completed";

/**
 * Hook to check if user needs onboarding and redirect accordingly
 * Should be used in protected route layouts
 */
export const useOnboardingCheck = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: user } = useFetchUserQuery();

  useEffect(() => {
    // Don't redirect if already on onboarding pages
    if (location.pathname.startsWith("/onboarding")) {
      return;
    }

    // TODO: Replace with actual API call to get company onboarding status
    // const onboardingStatus = user?.company?.onboarding_status;

    // Mock onboarding status for now
    // In production, this should come from the backend
    const onboardingStatus = user?.company?.onboarding_status as OnboardingStatus | undefined;

    if (!onboardingStatus || onboardingStatus === "completed") {
      // If onboarding status is not available or completed, allow normal navigation
      return;
    }

    // If play activation is pending, redirect to Play Library
    if (onboardingStatus === "play_activation_pending") {
      if (location.pathname !== "/dashboard/plays") {
        navigate("/dashboard/plays", { replace: true });
      }
      return;
    }

    // If leads are being generated, allow user to navigate to dashboard
    // The dashboard will show the LeadsPopulationPending empty state
    if (onboardingStatus === "lead_population_pending") {
      // Don't redirect, let them see the empty state on dashboard
      return;
    }
  }, [user, location.pathname, navigate]);

  return {
    isOnboarding: location.pathname.startsWith("/onboarding"),
    onboardingStatus: user?.company?.onboarding_status as OnboardingStatus | undefined,
  };
};

export default useOnboardingCheck;
