import { firestore } from "@/firebase/FirebaseConfig";
import { Collections } from "@/firebase/CollecionNames";
import { collection, getDocs, Timestamp } from "firebase/firestore";
import { Services } from "@/interfaces/Services";

// ── Types ────────────────────────────────────────────────────────────────────

export type MetricsDateRange = "7d" | "30d" | "90d" | "all";

/**
 * Test/internal accounts whose service requests are excluded from metrics.
 */
export const EXCLUDED_TEST_EMAILS = new Set<string>([
  "fabianromcla1304@gmail.com",
  "fabian@caredriver.app",
  "test@caredriver.app",
  "test1@caredriver.app",
  "correoejemplo12353@gmail.com",
]);

function normalizeEmail(email: unknown): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function isDevTagged(d: Record<string, unknown>): boolean {
  const envVal =
    typeof d.environment === "string"
      ? d.environment.trim().toLowerCase()
      : typeof d.env === "string"
        ? d.env.trim().toLowerCase()
        : "";
  return (
    envVal === "dev" ||
    d.dev === true ||
    d.isDev === true ||
    d.isDevMock === true
  );
}

export interface RawDriverService {
  id: string;
  userId?: string;
  serviceUserId?: string;
  location?: string;
  isImmediate?: boolean;
  isRequestActive?: boolean;
  accepted?: boolean;
  started?: boolean;
  finished?: boolean;
  canceled?: boolean;
  canceledBy?: "requestUser" | "serviceUser" | "auto" | string;
  quickAssign?: boolean;
  serviceUserOnTheWay?: boolean;
  serviceUserArrived?: boolean;
  priceAmount: number;
  paymentMethod: string;
  createdAtMs: number | null;
  acceptedAtMs: number | null;
  startedAtMs: number | null;
  finishedAtMs: number | null;
  canceledAtMs: number | null;
}

export interface RawDriverProposal {
  id: string;
  serviceId?: string;
  userServiceId?: string;
  offeredAmount: number;
  arrivedAt: number;
  canceled: boolean;
  rejected: boolean;
  createdAtMs: number | null;
}

export interface RawDriverRequest {
  id: string;
  userId?: string;
  newFullName?: string;
  location?: string;
  active: boolean;
  aproved: boolean;
  reviewedCount: number;
  lastReviewDateMs: number | null;
}

export interface RawUserRecord {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: string;
  location: string;
  services: string[];
  deleted: boolean;
  disable: boolean;
  hasFcmTokens: boolean;
  fcmTokenCount: number;
  notificationsEnabled: boolean;
  hasAvailability: boolean;
  createdAtMs: number | null;
  lastKnownLocationUpdatedAtMs: number | null;
  lastRequestDateMs: number | null;
  lastCompletedServiceDateMs: number | null;
  balanceAmount: number;
  promoBalanceAmount: number;
}

export interface RawTermsAcceptance {
  id: string;
  uid: string;
  acceptedAtMs: number | null;
  termsVersion?: string;
}

export interface RawNotificationPool {
  id: string;
  locationId: string;
  service: string;
  tokenCount: number;
  updatedAtMs: number | null;
}

export interface RawMetricsDataset {
  fetchedAtMs: number;
  driverServices: RawDriverService[];
  driverProposals: RawDriverProposal[];
  driverRequests: RawDriverRequest[];
  users: RawUserRecord[];
  termsAcceptances: RawTermsAcceptance[];
  notifications: RawNotificationPool[];
  availableLocations: string[];
  excludedServicesCount: number;
  excludedByTestEmailCount: number;
  excludedByDevTagCount: number;
}

export interface ServiceStatusBucket {
  key: string;
  label: string;
  count: number;
  color: string;
}

export interface TimelinePoint {
  dateKey: string;
  label: string;
  total: number;
  finished: number;
  accepted: number;
  canceled: number;
  revenue: number;
  avgTicket: number;
}

export interface UserGrowthPoint {
  dateKey: string;
  label: string;
  newUsers: number;
  appEntries: number;
}

export interface PriceBucketPoint {
  range: string;
  count: number;
}

export interface CityBreakdownPoint {
  city: string;
  requests: number;
  finished: number;
  canceled: number;
  users: number;
  drivers: number;
  driverApplications: number;
  revenue: number;
}

export interface ConnectedDriverRow {
  id: string;
  fullName: string;
  location: string;
  phone: string;
  status: "online" | "recent" | "today" | "week" | "older";
  lastSeenMs: number;
  hasFcm: boolean;
  hasAvailability: boolean;
  proposalsSent: number;
  completedTrips: number;
}

export interface DriverMetricsComputed {
  // Core service counts
  totalRequests: number;
  immediateRequests: number;
  scheduledRequests: number;
  quickAssignRequests: number;
  quickAssignRate: number;

  // All statuses
  statusFinished: number;
  statusInProgress: number;
  statusAcceptedEnRoute: number;
  statusPendingActive: number;
  statusCanceledByUser: number;
  statusCanceledByDriver: number;
  statusCanceledAuto: number;
  statusCanceledOther: number;
  totalCanceled: number;
  totalAcceptedEver: number;
  completionRate: number;
  acceptanceRate: number;
  cancellationRate: number;
  statusBreakdown: ServiceStatusBucket[];

  // Tickets & Revenue
  ticketCount: number;
  totalRevenueBs: number;
  avgTicketBs: number;
  medianTicketBs: number;
  minTicketBs: number;
  maxTicketBs: number;
  estimatedCommissionBs: number;
  avgRequestedPriceBs: number;
  priceDistribution: PriceBucketPoint[];

  // Proposals
  totalProposals: number;
  uniqueProposingDrivers: number;
  avgProposalsPerRequest: number;
  avgProposalPriceBs: number;
  avgArrivalMinutes: number;
  proposalsRejected: number;
  proposalsCanceled: number;

  // Driver applications (driver-requests)
  driverAppsTotal: number;
  driverAppsPending: number;
  driverAppsApproved: number;
  driverAppsRejected: number;
  driverAppsApprovalRate: number;

  // Users & App engagement
  totalUsers: number;
  newUsersInRange: number;
  usersEnteredAppFcm: number;
  usersNotificationsEnabled: number;
  termsAcceptancesTotal: number;
  uniqueUsersAcceptedTerms: number;
  uniqueUsersAcceptedTermsInRange: number;
  uniqueRequestersInRange: number;
  appEntryRate: number;

  // Drivers & Connectivity
  approvedDriversTotal: number;
  activeDriversNotDisabled: number;
  driverPushTokensSubscribed: number;
  driversWithAvailability: number;
  driversEverConnectedGps: number;
  driversConnected30d: number;
  driversConnected7d: number;
  driversConnected24h: number;
  driversConnectedRecent30m: number;
  driversOnlineNow5m: number;
  uniqueDriversCompletedInRange: number;
  connectivityFunnel: { stage: string; count: number; color: string }[];
  recentConnectedDrivers: ConnectedDriverRow[];

  // Time series & breakdowns
  serviceTimeline: TimelinePoint[];
  userGrowthTimeline: UserGrowthPoint[];
  cityBreakdown: CityBreakdownPoint[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function toMillis(val: unknown): number | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toMillis();
  if (
    typeof val === "object" &&
    val !== null &&
    "toMillis" in val &&
    typeof (val as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (
    typeof val === "object" &&
    val !== null &&
    "seconds" in val &&
    typeof (val as { seconds?: unknown }).seconds === "number"
  ) {
    return (val as { seconds: number }).seconds * 1000;
  }
  if (typeof val === "number" && !isNaN(val)) return val;
  if (typeof val === "string") {
    const parsed = Date.parse(val);
    return isNaN(parsed) ? null : parsed;
  }
  return null;
}

function safeNumber(val: unknown): number {
  const n = Number(val);
  return typeof n === "number" && !isNaN(n) && isFinite(n) ? n : 0;
}

function formatShortCity(loc: string | undefined): string {
  if (!loc) return "Sin ciudad";
  return loc.replace(/,\s*Bolivia$/i, "").trim() || "Sin ciudad";
}

function getBucketKey(
  ms: number,
  granularity: "day" | "week" | "month",
): { key: string; label: string } {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  if (granularity === "month") {
    const months = [
      "Ene",
      "Feb",
      "Mar",
      "Abr",
      "May",
      "Jun",
      "Jul",
      "Ago",
      "Sep",
      "Oct",
      "Nov",
      "Dic",
    ];
    return {
      key: `${y}-${m}`,
      label: `${months[d.getMonth()]} ${String(y).slice(2)}`,
    };
  }

  if (granularity === "week") {
    const temp = new Date(d);
    const diff = temp.getDay() === 0 ? -6 : 1 - temp.getDay();
    temp.setDate(temp.getDate() + diff);
    const wy = temp.getFullYear();
    const wm = String(temp.getMonth() + 1).padStart(2, "0");
    const wd = String(temp.getDate()).padStart(2, "0");
    return { key: `${wy}-${wm}-${wd}`, label: `${wd}/${wm}` };
  }

  return { key: `${y}-${m}-${day}`, label: `${day}/${m}` };
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

// ── Live Firestore Fetcher ───────────────────────────────────────────────────

export async function fetchAllDriverMetricsRaw(): Promise<RawMetricsDataset> {
  const [
    servicesSnap,
    proposalsSnap,
    driverReqSnap,
    usersSnap,
    termsSnap,
    notifSnap,
  ] = await Promise.all([
    getDocs(collection(firestore, Collections.DriverServices)),
    getDocs(collection(firestore, Collections.ProposalsDriver)),
    getDocs(collection(firestore, Collections.DriverRequests)),
    getDocs(collection(firestore, Collections.Users)),
    getDocs(collection(firestore, Collections.TermsAcceptances)),
    getDocs(collection(firestore, Collections.Notifications)),
  ]);

  const locationSet = new Set<string>();

  // Parse users first so we can map excluded test emails -> userIds reliably
  const excludedTestUserIds = new Set<string>();
  const users: RawUserRecord[] = usersSnap.docs.map((docSnap) => {
    const d = docSnap.data();
    const loc =
      typeof d.location === "string" && d.location.trim()
        ? d.location.trim()
        : "";
    if (loc) locationSet.add(loc);
    const emailNorm = normalizeEmail(d.email);
    if (emailNorm && EXCLUDED_TEST_EMAILS.has(emailNorm)) {
      excludedTestUserIds.add(docSnap.id);
      if (typeof d.id === "string" && d.id) excludedTestUserIds.add(d.id);
    }
    const fcmTokens = Array.isArray(d.fcmTokens)
      ? d.fcmTokens.filter(Boolean)
      : [];
    const services = Array.isArray(d.services) ? d.services : [];
    const phone = d.phoneNumber?.number
      ? `${d.phoneNumber.countryCode ?? "+591"} ${d.phoneNumber.number}`
      : "";
    return {
      id: docSnap.id,
      fullName:
        typeof d.fullName === "string" && d.fullName.trim()
          ? d.fullName
          : "Sin nombre",
      email: typeof d.email === "string" ? d.email : undefined,
      phone,
      role: typeof d.role === "string" ? d.role : "User",
      location: loc,
      services,
      deleted: Boolean(d.deleted),
      disable: Boolean(d.disable),
      hasFcmTokens: fcmTokens.length > 0,
      fcmTokenCount: fcmTokens.length,
      notificationsEnabled: Boolean(d.notificationsEnabled),
      hasAvailability: Boolean(d.availability?.weeklySchedule),
      createdAtMs: toMillis(d.createdAt),
      lastKnownLocationUpdatedAtMs: toMillis(d.lastKnownLocation?.updatedAt),
      lastRequestDateMs: toMillis(d.lastRequestDate),
      lastCompletedServiceDateMs: toMillis(d.lastCompletedServiceDate),
      balanceAmount: safeNumber(d.balance?.amount),
      promoBalanceAmount: safeNumber(d.balanceWithExpiration?.balance?.amount),
    };
  });

  // Filter out services requested by test emails or tagged with dev environment
  const excludedServiceIds = new Set<string>();
  let excludedByTestEmailCount = 0;
  let excludedByDevTagCount = 0;
  const driverServices: RawDriverService[] = [];

  for (const docSnap of servicesSnap.docs) {
    const d = docSnap.data();
    const requesterUid =
      typeof d.userId === "string" ? d.userId : d.requestUserData?.userId;
    const requesterEmail = normalizeEmail(d.requestUserData?.email);

    const isDev = isDevTagged(d);
    const isTestRequester =
      (requesterEmail && EXCLUDED_TEST_EMAILS.has(requesterEmail)) ||
      (typeof requesterUid === "string" && excludedTestUserIds.has(requesterUid));

    if (isDev || isTestRequester) {
      excludedServiceIds.add(docSnap.id);
      if (isDev) excludedByDevTagCount++;
      if (isTestRequester) excludedByTestEmailCount++;
      continue;
    }

    const loc =
      typeof d.location === "string" && d.location.trim()
        ? d.location.trim()
        : "";
    if (loc) locationSet.add(loc);
    driverServices.push({
      id: docSnap.id,
      userId: requesterUid,
      serviceUserId:
        typeof d.serviceUserId === "string" ? d.serviceUserId : "",
      location: loc,
      isImmediate: d.isImmediate !== false,
      isRequestActive: Boolean(d.isRequestActive),
      accepted: Boolean(d.accepted),
      started: Boolean(d.started),
      finished: Boolean(d.finished),
      canceled: Boolean(d.canceled),
      canceledBy: typeof d.canceledBy === "string" ? d.canceledBy : undefined,
      quickAssign: Boolean(d.quickAssign),
      serviceUserOnTheWay: Boolean(d.serviceUserOnTheWay),
      serviceUserArrived: Boolean(d.serviceUserArrived),
      priceAmount: safeNumber(d.price?.amount),
      paymentMethod:
        typeof d.price?.method === "string" ? d.price.method : "cash",
      createdAtMs: toMillis(d.createdAt),
      acceptedAtMs: toMillis(d.acceptedAt),
      startedAtMs: toMillis(d.startedAt),
      finishedAtMs: toMillis(d.finishedAt),
      canceledAtMs: toMillis(d.canceledAt),
    });
  }

  // Exclude proposals linked to excluded services or tagged with dev
  const driverProposals: RawDriverProposal[] = [];
  for (const docSnap of proposalsSnap.docs) {
    const d = docSnap.data();
    const serviceId = typeof d.serviceId === "string" ? d.serviceId : undefined;
    if (isDevTagged(d) || (serviceId && excludedServiceIds.has(serviceId))) {
      continue;
    }
    driverProposals.push({
      id: docSnap.id,
      serviceId,
      userServiceId:
        typeof d.userServiceId === "string" ? d.userServiceId : undefined,
      offeredAmount: safeNumber(d.offeredPrice?.amount ?? d.offeredPrice),
      arrivedAt: safeNumber(d.arrivedAt),
      canceled: Boolean(d.canceled),
      rejected: Boolean(d.rejected),
      createdAtMs: toMillis(d.createdAt) ?? toMillis(d.dateTime),
    });
  }

  // Exclude dev-tagged driver applications
  const driverRequests: RawDriverRequest[] = [];
  for (const docSnap of driverReqSnap.docs) {
    const d = docSnap.data();
    if (isDevTagged(d)) continue;
    const loc =
      typeof d.location === "string" && d.location.trim()
        ? d.location.trim()
        : "";
    if (loc) locationSet.add(loc);
    const history = Array.isArray(d.reviewedByHistory)
      ? d.reviewedByHistory
      : [];
    let lastReviewDateMs: number | null = null;
    for (const item of history) {
      const ms = toMillis(item?.dateTime ?? item?.date);
      if (ms && (!lastReviewDateMs || ms > lastReviewDateMs)) {
        lastReviewDateMs = ms;
      }
    }
    driverRequests.push({
      id: docSnap.id,
      userId: typeof d.userId === "string" ? d.userId : undefined,
      newFullName:
        typeof d.newFullName === "string" ? d.newFullName : undefined,
      location: loc,
      active: Boolean(d.active),
      aproved: Boolean(d.aproved),
      reviewedCount: history.length,
      lastReviewDateMs,
    });
  }

  const termsAcceptances: RawTermsAcceptance[] = termsSnap.docs.map(
    (docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        uid: typeof d.uid === "string" ? d.uid : "",
        acceptedAtMs: toMillis(d.acceptedAt),
        termsVersion:
          typeof d.termsVersion === "string" ? d.termsVersion : undefined,
      };
    },
  );

  const notifications: RawNotificationPool[] = notifSnap.docs.map((docSnap) => {
    const d = docSnap.data();
    const tokens = Array.isArray(d.fcmTokens)
      ? d.fcmTokens.filter(Boolean)
      : [];
    return {
      id: docSnap.id,
      locationId: typeof d.locationId === "string" ? d.locationId : "",
      service: typeof d.service === "string" ? d.service : "",
      tokenCount: tokens.length,
      updatedAtMs: toMillis(d.updatedAt),
    };
  });

  return {
    fetchedAtMs: Date.now(),
    driverServices,
    driverProposals,
    driverRequests,
    users,
    termsAcceptances,
    notifications,
    availableLocations: Array.from(locationSet).sort((a, b) =>
      a.localeCompare(b),
    ),
    excludedServicesCount: excludedServiceIds.size,
    excludedByTestEmailCount,
    excludedByDevTagCount,
  };
}

// ── Computation Engine ───────────────────────────────────────────────────────

export function computeDriverMetrics(
  raw: RawMetricsDataset,
  dateRange: MetricsDateRange,
  locationFilter: string, // "all" or exact location string
): DriverMetricsComputed {
  const now = raw.fetchedAtMs;
  const rangeMsMap: Record<MetricsDateRange, number | null> = {
    "7d": 7 * 24 * 60 * 60 * 1000,
    "30d": 30 * 24 * 60 * 60 * 1000,
    "90d": 90 * 24 * 60 * 60 * 1000,
    all: null,
  };
  const cutoffMs = rangeMsMap[dateRange] ? now - rangeMsMap[dateRange]! : null;
  const inRange = (ms: number | null) =>
    cutoffMs === null ? true : ms !== null && ms >= cutoffMs;
  const matchesLocation = (loc?: string) =>
    locationFilter === "all" ? true : (loc ?? "") === locationFilter;

  // 1. Filter services
  const services = raw.driverServices.filter(
    (s) => matchesLocation(s.location) && inRange(s.createdAtMs),
  );
  const serviceIdSet = new Set(services.map((s) => s.id));

  // 2. Filter proposals matching filtered services (or within range if all locations)
  const proposals = raw.driverProposals.filter((p) => {
    if (locationFilter !== "all") {
      return p.serviceId ? serviceIdSet.has(p.serviceId) : false;
    }
    return inRange(p.createdAtMs);
  });

  // 3. Filter driver requests by location
  const driverRequests = raw.driverRequests.filter((r) =>
    matchesLocation(r.location),
  );

  // 4. Filter users (non-deleted) by location
  const activeUsers = raw.users.filter(
    (u) => !u.deleted && matchesLocation(u.location),
  );
  const userIdsInLocation = new Set(activeUsers.map((u) => u.id));
  const newUsersInRange = activeUsers.filter((u) =>
    inRange(u.createdAtMs),
  ).length;

  // 5. Status classification (mutually exclusive)
  let statusFinished = 0;
  let statusInProgress = 0;
  let statusAcceptedEnRoute = 0;
  let statusPendingActive = 0;
  let statusCanceledByUser = 0;
  let statusCanceledByDriver = 0;
  let statusCanceledAuto = 0;
  let statusCanceledOther = 0;

  let immediateRequests = 0;
  let scheduledRequests = 0;
  let quickAssignRequests = 0;
  let totalAcceptedEver = 0;

  const finishedTicketPrices: number[] = [];
  const allRequestedPrices: number[] = [];
  const uniqueRequesters = new Set<string>();
  const uniqueDriversCompleted = new Set<string>();
  const completedCountByDriver = new Map<string, number>();

  for (const s of services) {
    if (s.userId) uniqueRequesters.add(s.userId);
    if (s.isImmediate) immediateRequests++;
    else scheduledRequests++;
    if (s.quickAssign) quickAssignRequests++;
    if (s.accepted || s.acceptedAtMs !== null) totalAcceptedEver++;
    if (s.priceAmount > 0) allRequestedPrices.push(s.priceAmount);

    if (s.finished) {
      statusFinished++;
      if (s.priceAmount > 0) finishedTicketPrices.push(s.priceAmount);
      if (s.serviceUserId) {
        uniqueDriversCompleted.add(s.serviceUserId);
        completedCountByDriver.set(
          s.serviceUserId,
          (completedCountByDriver.get(s.serviceUserId) ?? 0) + 1,
        );
      }
    } else if (s.canceled) {
      if (s.canceledBy === "requestUser") statusCanceledByUser++;
      else if (s.canceledBy === "serviceUser") statusCanceledByDriver++;
      else if (s.canceledBy === "auto") statusCanceledAuto++;
      else statusCanceledOther++;
    } else if (s.started) {
      statusInProgress++;
    } else if (s.accepted) {
      statusAcceptedEnRoute++;
    } else {
      statusPendingActive++;
    }
  }

  const totalRequests = services.length;
  const totalCanceled =
    statusCanceledByUser +
    statusCanceledByDriver +
    statusCanceledAuto +
    statusCanceledOther;

  const statusBreakdown: ServiceStatusBucket[] = [
    {
      key: "finished",
      label: "Finalizados",
      count: statusFinished,
      color: "#07e580",
    },
    {
      key: "in_progress",
      label: "En curso",
      count: statusInProgress,
      color: "#0ea5e9",
    },
    {
      key: "accepted",
      label: "Aceptados / En camino",
      count: statusAcceptedEnRoute,
      color: "#6366f1",
    },
    {
      key: "pending",
      label: "Activos buscando",
      count: statusPendingActive,
      color: "#f59e0b",
    },
    {
      key: "canceled_user",
      label: "Cancelados por cliente",
      count: statusCanceledByUser,
      color: "#f97316",
    },
    {
      key: "canceled_driver",
      label: "Cancelados por conductor",
      count: statusCanceledByDriver,
      color: "#ef4444",
    },
    {
      key: "canceled_auto",
      label: "Auto-cancelados (tiempo)",
      count: statusCanceledAuto,
      color: "#94a3b8",
    },
  ];
  if (statusCanceledOther > 0) {
    statusBreakdown.push({
      key: "canceled_other",
      label: "Cancelados (otros)",
      count: statusCanceledOther,
      color: "#cbd5e1",
    });
  }

  // 6. Ticket stats
  const ticketCount = finishedTicketPrices.length;
  const totalRevenueBs = finishedTicketPrices.reduce((acc, v) => acc + v, 0);
  const avgTicketBs = ticketCount > 0 ? totalRevenueBs / ticketCount : 0;
  const medianTicketBs = computeMedian(finishedTicketPrices);
  const minTicketBs = ticketCount > 0 ? Math.min(...finishedTicketPrices) : 0;
  const maxTicketBs = ticketCount > 0 ? Math.max(...finishedTicketPrices) : 0;
  // Average commission across Cochabamba (14%) and Santa Cruz (13%) -> ~13.5% estimate
  const commissionRate =
    locationFilter === "Santa Cruz, Bolivia"
      ? 0.13
      : locationFilter === "Cochabamba, Bolivia" ||
          locationFilter === "La Paz, Bolivia"
        ? 0.14
        : 0.135;
  const estimatedCommissionBs = totalRevenueBs * commissionRate;
  const avgRequestedPriceBs =
    allRequestedPrices.length > 0
      ? allRequestedPrices.reduce((a, b) => a + b, 0) /
        allRequestedPrices.length
      : 0;

  const priceBuckets = [
    { range: "< 30 Bs", min: 0, max: 30, count: 0 },
    { range: "30 - 50 Bs", min: 30, max: 50, count: 0 },
    { range: "50 - 80 Bs", min: 50, max: 80, count: 0 },
    { range: "80 - 120 Bs", min: 80, max: 120, count: 0 },
    { range: "> 120 Bs", min: 120, max: Infinity, count: 0 },
  ];
  for (const p of finishedTicketPrices) {
    const b = priceBuckets.find((bk) => p >= bk.min && p < bk.max);
    if (b) b.count++;
  }

  // 7. Proposals stats
  const uniqueProposingDriversSet = new Set<string>();
  const proposalsCountByDriver = new Map<string, number>();
  let proposalPriceSum = 0;
  let proposalPriceCount = 0;
  let arrivalSum = 0;
  let arrivalCount = 0;
  let proposalsRejected = 0;
  let proposalsCanceled = 0;

  for (const p of proposals) {
    if (p.userServiceId) {
      uniqueProposingDriversSet.add(p.userServiceId);
      proposalsCountByDriver.set(
        p.userServiceId,
        (proposalsCountByDriver.get(p.userServiceId) ?? 0) + 1,
      );
    }
    if (p.offeredAmount > 0) {
      proposalPriceSum += p.offeredAmount;
      proposalPriceCount++;
    }
    if (p.arrivedAt > 0 && p.arrivedAt < 180) {
      arrivalSum += p.arrivedAt;
      arrivalCount++;
    }
    if (p.rejected) proposalsRejected++;
    if (p.canceled) proposalsCanceled++;
  }

  // 8. Driver applications
  const driverAppsPending = driverRequests.filter((r) => r.active).length;
  const driverAppsApproved = driverRequests.filter(
    (r) => !r.active && r.aproved,
  ).length;
  const driverAppsRejected = driverRequests.filter(
    (r) => !r.active && !r.aproved,
  ).length;
  const reviewedApps = driverAppsApproved + driverAppsRejected;
  const driverAppsApprovalRate =
    reviewedApps > 0 ? (driverAppsApproved / reviewedApps) * 100 : 0;

  // 9. Users & app entries
  const usersEnteredAppFcm = activeUsers.filter((u) => u.hasFcmTokens).length;
  const usersNotificationsEnabled = activeUsers.filter(
    (u) => u.notificationsEnabled,
  ).length;
  const termsFiltered = raw.termsAcceptances.filter((t) =>
    locationFilter === "all" ? true : userIdsInLocation.has(t.uid),
  );
  const uniqueTermsAll = new Set(
    termsFiltered.map((t) => t.uid).filter(Boolean),
  );
  const uniqueTermsInRange = new Set(
    termsFiltered
      .filter((t) => inRange(t.acceptedAtMs))
      .map((t) => t.uid)
      .filter(Boolean),
  );

  // 10. Drivers & Connectivity
  const approvedDrivers = activeUsers.filter((u) =>
    u.services.includes(Services.Driver),
  );
  const activeDriversNotDisabled = approvedDrivers.filter((u) => !u.disable);

  const MIN_5 = 5 * 60 * 1000;
  const MIN_30 = 30 * 60 * 1000;
  const H_24 = 24 * 60 * 60 * 1000;
  const D_7 = 7 * H_24;
  const D_30 = 30 * H_24;

  let driversWithAvailability = 0;
  let driversEverConnectedGps = 0;
  let driversConnected30d = 0;
  let driversConnected7d = 0;
  let driversConnected24h = 0;
  let driversConnectedRecent30m = 0;
  let driversOnlineNow5m = 0;

  const connectedRows: ConnectedDriverRow[] = [];

  for (const d of approvedDrivers) {
    if (d.hasAvailability) driversWithAvailability++;
    if (d.lastKnownLocationUpdatedAtMs !== null) {
      driversEverConnectedGps++;
      const age = now - d.lastKnownLocationUpdatedAtMs;
      let status: ConnectedDriverRow["status"] = "older";
      if (age <= MIN_5) {
        driversOnlineNow5m++;
        driversConnectedRecent30m++;
        driversConnected24h++;
        driversConnected7d++;
        driversConnected30d++;
        status = "online";
      } else if (age <= MIN_30) {
        driversConnectedRecent30m++;
        driversConnected24h++;
        driversConnected7d++;
        driversConnected30d++;
        status = "recent";
      } else if (age <= H_24) {
        driversConnected24h++;
        driversConnected7d++;
        driversConnected30d++;
        status = "today";
      } else if (age <= D_7) {
        driversConnected7d++;
        driversConnected30d++;
        status = "week";
      } else if (age <= D_30) {
        driversConnected30d++;
        status = "older";
      }

      connectedRows.push({
        id: d.id,
        fullName: d.fullName,
        location: formatShortCity(d.location),
        phone: d.phone || "-",
        status,
        lastSeenMs: d.lastKnownLocationUpdatedAtMs,
        hasFcm: d.hasFcmTokens,
        hasAvailability: d.hasAvailability,
        proposalsSent: proposalsCountByDriver.get(d.id) ?? 0,
        completedTrips: completedCountByDriver.get(d.id) ?? 0,
      });
    }
  }

  connectedRows.sort((a, b) => b.lastSeenMs - a.lastSeenMs);

  // Driver push notification tokens in `notifications` collection
  const driverPushTokensSubscribed = raw.notifications
    .filter((n) => n.service.toLowerCase().includes("conductor"))
    .reduce((acc, n) => acc + n.tokenCount, 0);

  const connectivityFunnel = [
    { stage: "Aprobados", count: approvedDrivers.length, color: "#043c40" },
    {
      stage: "Habilitados",
      count: activeDriversNotDisabled.length,
      color: "#0d5c63",
    },
    { stage: "Con horario", count: driversWithAvailability, color: "#0ea5e9" },
    {
      stage: "Conectados (GPS)",
      count: driversEverConnectedGps,
      color: "#6366f1",
    },
    { stage: "Últimos 30d", count: driversConnected30d, color: "#8b5cf6" },
    { stage: "Últimos 7d", count: driversConnected7d, color: "#f59e0b" },
    { stage: "Últimas 24h", count: driversConnected24h, color: "#10b981" },
    { stage: "Online (<5m)", count: driversOnlineNow5m, color: "#07e580" },
  ];

  // 11. Time series (granularity adapts to selected dateRange)
  const granularity: "day" | "week" | "month" =
    dateRange === "7d" || dateRange === "30d"
      ? "day"
      : dateRange === "90d"
        ? "week"
        : "month";

  const serviceTimelineMap = new Map<
    string,
    {
      dateKey: string;
      label: string;
      total: number;
      finished: number;
      accepted: number;
      canceled: number;
      revenue: number;
      finishedWithPrice: number;
    }
  >();

  for (const s of services) {
    if (!s.createdAtMs) continue;
    const { key, label } = getBucketKey(s.createdAtMs, granularity);
    if (!serviceTimelineMap.has(key)) {
      serviceTimelineMap.set(key, {
        dateKey: key,
        label,
        total: 0,
        finished: 0,
        accepted: 0,
        canceled: 0,
        revenue: 0,
        finishedWithPrice: 0,
      });
    }
    const bucket = serviceTimelineMap.get(key)!;
    bucket.total++;
    if (s.finished) {
      bucket.finished++;
      if (s.priceAmount > 0) {
        bucket.revenue += s.priceAmount;
        bucket.finishedWithPrice++;
      }
    }
    if (s.accepted || s.acceptedAtMs !== null) bucket.accepted++;
    if (s.canceled) bucket.canceled++;
  }

  const serviceTimeline: TimelinePoint[] = Array.from(
    serviceTimelineMap.values(),
  )
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((b) => ({
      dateKey: b.dateKey,
      label: b.label,
      total: b.total,
      finished: b.finished,
      accepted: b.accepted,
      canceled: b.canceled,
      revenue: Math.round(b.revenue),
      avgTicket:
        b.finishedWithPrice > 0
          ? Number((b.revenue / b.finishedWithPrice).toFixed(1))
          : 0,
    }));

  // User growth vs App entries timeline
  const userTimelineMap = new Map<string, UserGrowthPoint>();
  for (const u of activeUsers) {
    if (!u.createdAtMs || !inRange(u.createdAtMs)) continue;
    const { key, label } = getBucketKey(u.createdAtMs, granularity);
    if (!userTimelineMap.has(key)) {
      userTimelineMap.set(key, {
        dateKey: key,
        label,
        newUsers: 0,
        appEntries: 0,
      });
    }
    userTimelineMap.get(key)!.newUsers++;
  }
  for (const t of termsFiltered) {
    if (!t.acceptedAtMs || !inRange(t.acceptedAtMs)) continue;
    const { key, label } = getBucketKey(t.acceptedAtMs, granularity);
    if (!userTimelineMap.has(key)) {
      userTimelineMap.set(key, {
        dateKey: key,
        label,
        newUsers: 0,
        appEntries: 0,
      });
    }
    userTimelineMap.get(key)!.appEntries++;
  }
  const userGrowthTimeline = Array.from(userTimelineMap.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey),
  );

  // 12. City breakdown (always across all cities in selected dateRange so comparison works)
  const cityMap = new Map<string, CityBreakdownPoint>();
  const ensureCity = (rawLoc?: string) => {
    const city = formatShortCity(rawLoc);
    if (!cityMap.has(city)) {
      cityMap.set(city, {
        city,
        requests: 0,
        finished: 0,
        canceled: 0,
        users: 0,
        drivers: 0,
        driverApplications: 0,
        revenue: 0,
      });
    }
    return cityMap.get(city)!;
  };

  for (const s of raw.driverServices) {
    if (!inRange(s.createdAtMs)) continue;
    const c = ensureCity(s.location);
    c.requests++;
    if (s.finished) {
      c.finished++;
      c.revenue += s.priceAmount;
    }
    if (s.canceled) c.canceled++;
  }
  for (const u of raw.users) {
    if (u.deleted) continue;
    const c = ensureCity(u.location);
    c.users++;
    if (u.services.includes(Services.Driver)) c.drivers++;
  }
  for (const r of raw.driverRequests) {
    const c = ensureCity(r.location);
    c.driverApplications++;
  }

  const cityBreakdown = Array.from(cityMap.values())
    .filter((c) => c.requests > 0 || c.users >= 5 || c.driverApplications > 0)
    .sort((a, b) => b.requests - a.requests || b.users - a.users);

  return {
    totalRequests,
    immediateRequests,
    scheduledRequests,
    quickAssignRequests,
    quickAssignRate:
      totalRequests > 0 ? (quickAssignRequests / totalRequests) * 100 : 0,

    statusFinished,
    statusInProgress,
    statusAcceptedEnRoute,
    statusPendingActive,
    statusCanceledByUser,
    statusCanceledByDriver,
    statusCanceledAuto,
    statusCanceledOther,
    totalCanceled,
    totalAcceptedEver,
    completionRate:
      totalRequests > 0 ? (statusFinished / totalRequests) * 100 : 0,
    acceptanceRate:
      totalRequests > 0 ? (totalAcceptedEver / totalRequests) * 100 : 0,
    cancellationRate:
      totalRequests > 0 ? (totalCanceled / totalRequests) * 100 : 0,
    statusBreakdown,

    ticketCount,
    totalRevenueBs: Math.round(totalRevenueBs),
    avgTicketBs: Number(avgTicketBs.toFixed(2)),
    medianTicketBs: Number(medianTicketBs.toFixed(2)),
    minTicketBs,
    maxTicketBs,
    estimatedCommissionBs: Number(estimatedCommissionBs.toFixed(2)),
    avgRequestedPriceBs: Number(avgRequestedPriceBs.toFixed(2)),
    priceDistribution: priceBuckets.map((b) => ({
      range: b.range,
      count: b.count,
    })),

    totalProposals: proposals.length,
    uniqueProposingDrivers: uniqueProposingDriversSet.size,
    avgProposalsPerRequest:
      totalRequests > 0
        ? Number((proposals.length / totalRequests).toFixed(2))
        : 0,
    avgProposalPriceBs:
      proposalPriceCount > 0
        ? Number((proposalPriceSum / proposalPriceCount).toFixed(2))
        : 0,
    avgArrivalMinutes:
      arrivalCount > 0 ? Number((arrivalSum / arrivalCount).toFixed(1)) : 0,
    proposalsRejected,
    proposalsCanceled,

    driverAppsTotal: driverRequests.length,
    driverAppsPending,
    driverAppsApproved,
    driverAppsRejected,
    driverAppsApprovalRate: Number(driverAppsApprovalRate.toFixed(1)),

    totalUsers: activeUsers.length,
    newUsersInRange,
    usersEnteredAppFcm,
    usersNotificationsEnabled,
    termsAcceptancesTotal: termsFiltered.length,
    uniqueUsersAcceptedTerms: uniqueTermsAll.size,
    uniqueUsersAcceptedTermsInRange: uniqueTermsInRange.size,
    uniqueRequestersInRange: uniqueRequesters.size,
    appEntryRate:
      activeUsers.length > 0
        ? Number(((usersEnteredAppFcm / activeUsers.length) * 100).toFixed(1))
        : 0,

    approvedDriversTotal: approvedDrivers.length,
    activeDriversNotDisabled: activeDriversNotDisabled.length,
    driverPushTokensSubscribed,
    driversWithAvailability,
    driversEverConnectedGps,
    driversConnected30d,
    driversConnected7d,
    driversConnected24h,
    driversConnectedRecent30m,
    driversOnlineNow5m,
    uniqueDriversCompletedInRange: uniqueDriversCompleted.size,
    connectivityFunnel,
    recentConnectedDrivers: connectedRows.slice(0, 15),

    serviceTimeline,
    userGrowthTimeline,
    cityBreakdown,
  };
}
