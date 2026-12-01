// Text for the page shown when something breaks (app/error.tsx, app/global-error.tsx).
export const SERVER_ERROR_COPY = {
  code: "500",
  title: "Internal server error",
  description:
    "Something broke on our side, not yours. Please try again in a moment.",
  retry: "Try again",
  back: "Go back",
  home: "Go to homepage",
  errorId: "Error ID",
} as const;
