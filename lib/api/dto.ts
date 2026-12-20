import { z } from "zod";

const positiveInt = z.number().int().positive();
const nullableUrl = z.url().nullable();
const apiDateTime = z.iso.datetime({ local: true, offset: true });
const timestamps = {
  id: positiveInt,
  createdAt: apiDateTime,
  updatedAt: apiDateTime,
};

export const authProviderSchema = z.enum(["google", "kakao"]);
export const genderSchema = z.enum(["male", "female", "other", "unknown"]);
export const usernameSchema = z.string().trim().regex(/^[A-Za-z0-9_]{4,20}$/).toLowerCase();
const loginIdentifierSchema = z.string().trim().toLowerCase().min(1).max(254);
export const usernameAvailabilitySchema = z.strictObject({
  username: usernameSchema,
  available: z.boolean(),
});
const phoneNumberSchema = z.string().trim().regex(/^01[016789]-?\d{3,4}-?\d{4}$/);
const optionalAddressText = (max: number) => z.string().trim().max(max).transform((value) => value || null).nullable().optional();
const addressInputFields = {
  postalCode: z.string().trim().regex(/^(?:[0-9]{5})?$/).transform((value) => value || null).nullable().optional(),
  address: optionalAddressText(500),
  addressDetail: optionalAddressText(200),
};
export const activityCategorySchema = z.enum(["sports", "event", "festival", "tour"]);
export const courseThemeSchema = z.enum(["healing", "thrill", "photo_spot", "stamp"]);
export const submissionStatusSchema = z.enum(["pending", "approved", "rejected"]);

export const signupRequestSchema = z.strictObject({
  ...addressInputFields,
  username: usernameSchema,
  email: z.email(),
  password: z.string().min(8).max(128),
  birthDate: z.iso.date().nullable().optional(),
  gender: genderSchema.nullable().optional(),
  nickname: z.string().trim().min(2).max(30),
  phoneNumber: phoneNumberSchema,
  agreeTerms: z.literal(true),
  agreePrivacy: z.literal(true),
  agreeMarketingEmail: z.boolean().default(false),
  agreeMarketingSns: z.boolean().default(false),
});
export const loginRequestSchema = z.union([
  z.strictObject({ identifier: loginIdentifierSchema, password: z.string().min(1).max(128) }),
  z.strictObject({ email: z.email(), password: z.string().min(1).max(128) }),
]);
export const oauthLoginRequestSchema = z.strictObject({
  code: z.string().min(1),
  redirectUri: z.url(),
  state: z.string().min(1),
});
export const authUserSchema = z.strictObject({
  username: z.string().nullable().optional(),
  postalCode: z.string().nullable().default(null),
  address: z.string().nullable().default(null),
  addressDetail: z.string().nullable().default(null),
  id: positiveInt,
  email: z.email(),
  nickname: z.string().nullable().default(null),
  phoneNumber: z.string().nullable().default(null),
  profileImageUrl: z.string().nullable().default(null),
  birthDate: z.string().nullable().default(null),
  gender: genderSchema.nullable().default(null),
  onboardingRequired: z.boolean().default(true),
  marketingEmailAgreed: z.boolean().default(false),
  marketingSnsAgreed: z.boolean().default(false),
});
export const accountEmailInfoSchema = z.strictObject({
  userId: positiveInt,
  accountEmail: z.email(),
  kakaoEmail: z.email().nullable(),
  kakaoLinked: z.boolean(),
});
export type AccountEmailInfo = z.infer<typeof accountEmailInfoSchema>;

export const authResponseSchema = z.strictObject({
  accessToken: z.string(),
  tokenType: z.string().default("Bearer"),
  expiresIn: positiveInt,
  user: authUserSchema,
});
export const oauthAuthorizeResponseSchema = z.strictObject({
  provider: authProviderSchema,
  authorizationUrl: z.url(),
});
export const profileUpdateSchema = z.strictObject({
  ...addressInputFields,
  username: usernameSchema.optional(),
  nickname: z.string().min(2).max(30).nullable().optional(),
  phoneNumber: phoneNumberSchema.nullable().optional(),
  profileImageKey: z.string().max(500).nullable().optional(),
  birthDate: z.iso.date().nullable().optional(),
  gender: genderSchema.nullable().optional(),
  agreeTerms: z.literal(true).optional(),
  agreePrivacy: z.literal(true).optional(),
  agreeMarketingEmail: z.boolean().optional(),
  agreeMarketingSns: z.boolean().optional(),
});
export const profileUploadRequestSchema = z.strictObject({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  contentLength: positiveInt.optional(),
});
export const profileUploadResponseSchema = z.strictObject({
  uploadUrl: z.url(),
  method: z.enum(["POST", "PUT"]).default("POST"),
  fields: z.record(z.string(), z.string()),
  headers: z.record(z.string(), z.string()).default({}),
  objectKey: z.string(),
  expiresIn: positiveInt,
});
export const accountReminderSchema = z.strictObject({ email: z.email() });
export const passwordResetRequestSchema = z.strictObject({
  username: loginIdentifierSchema,
  email: z.string().trim().toLowerCase().pipe(z.email()),
});
export const passwordResetConfirmSchema = z.strictObject({
  ...passwordResetRequestSchema.shape,
  code: z.string().regex(/^\d{6}$/),
  newPassword: z.string().min(8).max(128),
});
export const passwordVerifySchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
});
export const passwordChangeSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});
export const messageResponseSchema = z.strictObject({ message: z.string() });

export const badgeInputSchema = z.strictObject({
  image_url: nullableUrl.optional(),
  description: z.string().min(1).nullable().optional(),
});
export const badgeResponseSchema = z.object({
  ...timestamps,
  imageUrl: z.string().nullable(),
  description: z.string().nullable(),
});

const activityFields = {
  representative_image_url: nullableUrl.optional(),
  sport_name: z.string().max(100).nullable().optional(),
  region: z.string().max(100).nullable().optional(),
  sigun: z.string().max(100).nullable().optional(),
  place_name: z.string().max(255).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  source: z.string().max(50).nullable().optional(),
  external_id: z.string().max(100).nullable().optional(),
  summary: z.string().nullable().optional(),
  address: z.string().max(500).nullable().optional(),
  source_url: nullableUrl.optional(),
  starts_at: apiDateTime.nullable().optional(),
  ends_at: apiDateTime.nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  last_synced_at: apiDateTime.nullable().optional(),
  is_active: z.boolean().optional(),
};
export const activityCreateSchema = z.strictObject({
  category: activityCategorySchema,
  ...activityFields,
});
export const activityPatchSchema = z.strictObject({
  category: activityCategorySchema.nullable().optional(),
  ...activityFields,
});
export const activityResponseSchema = z.object({
  ...timestamps,
  category: activityCategorySchema,
  representativeImageUrl: z.string().nullable(),
  sportName: z.string().nullable(),
  region: z.string().nullable(),
  sigun: z.string().nullable().optional(),
  placeName: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  source: z.string().nullable().optional(),
  externalId: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  sourceUrl: z.string().nullable().optional(),
  startsAt: apiDateTime.nullable().optional(),
  endsAt: apiDateTime.nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  lastSyncedAt: apiDateTime.nullable().optional(),
  isActive: z.boolean().default(true),
});

export const activityExploreResponseSchema = activityResponseSchema.extend({
  themes: z.array(z.string()),
  hasMission: z.boolean(),
});

const courseFields = {
  category: activityCategorySchema.optional(),
  sport_name: z.string().max(100).nullable().optional(),
  recommended_companion: z.string().max(100).nullable().optional(),
  representative_image_url: nullableUrl.optional(),
  estimated_duration_minutes: positiveInt.nullable().optional(),
  title: z.string().max(255).nullable().optional(),
  description: z.string().nullable().optional(),
  participation_period: z.string().max(255).nullable().optional(),
  proof_instructions: z.string().nullable().optional(),
  photo_prompt: z.string().nullable().optional(),
  reward_description: z.string().nullable().optional(),
  steps: z.array(z.string()).nullable().optional(),
  official_url: nullableUrl.optional(),
  official_label: z.string().max(100).nullable().optional(),
  is_published: z.boolean().optional(),
  is_closed: z.boolean().optional(),
};
export const courseCreateSchema = z.strictObject({ ...courseFields, theme: courseThemeSchema });
export const coursePatchSchema = z.strictObject({
  ...courseFields,
  theme: courseThemeSchema.nullable().optional(),
});
export const courseResponseSchema = z.object({
  ...timestamps,
  category: activityCategorySchema,
  sportName: z.string().nullable(),
  recommendedCompanion: z.string().nullable(),
  representativeImageUrl: z.string().nullable(),
  estimatedDurationMinutes: z.number().int().nullable(),
  theme: courseThemeSchema,
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  participationPeriod: z.string().nullable().optional(),
  proofInstructions: z.string().nullable().optional(),
  photoPrompt: z.string().nullable().optional(),
  rewardDescription: z.string().nullable().optional(),
  steps: z.array(z.string()).nullable().optional(),
  officialUrl: z.string().nullable().optional(),
  officialLabel: z.string().nullable().optional(),
  isPublished: z.boolean().default(false),
  isClosed: z.boolean().default(false),
});

// Optional organizer-verified information in activity.metadata; old API rows stay valid.
export const eventParticipationSchema = z.object({
  mode: z.enum(["registration", "onsite", "spectator"]),
  status: z.enum(["open", "closed", "check"]),
  verifiedAt: z.iso.date(),
  opensAt: z.iso.datetime({ offset: true }).optional(),
  closesAt: z.iso.datetime({ offset: true }).optional(),
  onsiteAvailable: z.boolean().optional(),
  firstCome: z.boolean().optional(),
  programs: z.string().trim().min(1).optional(),
  eligibility: z.string().trim().min(1).optional(),
  fee: z.string().trim().min(1).optional(),
  registrationGuide: z.string().trim().min(1).optional(),
  note: z.string().trim().min(1).optional(),
  evidenceUrls: z.array(z.url()).optional(),
});
export type EventParticipation = z.infer<typeof eventParticipationSchema>;

export const courseItineraryStopSchema = z.object({
  position: z.number().int().nonnegative(),
  stampId: positiveInt,
  activityId: positiveInt,
  category: activityCategorySchema,
  placeName: z.string().nullable(),
  sportName: z.string().nullable(),
  address: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  estimatedMinutes: positiveInt,
});
export const courseItineraryResponseSchema = z.object({
  id: positiveInt,
  title: z.string().nullable(),
  description: z.string().nullable(),
  category: activityCategorySchema,
  sportName: z.string().nullable(),
  theme: courseThemeSchema,
  recommendedCompanion: z.string().nullable(),
  estimatedDurationMinutes: z.number().int().nonnegative(),
  stops: z.array(courseItineraryStopSchema),
});

export const passportInputSchema = z.strictObject({ user_id: positiveInt });
export const passportResponseSchema = z.object({ ...timestamps, userId: positiveInt });

export const stampbookStatusSchema = z.enum(["collected", "available", "locked"]);
export const stampbookFilterSchema = z.enum(["all", "collected", "available", "locked"]);
export const stampbookResponseSchema = z.strictObject({
  summary: z.strictObject({
    total: z.number().int().nonnegative(),
    collected: z.number().int().nonnegative(),
    available: z.number().int().nonnegative(),
    locked: z.number().int().nonnegative(),
  }),
  page: positiveInt,
  size: positiveInt,
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  items: z.array(z.strictObject({
    catalogId: positiveInt,
    stampId: positiveInt.nullable(),
    regionKo: z.string(),
    regionEn: z.string(),
    sportKo: z.string(),
    sportEn: z.string(),
    color: z.string(),
    imageUrl: z.string().nullable(),
    status: stampbookStatusSchema,
    collectedAt: apiDateTime.nullable(),
    courses: z.array(z.strictObject({ id: positiveInt, title: z.string().nullable() })),
  })),
});

export const collectedBadgeCreateSchema = z.strictObject({ passport_id: positiveInt, badge_id: positiveInt });
export const collectedBadgePatchSchema = z.strictObject({
  passport_id: positiveInt.nullable().optional(),
  badge_id: positiveInt.nullable().optional(),
});
export const collectedBadgeResponseSchema = z.object({
  id: positiveInt,
  passportId: positiveInt,
  badgeId: positiveInt,
  collectedAt: apiDateTime,
});

export const collectedStampCreateSchema = z.strictObject({ passport_id: positiveInt, stamp_id: positiveInt });
export const collectedStampPatchSchema = z.strictObject({
  passport_id: positiveInt.nullable().optional(),
  stamp_id: positiveInt.nullable().optional(),
});
export const collectedStampResponseSchema = z.object({
  id: positiveInt,
  passportId: positiveInt,
  stampId: positiveInt,
  collectedAt: apiDateTime,
});

export const sportsExploreQuerySchema = z.strictObject({
  region: z.string().max(100).optional(),
  sigun: z.string().max(100).optional(),
  sport: z.string().max(100).optional(),
  theme: z.string().max(30).optional(),
  mission: z.boolean().optional(),
  page: positiveInt.default(1),
  size: positiveInt.max(100).default(20),
});
export const eventsExploreQuerySchema = sportsExploreQuerySchema.omit({ sport: true, theme: true }).extend({
  sportsOnly: z.boolean().optional(),
});
export const weatherQuerySchema = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export const weatherResponseSchema = z.strictObject({
  source: z.enum(["kma", "open_meteo"]).default("kma"),
  forecastAt: apiDateTime,
  temperatureC: z.number().nullable(),
  precipitationProbability: z.number().int().nullable(),
  sky: z.string().nullable(),
  precipitationType: z.string().nullable(),
});
export const openMeteoResponseSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    relative_humidity_2m: z.number(),
    weather_code: z.number().int(),
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number().int()),
    temperature_2m_max: z.array(z.number()),
    temperature_2m_min: z.array(z.number()),
  }),
});

export const courseRecommendationRequestSchema = z.strictObject({
  theme: courseThemeSchema,
  region: z.string().min(1).max(100),
  sigun: z.string().max(100).nullable().optional(),
  sport: z.string().max(100).nullable().optional(),
  availableMinutes: positiveInt.max(1440),
});
export const recommendedStopSchema = z.strictObject({
  activityId: z.number().int(),
  placeName: z.string().nullable(),
  address: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  representativeImageUrl: z.string().nullable(),
  reason: z.string(),
  estimatedMinutes: positiveInt,
  role: z.enum(["activity", "meal", "sightseeing", "rest"]).optional(),
});
export const recommendedLegSchema = z.strictObject({
  fromActivityId: z.number().int(),
  toActivityId: z.number().int(),
  distanceKm: z.number().nonnegative(),
  travelMinutes: z.number().int().nonnegative(),
});
export const courseRecommendationResponseSchema = z.strictObject({
  title: z.string().min(1),
  description: z.string().min(1),
  activityMinutes: z.number().int().nonnegative(),
  travelMinutes: z.number().int().nonnegative(),
  totalEstimatedMinutes: z.number().int().nonnegative(),
  stops: z.array(recommendedStopSchema),
  legs: z.array(recommendedLegSchema),
  usedAi: z.boolean(),
  matchScore: z.number().int().min(0).max(100),
});

export const missionProgressSchema = z.strictObject({
  courseId: positiveInt,
  title: z.string().nullable(),
  theme: z.string(),
  totalStamps: z.number().int().nonnegative(),
  collectedStamps: z.number().int().nonnegative(),
  completed: z.boolean(),
});

export const stampSubmissionCreateSchema = z.strictObject({
  passport_id: positiveInt.optional(),
  stamp_id: positiveInt,
  object_key: z.string().min(1).max(500),
  extra_object_keys: z.array(z.string().min(1).max(500)).max(4).optional(),
  share_to_feed: z.boolean().optional(),
  feed_caption: z.string().max(300).nullable().optional(),
});
export const uploadUrlRequestSchema = z.strictObject({
  passport_id: positiveInt.optional(),
  stamp_id: positiveInt,
  content_type: z.string().min(1),
  contentLength: positiveInt.optional(),
});
export const uploadUrlResponseSchema = z.strictObject({
  uploadUrl: z.string(),
  method: z.enum(["POST", "PUT"]).default("POST"),
  fields: z.record(z.string(), z.string()),
  headers: z.record(z.string(), z.string()).default({}),
  objectKey: z.string(),
  expiresIn: z.number().int(),
});
export const stampSubmissionResponseSchema = z.object({
  feedDeletedAt: apiDateTime.nullable().default(null),
  authorName: z.string().default("참여자"),
  proofInstructions: z.string().nullable().default(null),
  ...timestamps,
  passportId: z.number().int(),
  stampId: z.number().int(),
  objectKey: z.string(),
  status: submissionStatusSchema,
  reviewerId: z.number().int().nullable(),
  reviewedAt: apiDateTime.nullable(),
  rejectionReason: z.string().nullable(),
  proofUrl: z.string().nullable().optional(),
  proofUrls: z.array(z.string()).max(5).optional(),
  shareToFeed: z.boolean().default(false),
  feedCaption: z.string().nullable().default(null),
  activity: z.object({
    id: positiveInt,
    category: activityCategorySchema,
    placeName: z.string().nullable(),
    sportName: z.string().nullable(),
    sigun: z.string().nullable(),
    representativeImageUrl: z.string().nullable(),
    address: z.string().nullable(),
    startsAt: apiDateTime.nullable(),
    endsAt: apiDateTime.nullable(),
  }).nullable().default(null),
  courseTitle: z.string().nullable().default(null),
  stampName: z.string().nullable().default(null),
  submittedAt: apiDateTime.nullable().default(null),
});

export const meBadgeResponseSchema = z.object({
  id: positiveInt,
  badgeId: positiveInt,
  ruleKey: z.string().nullable(),
  imageUrl: z.string().nullable(),
  description: z.string().nullable(),
  collectedAt: apiDateTime,
});
export const savedActivityResponseSchema = z.object({
  id: positiveInt,
  activityId: positiveInt,
  createdAt: apiDateTime,
  activity: activityResponseSchema,
});
export const activityHistoryStatusSchema = z.enum(["pending", "approved", "rejected", "collected"]);
export const activityHistoryResponseSchema = z.object({
  id: positiveInt,
  type: z.enum(["submission", "stamp", "saved"]),
  status: activityHistoryStatusSchema,
  activityId: positiveInt,
  courseId: positiveInt.nullable(),
  submissionId: positiveInt.nullable(),
  title: z.string().nullable(),
  placeName: z.string().nullable(),
  sigun: z.string().nullable(),
  imageUrl: z.string().nullable(),
  occurredAt: apiDateTime,
  rejectionReason: z.string().nullable(),
});
export const rewardMilestoneSchema = z.enum(["badge_6", "badge_12"]);
export const teeSizeSchema = z.enum(["S", "M", "L", "XL", "2XL"]);
export const teeClaimStatusSchema = z.enum(["requested", "preparing", "shipped", "completed"]);
export const teeClaimCreateSchema = z.strictObject({
  size: teeSizeSchema,
  recipientName: z.string().trim().min(1).max(100),
  phoneNumber: z.string().trim().transform(value => value.replace(/[\s()-]/g, "")).pipe(z.string().regex(/^0[0-9]{8,10}$/)),
  postalCode: z.string().trim().regex(/^[0-9]{5}$/),
  address: z.string().trim().min(5).max(500),
  addressDetail: z.string().trim().max(200).default(""),
  shippingConsent: z.literal(true),
});
export const teeClaimResponseSchema = z.strictObject({
  id: positiveInt, allocationNo: positiveInt, size: teeSizeSchema,
  recipientName: z.string(), phoneNumber: z.string(), postalCode: z.string(),
  address: z.string(), addressDetail: z.string(), status: teeClaimStatusSchema,
  requestedAt: apiDateTime, fulfilledAt: apiDateTime.nullable(),
});
export const teeRewardResponseSchema = z.strictObject({
  requiredStamps: positiveInt, collectedStamps: z.number().int().nonnegative(),
  quantity: positiveInt, remaining: z.number().int().nonnegative(),
  isOpen: z.boolean(), eligible: z.boolean(), canManage: z.boolean(),
  claim: teeClaimResponseSchema.nullable(),
});
export type TeeClaimCreate = z.input<typeof teeClaimCreateSchema>;
export type TeeClaimResponse = z.infer<typeof teeClaimResponseSchema>;
export type TeeRewardResponse = z.infer<typeof teeRewardResponseSchema>;
export type TeeClaimStatus = z.infer<typeof teeClaimStatusSchema>;
export const rewardClaimStatusSchema = z.enum(["eligible", "requested", "preparing", "shipped", "completed"]);
export const rewardClaimCreateSchema = z.strictObject({
  recipient_name: z.string().trim().min(1).max(100),
  phone_number: z.string().trim().min(7).max(30),
  address: z.string().trim().min(1).max(1000),
});
export const rewardClaimResponseSchema = z.object({
  id: positiveInt.nullable().default(null),
  userId: positiveInt,
  milestone: rewardMilestoneSchema,
  recipientName: z.string().nullable().default(null),
  phoneNumber: z.string().nullable().default(null),
  address: z.string().nullable().default(null),
  status: rewardClaimStatusSchema,
  requestedAt: apiDateTime.nullable().default(null),
  fulfilledAt: apiDateTime.nullable().default(null),
});
export const feedVisibilityUpdateSchema = z.strictObject({
  share_to_feed: z.boolean(),
  feed_caption: z.string().max(300).nullable().optional(),
});
export const communityFeedResponseSchema = z.object({
  shareToFeed: z.boolean().default(true),
  isDemo: z.boolean().default(false),
  id: positiveInt,
  proofUrl: z.string().nullable(),
  proofUrls: z.array(z.string()).max(5).optional(),
  caption: z.string().nullable(),
  authorId: positiveInt,
  authorName: z.string(),
  authorProfileImageUrl: z.string().nullable().default(null),
  placeName: z.string().nullable(),
  sigun: z.string().nullable(),
  sportName: z.string().nullable(),
  approvedAt: apiDateTime,
  likeCount: z.number().int().nonnegative().default(0),
  commentCount: z.number().int().nonnegative().default(0),
  likedByMe: z.boolean().default(false),
});
export const feedCommentCreateSchema = z.strictObject({ content: z.string().trim().min(1).max(500) });
export const communityProfileResponseSchema = z.object({
  id: positiveInt, name: z.string(), profileImageUrl: z.string().nullable(),
  followerCount: z.number().int().nonnegative(), followingCount: z.number().int().nonnegative(),
  followedByMe: z.boolean(), isOperator: z.boolean(),
});
export type CommunityProfileResponse = z.infer<typeof communityProfileResponseSchema>;
export const feedCommentResponseSchema = z.object({
  id: positiveInt,
  authorId: positiveInt,
  authorName: z.string(),
  authorProfileImageUrl: z.string().nullable().default(null),
  content: z.string(),
  createdAt: apiDateTime,
});
export const feedEngagementResponseSchema = z.object({
  likeCount: z.number().int().nonnegative(),
  likedByMe: z.boolean(),
});
export const rejectSubmissionSchema = z.strictObject({ reason: z.string().trim().min(1).max(1000) });
export const missionReviewPermissionSchema = z.object({ canReviewMissions: z.boolean() });

export type AuthProvider = z.infer<typeof authProviderSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type SignupRequest = z.infer<typeof signupRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type OAuthLoginRequest = z.infer<typeof oauthLoginRequestSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
export type ProfileUploadRequest = z.infer<typeof profileUploadRequestSchema>;
export type PasswordResetConfirm = z.infer<typeof passwordResetConfirmSchema>;
export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;
export type PasswordVerify = z.infer<typeof passwordVerifySchema>;
export type PasswordChange = z.infer<typeof passwordChangeSchema>;
export type BadgeInput = z.infer<typeof badgeInputSchema>;
export type BadgeResponse = z.infer<typeof badgeResponseSchema>;
export type ActivityCreate = z.infer<typeof activityCreateSchema>;
export type ActivityPatch = z.infer<typeof activityPatchSchema>;
export type ActivityResponse = z.infer<typeof activityResponseSchema>;
export type ActivityExploreResponse = z.infer<typeof activityExploreResponseSchema>;
export type CourseCreate = z.infer<typeof courseCreateSchema>;
export type CoursePatch = z.infer<typeof coursePatchSchema>;
export type CourseResponse = z.infer<typeof courseResponseSchema>;
export type CourseItineraryResponse = z.infer<typeof courseItineraryResponseSchema>;
export type PassportInput = z.infer<typeof passportInputSchema>;
export type PassportResponse = z.infer<typeof passportResponseSchema>;
export type StampbookFilter = z.infer<typeof stampbookFilterSchema>;
export type StampbookResponse = z.infer<typeof stampbookResponseSchema>;
export type StampbookItem = StampbookResponse["items"][number];
export type CollectedBadgeCreate = z.infer<typeof collectedBadgeCreateSchema>;
export type CollectedBadgePatch = z.infer<typeof collectedBadgePatchSchema>;
export type CollectedBadgeResponse = z.infer<typeof collectedBadgeResponseSchema>;
export type CollectedStampCreate = z.infer<typeof collectedStampCreateSchema>;
export type CollectedStampPatch = z.infer<typeof collectedStampPatchSchema>;
export type CollectedStampResponse = z.infer<typeof collectedStampResponseSchema>;
export type SportsExploreQuery = z.input<typeof sportsExploreQuerySchema>;
export type EventsExploreQuery = z.input<typeof eventsExploreQuerySchema>;
export type WeatherQuery = z.infer<typeof weatherQuerySchema>;
export type WeatherResponse = z.infer<typeof weatherResponseSchema>;
export type OpenMeteoResponse = z.infer<typeof openMeteoResponseSchema>;
export type CourseRecommendationRequest = z.infer<typeof courseRecommendationRequestSchema>;
export type CourseRecommendationResponse = z.infer<typeof courseRecommendationResponseSchema>;
export type MissionProgress = z.infer<typeof missionProgressSchema>;
export type StampSubmissionCreate = z.infer<typeof stampSubmissionCreateSchema>;
export type UploadUrlRequest = z.infer<typeof uploadUrlRequestSchema>;
export type UploadUrlResponse = z.infer<typeof uploadUrlResponseSchema>;
export type StampSubmissionResponse = z.infer<typeof stampSubmissionResponseSchema>;
export type MeBadgeResponse = z.infer<typeof meBadgeResponseSchema>;
export type SavedActivityResponse = z.infer<typeof savedActivityResponseSchema>;
export type ActivityHistoryStatus = z.infer<typeof activityHistoryStatusSchema>;
export type ActivityHistoryResponse = z.infer<typeof activityHistoryResponseSchema>;
export type RewardMilestone = z.infer<typeof rewardMilestoneSchema>;
export type RewardClaimStatus = z.infer<typeof rewardClaimStatusSchema>;
export type RewardClaimCreate = z.infer<typeof rewardClaimCreateSchema>;
export type RewardClaimResponse = z.infer<typeof rewardClaimResponseSchema>;
export type FeedVisibilityUpdate = z.infer<typeof feedVisibilityUpdateSchema>;
export type CommunityFeedResponse = z.infer<typeof communityFeedResponseSchema>;
export type FeedCommentCreate = z.infer<typeof feedCommentCreateSchema>;
export type FeedCommentResponse = z.infer<typeof feedCommentResponseSchema>;
export type FeedEngagementResponse = z.infer<typeof feedEngagementResponseSchema>;
export type SubmissionStatus = z.infer<typeof submissionStatusSchema>;
