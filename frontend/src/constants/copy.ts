/**
 * Centralized copy/text constants for MatchaMap
 *
 * All user-facing strings should be defined here to:
 * - Make copy updates easier across the entire app
 * - Enable future internationalization (i18n)
 * - Provide type-safety via TypeScript
 * - Make copy audits/searches easier
 *
 * Organization: Grouped by feature/component
 */

export const COPY = {
  // Header & Navigation
  header: {
    title: 'MatchaMap',
    instagramAriaLabel: 'Instagram',
    tiktokAriaLabel: 'TikTok',
  },

  // Menu Items
  menu: {
    signIn: 'Sign In',
    signOut: 'Sign Out',
    about: 'About',
    contact: 'Contact',
  },

  // Map View
  map: {
    directions: 'Directions',
    viewDetails: 'Details',
    getDirections: 'Get Directions',
    backToMap: 'Back to Map',
    enableLocationServices: 'Enable location services',
    drinks: 'Drinks',
    hours: 'Hours',
    today: 'Today',
    openNow: 'Open Now',
    underPrice: (price: number) => `Under $${price}`,
    ratingFilter: (rating: number) => `${rating}+ ★`,
    allDrinks: 'All Drinks',
    clearFilters: 'Clear filters',
    showRoute: 'Show Route',
    hideRoute: 'Hide Route',
    routeLoading: 'Loading route...',
    walkingTime: (duration: string) => `${duration} walk`,
    seeInstagramReel: 'Reel',
    seeTikTokReview: 'TikTok',
  },

  // Location Dialogs
  location: {
    permissionDenied: {
      title: 'Location Access Needed',
      description: 'We need location access to calculate distances to cafes. Your location is never stored or shared.',
      tryAgain: 'Try Again',
      skip: 'Skip for Now',
    },
    loading: {
      title: 'Finding Your Location',
      description: 'Please allow location access when prompted. This may take a few seconds...',
      cancel: 'Cancel',
    },
    unavailable: {
      title: 'Location Unavailable',
      close: 'Close',
      tryAgain: 'Try Again',
      errorMessages: {
        positionUnavailable: 'Unable to determine your location. Try moving to an open area with better GPS signal, or make sure location services are enabled for your browser.',
        timeout: 'Location request timed out. This often happens indoors or in areas with poor GPS signal. Try again when you have better signal or are outdoors.',
        notSupported: 'Geolocation is not supported by your browser. Try using a modern browser like Chrome, Safari, or Firefox.',
        generic: 'Location services are not available. Make sure you\'re on a secure (HTTPS) connection and location services are enabled.',
      },
    },
  },

  // List View
  list: {
    sortByRating: 'Sort: Rating',
    sortByDistance: 'Sort: Distance',
    search: 'Search',
    filter: 'Filter',
    city: 'City',
    searchPlaceholder: 'Search cafes, reviews, tags, or neighborhoods...',
    clearSearch: 'Clear search',
    minimumRating: 'Minimum Rating',
    userRatingRange: 'User Rating',
    maxDistance: 'Max Distance',
    maxDistanceRequiresLocation: 'Max Distance (Enable location first)',
    drinkType: 'Drink Type',
    allDrinks: 'All Drinks',
    allCities: 'All Cities',
    availability: 'Availability',
    clearAllFilters: 'Clear All Filters',
    clearFilters: 'Clear filters',
    noResults: 'No cafes match your search or filters',
    tapLocationForDistance: 'Tap location for distance',
    reviewSnippets: 'Matching Reviews',
    fromReview: 'From review',
    kmDistance: (km: number) => `${km}km`,
    filterByCity: 'Filter by City',
    citiesSelected: (count: number) => `${count} cities selected`,
    clearAll: 'Clear All',
  },

  // Detail View
  detail: {
    getDirections: 'Get Directions',
    visited: 'Visited! ✓',
    markVisited: 'Mark as visited (Matcha Passport)',
    drinksMenu: 'Drinks Menu',
    featured: '⭐ Featured',
    cafeDetails: 'Cafe Details',
    ambiance: 'Ambiance',
    alternativeMilk: 'Alternative Milk',
    alternativeMilkFree: 'Free ✓',
    alternativeMilkCharge: (price: number) => `+$${price.toFixed(2)}`,
    alternativeMilkUnknown: 'Unknown',
    ourReview: 'Our Review',
    ourReviews: 'Our Reviews',
    hours: 'Hours',
    today: 'Today',
    follow: 'Follow',
    matchaAmount: (grams: number) => `${grams}g matcha`,
    seeInstagramReel: 'Reel',
    seeTikTokReview: 'TikTok',
  },

  // Passport View
  passport: {
    title: 'Matcha Passport',
    subtitle: 'Track your matcha journey across Toronto',
  },

  // Events View
  events: {
    title: 'Events',
    subtitle: 'Toronto matcha community gatherings & workshops',
    featuredEvent: 'Featured Event',
    viewCafe: 'View Cafe',
    viewDetails: 'View Details',
    goingCount: (count: number) => `${count} matchamappers are going!`,
    date: 'Date',
    time: 'Time',
    location: 'Location',
    price: 'Price',
    description: 'Description',
    hostedAt: 'Hosted At',
    viewOnInstagram: 'View on Instagram',
    getDirections: 'Get Directions',
    showPastEvents: 'Show Past Events',
    hidePastEvents: 'Hide Past Events',
    failedToLoadPastEvents: 'Failed to load past events. Please try again.',
    networkError: 'Network error. Please check your connection and try again.',
  },

  // Contact Page
  contact: {
    pageTitle: 'Contact Us',
    pageSubtitle: 'Have a question or want to suggest a cafe?',
    nameLabel: 'Name',
    emailLabel: 'Email',
    subjectLabel: 'Subject',
    messageLabel: 'Message',
    namePlaceholder: 'Your name',
    emailPlaceholder: 'your@email.com',
    messagePlaceholder: 'Tell us more...',
    selectTopic: 'Select a topic...',
    topicCafeSuggestion: 'Suggest a Cafe',
    topicCorrection: 'Report an Error',
    topicGeneral: 'General Inquiry',
    topicPartnership: 'Partnership Opportunity',
    topicFeedback: 'Feedback',
    send: 'Send Message',
    sending: 'Sending...',
    successTitle: 'Message Sent!',
    success: 'Thanks for reaching out. We\'ll get back to you soon.',
    error: 'Failed to send message. Please try again.',
    emailSupportHeading: 'Email',
    emailSupportAddress: 'hello@matchamap.com',
    socialHeading: 'Social',
    socialHandle: '@vivisual.diary',
  },

  // Common/Shared
  common: {
    error: 'Error',
    retry: 'Retry',
  },

  // Authentication
  auth: {
    // Login Page
    welcomeBack: 'Welcome Back',
    adminAccess: 'Admin Access',
    signInToSave: 'Sign in to save your matcha journey',
    signInForAdmin: 'Sign in to access the admin panel',
    adminAccessRestricted: 'Access restricted to authorized administrators',

    // Login Form
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passwordPlaceholder: '••••••••',
    signIn: 'Sign In',
    signingIn: 'Signing in...',
    dontHaveAccount: "Don't have an account? Sign up",

    // Session Expiration
    sessionExpired: {
      title: 'Session Expired',
      message: 'Your session has expired. Please sign in again to continue.',
      signInAgain: 'Sign In Again',
      dismiss: 'Dismiss',
    },
  },

  // Admin (basic strings, admin has more specific copy in components)
  admin: {
    mode: 'Admin Mode',
    settings: 'Settings',

    // Analytics Dashboard
    analytics: {
      title: 'Analytics Dashboard',
      subtitle: 'Partner-actionable metrics and insights',

      // Cafe Performance Section
      cafePerformance: 'Cafe Performance',
      totalViews: 'Total Views',
      totalDirections: 'Directions',
      totalAnonymousMarks: 'Anonymous Marks',
      totalAuthCheckins: 'Auth Check-ins',
      totalDemand: 'Total Demand',

      // Table Headers
      cafe: 'Cafe',
      city: 'City',
      views: 'Views',
      directions: 'Directions',
      ctr: 'CTR',
      anonymousMarks: 'Anon Marks',
      checkins: 'Check-ins',
      demand: 'Demand',
      social: 'Social',

      // Tooltips
      demandTooltip: 'Anonymous marks + authenticated check-ins',
      ctrTooltip: 'Click-through rate: directions / views',
      /** Accessible label for sortable column header buttons */
      sortTableByColumn: (columnLabel: string) => `Sort by ${columnLabel}`,
      error: 'Failed to load analytics',
      noData: 'No data available yet',
      retry: 'Retry',
    },
    // Error Boundaries
    errorBoundary: {
      title: 'Something went wrong in the admin panel',
      description: "Don't worry - your data is safe. You can try refreshing or go back to continue working.",
      tryAgain: 'Try Again',
      goBack: 'Go Back',
      showDetails: 'Show Technical Details',
      hideDetails: 'Hide Technical Details',
      copyReport: 'Copy Error Report',
      helpText: 'If this error persists, please copy the error report and contact the development team.',
      componentError: (componentName: string) => `${componentName} Error`,
      componentErrorDescription: 'This component encountered an error and couldn\'t load properly. You can try refreshing this section.',
    },

    // Cafe Editor
    cafeEditor: {
      coordsReadOnly: 'Coordinates cannot be edited here',
      coordsAutoUpdated: 'Coordinates are automatically updated when you refresh from Google Maps',
    },

    // Waitlist Management
    waitlist: {
      title: 'Waitlist Signups',
      subtitle: 'Manage and track early access signups',
      exportCsv: 'Export CSV',
      totalSignups: (count: number) => `${count} total signups`,
      dailySignups: (count: number) => `${count} signups`,
      last24Hours: 'Past 24h',
      weeklySignups: (count: number) => `${count} this week`,
      conversionRate: (rate: number) => `${rate}% conversion rate`,
      email: 'Email',
      signupDate: 'Signup Date',
      referralSource: 'Referral Source',
      status: 'Status',
      converted: 'Converted',
      pending: 'Pending',
      sortByEmail: 'Sort by Email',
      sortByDate: 'Sort by Date',
      loadingMore: 'Loading more...',
      noEntries: 'No waitlist entries found',
      errorLoading: 'Failed to load waitlist entries',
      analytics: 'Analytics',
      entriesPerPage: (limit: number) => `Showing ${limit} entries per page`,
      loadMore: 'Load More',
      unknown: 'Unknown',
      
      // Fraud Detection
      showFraudStats: 'Show Fraud Stats',
      hideFraudStats: 'Hide Fraud Stats',
      suspectedFraud: 'Suspected Fraud',
      suspectedFraudCount: (count: number) => `${count} flagged`,
    },

    // Cafe Management
    cafeManagement: {
      missingFieldsTooltip: (count: number) =>
        `${count} optional field${count !== 1 ? 's' : ''} missing`,
      missingFieldsList: (fields: string[]) =>
        `Missing: ${fields.join(', ')}`,
    },

    // Drinks Management
    drinksManagement: {
      setAsDefault: 'Set as Default',
      defaultLabel: 'Default',
      setAsDefaultConfirm: 'Set this drink as the default?',
      setAsDefaultError: 'Failed to set as default',
    },

    // Event Management
    eventManagement: {
      title: 'Event Management',
      subtitle: 'Create and manage matcha-related events',
      addNewEvent: 'Add New Event',
      editEvent: 'Edit Event',
      createEvent: 'Create Event',
      searchPlaceholder: 'Search events...',
      noEventsFound: 'No events found',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      copyToClipboard: 'Copy to Clipboard',
      preview: 'Preview',
      viewDetailsPage: 'View Details Page',
      makeFeatured: 'Make Featured',
      removeFeatured: 'Remove Featured',
      publish: 'Publish',
      unpublish: 'Unpublish',
      deleteEvent: 'Delete Event',
      confirmDelete: 'Are you sure you want to delete this event?',
      confirmMakeFeatured: 'Make this the featured event? This will remove featured status from other events.',
      jsonCopied: 'Event JSON copied to clipboard!',
      importError: 'Failed to import events',
      linkField: 'Link (Instagram Handle or Post URL)',
      linkFieldPlaceholder: '@username or https://instagram.com/p/...',
      selectCafe: 'Link to Cafe (Optional)',
      noCafeLinked: 'No cafe linked',
      moreOptionsAriaLabel: 'More options',
    },
  },
} as const
