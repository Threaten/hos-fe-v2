import type { CmsRichText } from "@/app/components/CmsText";
/**
 * API URL Configuration
 * Uses environment variables with sensible defaults
 */
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "https://admin.houseofsenses.vn";
export const GRAPHQL_ENDPOINT =
  process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT?.replace(/\/$/, "") ||
  `${API_URL}/api/graphql`;
const GRAPHQL_PROXY_ENDPOINT = "/api/backend/graphql";
const REST_PROXY_PREFIX = "/api/backend";

/**
 * Lightweight GraphQL fetch helper – replaces Apollo Client.
 * Swallows errors and returns null so callers can handle gracefully.
 */
async function gqlFetch<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T | null> {
  const endpoints = [GRAPHQL_ENDPOINT, GRAPHQL_PROXY_ENDPOINT];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
        next: { revalidate: 60 },
      });
      if (!res.ok) continue;
      const json = await res.json();
      if (json.data) return json.data as T;
    } catch {}
  }

  return null;
}

/**
 * Mutation helper – re-throws errors so callers can handle them.
 */
async function gqlMutate<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const endpoints = [GRAPHQL_ENDPOINT, GRAPHQL_PROXY_ENDPOINT];
  let lastError: unknown = null;

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      if (!res.ok) throw new Error(`GraphQL request failed: ${res.status}`);
      const json = await res.json();
      if (json.errors?.length) throw new Error(json.errors[0].message);
      return json.data as T;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("GraphQL request failed");
}

async function restFetch<T>(path: string): Promise<T | null> {
  const urls = [`${API_URL}${path}`, `${REST_PROXY_PREFIX}${path}`];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        next: { revalidate: 60 },
      });
      if (!res.ok) continue;
      return (await res.json()) as T;
    } catch {}
  }

  return null;
}

/**
 * Type Definitions
 */

/** An uploaded photo as the CMS returns it */
export interface CmsMedia {
  url: string;
  filename?: string;
  alt?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
}

/** One filter of the photo index ("The room", "The table"…) */
export interface PhotoSet {
  id?: string;
  title: string;
  photos?: CmsMedia[];
}

export interface Tenant {
  id: string;
  name: string;
  domain: string;
  /** Other names guests know the branch by (e.g. Red Bistro), for search engines */
  otherNames?: string[] | null;
  /** What one guest usually spends ("250.000–500.000 ₫"), for search engines */
  priceRange?: string | null;
  /** Other subdomains that redirect to this branch's site */
  otherDomains?: string[] | null;
  /** Ordered photo sets; each is one filter on the home page and Gallery */
  photoSets?: PhotoSet[];
  /** The two photos beside the About page story */
  aboutPhotos?: CmsMedia[];
  heroTitle?: string;
  heroSubtitle?: string;
  heroDescription?: string;
  shortAboutTitle?: string;
  shortAboutText?: string;
  galleryTitle?: string;
  galleryText?: CmsRichText;
  ctaTitle?: string;
  ctaText?: string;
  aboutTitle?: string;
  aboutSubtitle?: string;
  aboutusHero?: CmsMedia;
  aboutus?: any;
  /** PDF (or single image) shown as the flip book */
  menu?: {
    url: string;
    filename: string;
  };
  /** Optional page images, used instead of `menu` when present */
  menuPages?: Array<{
    image?: {
      url: string;
      filename: string;
    };
    id?: string;
  }>;
  /** The menu as plain text ("## Section", "Name | description | price"), shown under the flip book */
  menuText?: string | null;
  /** English guide and FAQ at the bottom of the home page (CMS tab "Guide & FAQ") */
  guide?: GuideContent | null;
  /** A small shop at the same address, with one page on the branch site (CMS tab "Shop downstairs") */
  shop?: TenantShop | null;
  /** The branch page in Vietnamese at /vi (CMS tab "Vietnamese page") */
  vi?: (GuideContent & {
    enabled?: boolean | null;
    metaTitle?: string | null;
    metaDescription?: string | null;
    bookLabel?: string | null;
    menuLabel?: string | null;
    switchLabel?: string | null;
    englishLabel?: string | null;
  }) | null;
  /** Lucky wheel slices, in order */
  spinWheelPrizes?: Array<{ label: string; id?: string }>;
  /** "What's new" slides: a poster, a title and text, or any of them */
  newMenu?: Array<{
    src?: {
      url: string;
      filename: string;
    } | null;
    title?: string | null;
    text?: CmsRichText;
    id?: string;
  }>;
  logo?: {
    url: string;
  };
  address?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
  phone?: string;
  email?: string;
  facebook?: string;
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  threads?: string;
  topbarNotification?: {
    enabled?: boolean;
    message?: string;
    messageVi?: string;
  };
  mainColor?: string;
  /** "open" | "temporarily-closed" (REST) / "temporarily_closed" (GraphQL) */
  status?: string;
  /** Free text from the CMS, e.g. "15:00–22:00" */
  openingHours?: string;
  /** Saturday and Sunday, when different from `openingHours` */
  weekendHours?: string | null;
  meta?: {
    title?: string;
    description?: string;
    image?: {
      url: string;
      filename?: string;
    };
    /** Search title/description per page (SEO tab → Other pages); empty = default */
    pages?: Partial<
      Record<"menu" | "reservation" | "about" | "contact" | "gallery", { title?: string | null; description?: string | null } | null>
    > | null;
  };
}

/** Search-friendly text blocks written in the CMS (guide sections and questions) */
export interface GuideContent {
  label?: string | null;
  title?: string | null;
  intro?: CmsRichText;
  sections?: Array<{
    heading?: string | null;
    body?: CmsRichText;
    linkLabel?: string | null;
    linkHref?: string | null;
    id?: string | null;
  }> | null;
  faqTitle?: string | null;
  faq?: Array<{ question?: string | null; answer?: CmsRichText; id?: string | null }> | null;
}

export interface HomeInformation {
  name?: string;
  logo?: {
    url: string;
  } | null;
  CatchPhrase1: string;
  CatchPhrase2: string;
  quote_s_: Array<{ quote: string; id: string }>;
  BackgroundImage_forMobile_?: {
    url: string;
  } | null;
}

interface TenantsResponse {
  Tenants: {
    docs: Tenant[];
    totalDocs: number;
    limit: number;
  };
}

interface TenantResponse {
  Tenants: {
    docs: Tenant[];
  };
}

interface HomeInformationResponse {
  HomeInformation: HomeInformation;
}


interface CustomerResponse {
  Customers: {
    docs: Array<{
      id: string;
      customerName: string;
      customerPhone: string;
    }>;
  };
}

/**
 * QUERIES
 */

const GET_TENANTS = `
  query getTenants($limit: Int = 100) {
    Tenants(limit: $limit) {
      docs {
        id
        name
        domain
        shop {
          enabled
          name
          slug
          kind
          kindVi
          hours
          hoursVi
          instagram
          threads
          logo {
            url
            alt
          }
          topbar {
            enabled
            message
            messageVi
          }
        }
        mainColor
        status
        openingHours
        weekendHours
        photoSets {
          id
          title
          photos {
            url
            filename
            alt
            caption
            width
            height
          }
        }
        heroTitle
        heroSubtitle
        heroDescription
        shortAboutTitle
        shortAboutText
        galleryTitle
        galleryText
        ctaTitle
        ctaText
        aboutTitle
        aboutSubtitle
        aboutPhotos {
          url
          filename
          alt
          caption
        }
        aboutus
        aboutusHero {
          url
          filename
          alt
          caption
        }
        menu {
          url
          filename
        }
        menuPages {
          image {
            url
            filename
          }
          id
        }
        spinWheelPrizes {
          label
          id
        }
        newMenu {
          src {
            url
            filename
          }
          title
          text
          id
        }
        logo {
          url
        }
        address
        location {
          latitude
          longitude
        }
        phone
        email
        facebook
        instagram
        tiktok
        youtube
        threads
        topbarNotification {
          enabled
          message
          messageVi
        }
        meta {
          title
          description
          image {
            url
            filename
          }
        }
      }
    }
  }
`;

const GET_TENANT = `
  query getTenant($domain: String) {
    Tenants(where: { domain: { equals: $domain } }) {
      docs {
        id
        name
        domain
        shop {
          enabled
          name
          slug
          kind
          kindVi
          hours
          hoursVi
          instagram
          threads
          logo {
            url
            alt
          }
          topbar {
            enabled
            message
            messageVi
          }
        }
        mainColor
        status
        openingHours
        weekendHours
        photoSets {
          id
          title
          photos {
            url
            filename
            alt
            caption
            width
            height
          }
        }
        heroTitle
        heroSubtitle
        heroDescription
        shortAboutTitle
        shortAboutText
        galleryTitle
        galleryText
        ctaTitle
        ctaText
        aboutTitle
        aboutSubtitle
        aboutPhotos {
          url
          filename
          alt
          caption
        }
        aboutus
        aboutusHero {
          url
          filename
          alt
          caption
        }
        menu {
          url
          filename
        }
        menuPages {
          image {
            url
            filename
          }
          id
        }
        spinWheelPrizes {
          label
          id
        }
        newMenu {
          src {
            url
            filename
          }
          title
          text
          id
        }
        logo {
          url
        }
        address
        location {
          latitude
          longitude
        }
        phone
        email
        facebook
        instagram
        tiktok
        youtube
        threads
        topbarNotification {
          enabled
          message
          messageVi
        }
        vi {
          enabled
          switchLabel
        }
        meta {
          title
          description
          image {
            url
            filename
          }
        }
      }
    }
  }
`;

const GET_HOME_INFORMATION = `
  query getHomeInformation {
    HomeInformation {
      name
      logo {
        url
      }
      CatchPhrase1
      CatchPhrase2
      quote_s_ {
        quote
        id
      }
      BackgroundImage_forMobile_ {
        url
      }
    }
  }
`;


const GET_CUSTOMER = `
  query getCustomer($customerPhone: String) {
    Customers(where: { customerPhone: { equals: $customerPhone } }) {
      docs {
        id
        customerName
        customerPhone
      }
    }
  }
`;

/**
 * MUTATIONS
 */

const CREATE_CUSTOMER = `
  mutation CreateCustomer($customerName: String!, $customerPhone: String!) {
    createCustomer(
      data: { customerName: $customerName, customerPhone: $customerPhone }
    ) {
      id
      customerName
      customerPhone
    }
  }
`;

const CREATE_RESERVATION = `
  mutation CreateReservation(
    $customer: String!
    $reservationDateTime: String!
    $numberOfGuests: Float!
    $specialRequests: String
    $branch: String!
    $status: Reservation_status_MutationInput!
  ) {
    createReservation(
      data: {
        customer: $customer
        reservationDateTime: $reservationDateTime
        numberOfGuests: $numberOfGuests
        specialRequests: $specialRequests
        branch: $branch
        status: $status
        __CONSENT__
      }
    ) {
      id
      reservationDateTime
      numberOfGuests
      letterCode
    }
  }
`;

const CREATE_CONTACT_MESSAGE = `
  mutation CreateContactMessage(
    $customer: String!
    $message: String
    $branch: String!
    $status: ContactMessage_status_MutationInput!
  ) {
    createContactMessage(
      data: {
        customer: $customer
        message: $message
        branch: $branch
        status: $status
        __CONSENT__
      }
    ) {
      id
      customer {
        id
        customerName
        customerPhone
      }
      message
      branch {
        id
        name
      }
      status
    }
  }
`;

/**
 * Query Functions
 */

/**
 * Fetch all tenants from the API
 * @param limit - Maximum number of tenants to fetch
 * @returns Promise with tenants data
 */
export const fetchTenants = async (limit = 100) => {
  const data = await gqlFetch<TenantsResponse>(GET_TENANTS, { limit });
  if (data?.Tenants?.docs?.length) return data.Tenants.docs;

  const restData = await restFetch<TenantsResponse["Tenants"]>(
    `/api/tenants?depth=2&limit=${limit}`,
  );
  return restData?.docs || [];
};

/**
 * Fetch a single tenant by slug
 * @param slug - The tenant slug
 * @returns Promise with tenant data
 */
export const fetchTenantBySlug = async (slug: string) => {
  const data = await gqlFetch<TenantResponse>(GET_TENANT, { domain: slug });
  if (data?.Tenants?.docs?.[0]) return data.Tenants.docs[0];

  const restData = await restFetch<TenantResponse["Tenants"]>(
    `/api/tenants?where[domain][equals]=${encodeURIComponent(slug)}&depth=2&limit=1`,
  );
  return restData?.docs?.[0] || null;
};

/**
 * Fetch home information global settings
 * @returns Promise with home information data
 */
export const fetchHomeInformation = async () => {
  const data = await gqlFetch<HomeInformationResponse>(GET_HOME_INFORMATION);
  return data?.HomeInformation ?? null;
};


/** Flip book source for a branch: page images if uploaded, otherwise the menu file */
export const getMenuSource = (tenant?: Pick<Tenant, "menu" | "menuPages"> | null) => {
  const pages = (tenant?.menuPages ?? [])
    .map((p) => p.image)
    .filter((img): img is NonNullable<typeof img> => Boolean(img?.url));
  return { file: pages[0] ?? tenant?.menu ?? null, pages };
};

/**
 * Days a branch takes no bookings from the website (CMS: Days without bookings, under
 * Reservations). Dates are ISO strings; the form reads them as days in Vietnam time.
 */
export type ClosedDay = {
  from: string;
  to?: string | null;
  reason?: string | null;
  /** Only these hours of the day are locked; see fetchFullTimes */
  startTime?: string | null;
  endTime?: string | null;
};

const GET_CLOSED_DAYS = `
  query getClosedDays($branch: JSON) {
    ClosedDays(where: { branch: { equals: $branch } }, limit: 200, sort: "from") {
      docs {
        from
        to
        reason
        startTime
        endTime
      }
    }
  }
`;

export const fetchClosedDays = async (branchId: string): Promise<ClosedDay[]> => {
  const data = await gqlFetch<{ ClosedDays?: { docs: ClosedDay[] } }>(GET_CLOSED_DAYS, { branch: branchId });
  if (data?.ClosedDays?.docs) return data.ClosedDays.docs;
  const rest = await restFetch<{ docs: ClosedDay[] }>(
    `/api/closed-days?where[branch][equals]=${encodeURIComponent(branchId)}&limit=200&depth=0&sort=from`,
  );
  return rest?.docs ?? [];
};

/** Arrival times with no free table, per day ("YYYY-MM-DD"), as ranges in minutes of the day, both ends included */
export type FullTimes = Record<string, [number, number][]>;

/** Always asked fresh: a table may have gone a moment ago. Null when it can't be read; the CMS still checks on sending. */
export const fetchFullTimes = async (branchId: string, guests: number, from: string): Promise<FullTimes | null> => {
  try {
    const query = new URLSearchParams({ branch: branchId, guests: String(guests), from, days: "92" });
    const res = await fetch(`${REST_PROXY_PREFIX}/reservations/availability?${query}`, { cache: "no-store" });
    if (!res.ok) return null;
    return ((await res.json()) as { days?: FullTimes }).days ?? null;
  } catch {
    return null;
  }
};

/* END OF QUERIES */

/**
 * Mutation Functions
 */

/**
 * Get customer by phone number
 * @param phone - Customer phone number
 * @returns Promise with customer data or null
 */
export const getCustomerByPhone = async (phone: string) => {
  const data = await gqlFetch<CustomerResponse>(GET_CUSTOMER, {
    customerPhone: phone,
  });
  return data?.Customers?.docs?.[0] || null;
};

/**
 * Create a new customer
 * @param name - Customer name
 * @param phone - Customer phone
 * @returns Promise with created customer data
 */
export const createCustomer = async (name: string, phone: string) => {
  const data = await gqlMutate<{
    createCustomer: { id: string; customerName: string; customerPhone: string };
  }>(CREATE_CUSTOMER, {
    customerName: name,
    customerPhone: phone,
  });
  return data?.createCustomer;
};

/**
 * Create a new reservation
 * @param customerId - Customer ID (from Customers collection)
 * @param reservationDateTime - ISO date-time string
 * @param numberOfGuests - Number of guests
 * @param specialRequests - Special requests/notes
 * @param branchId - Branch/Tenant ID
 * @returns Promise with created reservation data
 */
/** Whether the guest sent the form under the consent line (app/(main)/privacy/ConsentLine), and in which language */
export interface FormConsent {
  dataProcessing: boolean;
  language: "en" | "vi";
}

/** The consent as a GraphQL object literal: a boolean and a fixed language, so nothing typed by the guest goes in */
const consentLiteral = (c: FormConsent) =>
  `consent: { dataProcessing: ${c.dataProcessing === true}, language: "${c.language === "vi" ? "vi" : "en"}" }`;

export const createReservation = async (
  customerId: string,
  reservationDateTime: string,
  numberOfGuests: number,
  specialRequests: string | undefined,
  branchId: string,
  consent: FormConsent,
) => {
  return gqlMutate<{ createReservation: { id: string; letterCode?: string | null } }>(CREATE_RESERVATION.replace("__CONSENT__", consentLiteral(consent)), {
    customer: customerId,
    reservationDateTime,
    numberOfGuests,
    specialRequests,
    branch: branchId,
    status: "Pending",
  });
};

/**
 * Create a new contact message
 * @param customerId - Customer ID (from Customers collection)
 * @param message - Message content
 * @param branchId - Branch/Tenant ID
 * @returns Promise with created contact message data
 */
export const createContactMessage = async (
  customerId: string,
  message: string | undefined,
  branchId: string,
  consent: FormConsent,
) => {
  return gqlMutate(CREATE_CONTACT_MESSAGE.replace("__CONSENT__", consentLiteral(consent)), {
    customer: customerId,
    message: message || "",
    branch: branchId,
    status: "Pending",
  });
};

/**
 * Record a spin of the lucky wheel. Only the wheel page does this, signed in
 * as the staff member running it; the CMS checks the prize is on the wheel.
 */
export const recordSpin = async (token: string, reward: string, branchId: string) => {
  const res = await fetch(`${API_URL}/api/spin-history/record`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `JWT ${token}` },
    body: JSON.stringify({ branch: branchId, reward }),
  });
  if (!res.ok) throw new Error(`Could not record the spin (${res.status})`);
};

/* END OF MUTATIONS */

/** The shop downstairs (The Butter Club at Red Bistro): app/utils/shop.ts */
export interface TenantShop {
  enabled?: boolean | null;
  name?: string | null;
  slug?: string | null;
  kind?: string | null;
  kindVi?: string | null;
  intro?: CmsRichText;
  introVi?: CmsRichText;
  hours?: string | null;
  hoursVi?: string | null;
  logo?: CmsMedia | null;
  /** The shop's own announcement bar, on its page instead of the branch's */
  topbar?: { enabled?: boolean | null; message?: string | null; messageVi?: string | null } | null;
  photos?: CmsMedia[] | null;
  threads?: string | null;
  instagram?: string | null;
  noNews?: string | null;
  noNewsVi?: string | null;
  /** The kinds of bakes the shop makes (CMS "Our bakes"), in its order; "today" ticks the ones on today */
  bakes?:
    | { id?: string; nameVi?: string | null; name?: string | null; price?: string | null; noteVi?: string | null; note?: string | null; photos?: (CmsMedia | string)[] | null; today?: boolean | null }[]
    | null;
  /** When the "today" ticks were last changed: they count only on that day (Saigon) */
  todayDate?: string | null;
  metaTitle?: string | null;
  metaTitleVi?: string | null;
  metaDescription?: string | null;
  metaDescriptionVi?: string | null;
}
