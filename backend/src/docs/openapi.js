// OpenAPI document for the Express API. Paths are relative to /api/v1.
const jsonBody = (schema) => ({
  required: true,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${schema}` } } },
});

const response = (description = 'Successful response', schema = { $ref: '#/components/schemas/ApiResponse' }) => ({
  description,
  content: { 'application/json': { schema } },
});

const operation = (summary, tag, { auth = false, admin = false, body, params = [], query = [], noContent = false } = {}) => ({
  summary,
  tags: [tag],
  ...(auth || admin ? { security: [{ cookieAuth: [] }] } : {}),
  ...([...params, ...query].length ? { parameters: [...params, ...query] } : {}),
  ...(body ? { requestBody: jsonBody(body) } : {}),
  responses: {
    ...(noContent ? { 204: { description: 'No content' } } : { 200: response() }),
    ...(body ? { 201: response('Created') } : {}),
    401: response('Sign in required'),
    403: response('Not allowed'),
    404: response('Not found'),
    422: response('Validation failed'),
  },
});

const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f0-9]{24}$' } };
const pageQuery = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
];

export default {
  openapi: '3.0.3',
  info: {
    title: 'Scan Based Campus Find API',
    version: '1.0.0',
    description: 'API documentation for the campus lost and found service. Sign in through /auth/login to establish the HttpOnly session cookie before trying protected operations.',
  },
  servers: [{ url: '/api/v1', description: 'This backend' }],
  tags: [
    { name: 'Health' }, { name: 'Authentication' }, { name: 'Users' }, { name: 'Locations' },
    { name: 'Items' }, { name: 'Claims' }, { name: 'Alerts' }, { name: 'Images' }, { name: 'Admin' },
  ],
  paths: {
    '/health': { get: operation('Check API status', 'Health') },
    '/auth/register': { post: operation('Register a student account', 'Authentication', { body: 'RegisterRequest' }) },
    '/auth/login': { post: operation('Sign in and set the session cookie', 'Authentication', { body: 'LoginRequest' }) },
    '/auth/verify-email': { post: operation('Verify an email link and perform risk review', 'Authentication', { body: 'TokenRequest' }) },
    '/auth/resend-verification': { post: operation('Resend a verification email without revealing account existence', 'Authentication', { body: 'ResendVerificationRequest' }) },
    '/auth/set-password': { post: operation('Set password from an admin invite link', 'Authentication', { body: 'SetPasswordRequest' }) },
    '/auth/logout': { post: operation('Sign out and clear the session cookie', 'Authentication', { auth: true, noContent: true }) },
    '/auth/mfa/setup': { post: operation('Begin authenticator MFA enrollment', 'Authentication', { auth: true }) },
    '/auth/mfa/enable': { post: operation('Confirm authenticator MFA enrollment', 'Authentication', { auth: true, body: 'MfaCodeRequest' }) },
    '/auth/mfa/disable': { post: operation('Disable MFA after password and code verification', 'Authentication', { auth: true, body: 'MfaDisableRequest' }) },
    '/auth/mfa/recovery-codes': { post: operation('Regenerate one-use recovery codes', 'Authentication', { auth: true, body: 'MfaDisableRequest' }) },
    '/users/me': { get: operation('Get the signed-in user', 'Users', { auth: true }) },
    '/users/me/items': { get: operation('List my item reports', 'Users', { auth: true, query: pageQuery }) },
    '/users/me/claims': { get: operation('List my claims', 'Users', { auth: true, query: pageQuery }) },
    '/locations': { get: operation('List campus locations', 'Locations') },
    '/items': {
      get: operation('Search and list public item reports', 'Items', { query: [
        ...pageQuery,
        { name: 'q', in: 'query', schema: { type: 'string' } },
        { name: 'category', in: 'query', schema: { type: 'string', enum: ['ELECTRONICS', 'WALLET_BAG', 'KEYS', 'CLOTHING', 'BOOKS', 'ID_DOCUMENT', 'OTHER'] } },
        { name: 'location', in: 'query', schema: { type: 'string' } },
        { name: 'reportType', in: 'query', schema: { type: 'string', enum: ['LOST', 'FOUND'] } },
        { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
      ] }),
      post: operation('Create an item report', 'Items', { auth: true, body: 'CreateItemRequest' }),
    },
    '/items/{id}': {
      get: operation('Get an item report', 'Items', { params: [idParam] }),
      patch: operation('Edit my item report', 'Items', { auth: true, params: [idParam], body: 'UpdateItemRequest' }),
    },
    '/items/{id}/close': { post: operation('Close my item report', 'Items', { auth: true, params: [idParam] }) },
    '/items/{id}/images': {
      post: {
        summary: 'Upload images to my report (up to 3 images, 5 MB each)',
        tags: ['Images'], security: [{ cookieAuth: [] }], parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['images'],
                properties: {
                  images: { type: 'array', maxItems: 3, items: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
        },
        responses: { 201: response('Images uploaded'), 401: response('Sign in required'), 403: response('Only the report owner may upload images'), 422: response('Invalid image files') },
      },
    },
    '/items/{id}/verification-questions': { get: operation('Get verification questions for a found item', 'Items', { auth: true, params: [idParam] }) },
    '/items/{id}/claims': { post: operation('Submit a claim for a found item', 'Claims', { auth: true, params: [idParam], body: 'SubmitClaimRequest' }) },
    '/claims/{id}': { get: operation('Get a claim', 'Claims', { auth: true, params: [idParam] }) },
    '/claims/{id}/withdraw': { post: operation('Withdraw my claim', 'Claims', { auth: true, params: [idParam] }) },
    '/alerts': {
      get: operation('List my saved alerts', 'Alerts', { auth: true }),
      post: operation('Create a saved alert', 'Alerts', { auth: true, body: 'CreateAlertRequest' }),
    },
    '/alerts/{id}': { delete: operation('Delete my saved alert', 'Alerts', { auth: true, params: [idParam], noContent: true }) },
    '/images/{key}': {
      get: {
        summary: 'View an image if its visibility allows access', tags: ['Images'],
        parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f0-9-]+\\.(jpg|png|webp)$' } }],
        responses: {
          200: {
            description: 'Image bytes',
            content: {
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
              'image/webp': { schema: { type: 'string', format: 'binary' } },
            },
          },
          404: response('Image not found'),
        },
      },
    },
    '/admin/items/unlisted': { get: operation('List unlisted items', 'Admin', { admin: true, query: pageQuery }) },
    '/admin/locations': {
      get: operation('List all locations', 'Admin', { admin: true }),
      post: operation('Create a location', 'Admin', { admin: true, body: 'LocationRequest' }),
    },
    '/admin/locations/{id}': { patch: operation('Update a location', 'Admin', { admin: true, params: [idParam], body: 'LocationRequest' }) },
    '/admin/users': {
      get: operation('List and filter users, including the review queue', 'Admin', { admin: true, query: [
        ...pageQuery,
        { name: 'q', in: 'query', schema: { type: 'string', maxLength: 100 } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'PENDING_VERIFICATION', 'PENDING_REVIEW', 'ACTIVE', 'SUSPENDED', 'DELETED'] } },
        { name: 'role', in: 'query', schema: { type: 'string', enum: ['STUDENT', 'ADMIN'] } },
      ] }),
      post: operation('Create a student and email a set-password link', 'Admin', { admin: true, body: 'AdminCreateUserRequest' }),
    },
    '/admin/users/{id}/status': { patch: operation('Suspend, reactivate, or approve a user', 'Admin', { admin: true, params: [idParam], body: 'UserStatusRequest' }) },
    '/admin/users/{id}/reissue-invite': { post: operation('Reissue a student password setup invite', 'Admin', { admin: true, params: [idParam] }) },
    '/admin/users/{id}/reset-mfa': { post: operation('Reset student MFA after identity verification', 'Admin', { admin: true, params: [idParam] }) },
    '/admin/users/{id}': { delete: operation('Soft-delete and anonymize a user', 'Admin', { admin: true, params: [idParam], body: 'DeleteUserRequest' }) },
    '/admin/claims': { get: operation('List and filter claims', 'Admin', { admin: true, query: [
      ...pageQuery,
      { name: 'status', in: 'query', schema: { type: 'string', enum: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'RETURNED', 'EXPIRED'] } },
    ] }) },
    '/admin/claims/{id}': {
      get: operation('Get claim answers and item details for review', 'Admin', { admin: true, params: [idParam] }),
      patch: operation('Approve or reject a claim', 'Admin', { admin: true, params: [idParam], body: 'ReviewClaimRequest' }),
    },
    '/admin/claims/{id}/mark-returned': { post: operation('Mark an approved item as returned', 'Admin', { admin: true, params: [idParam] }) },
  },
  components: {
    securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: 'token', description: 'HttpOnly cookie set by /auth/login. Use the same backend origin so the browser sends it automatically.' } },
    schemas: {
      ApiResponse: { type: 'object', properties: { data: { oneOf: [{ type: 'object', additionalProperties: true }, { type: 'array', items: {} }, { type: 'string' }, { type: 'boolean' }, { type: 'number' }] } } },
        RegisterRequest: { type: 'object', required: ['universityEmail', 'password'], properties: { universityEmail: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 15, maxLength: 72 }, displayName: { type: 'string', maxLength: 50 } } },
        LoginRequest: { type: 'object', required: ['universityEmail', 'password'], properties: { universityEmail: { type: 'string', format: 'email' }, password: { type: 'string', maxLength: 72 }, mfaCode: { type: 'string', pattern: '^\\d{6}$' }, recoveryCode: { type: 'string', minLength: 10, maxLength: 64 } } },
        TokenRequest: { type: 'object', required: ['token'], properties: { token: { type: 'string', minLength: 43, maxLength: 43 } } },
        ResendVerificationRequest: { type: 'object', required: ['universityEmail'], properties: { universityEmail: { type: 'string', format: 'email' } } },
        SetPasswordRequest: { type: 'object', required: ['token', 'password'], properties: { token: { type: 'string', minLength: 43, maxLength: 43 }, password: { type: 'string', minLength: 15, maxLength: 72 } } },
        AdminCreateUserRequest: { type: 'object', required: ['universityEmail', 'displayName'], properties: { universityEmail: { type: 'string', format: 'email' }, displayName: { type: 'string', minLength: 1, maxLength: 50 } } },
        DeleteUserRequest: { type: 'object', required: ['reason'], properties: { reason: { type: 'string', minLength: 3, maxLength: 300 } } },
        MfaCodeRequest: { type: 'object', required: ['code'], properties: { code: { type: 'string', pattern: '^\\d{6}$' } } },
        MfaDisableRequest: { type: 'object', required: ['password', 'code'], properties: { password: { type: 'string', maxLength: 72 }, code: { type: 'string', pattern: '^\\d{6}$' } } },
      CreateItemRequest: { type: 'object', required: ['reportType', 'title', 'category', 'location', 'eventDate'], properties: { reportType: { type: 'string', enum: ['LOST', 'FOUND'] }, title: { type: 'string', minLength: 3, maxLength: 100 }, category: { type: 'string', enum: ['ELECTRONICS', 'WALLET_BAG', 'KEYS', 'CLOTHING', 'BOOKS', 'ID_DOCUMENT', 'OTHER'] }, description: { type: 'string', maxLength: 1000 }, location: { type: 'string', description: 'MongoDB ObjectId' }, eventDate: { type: 'string', format: 'date-time' }, privateDescription: { type: 'string', maxLength: 1000 }, verificationQuestions: { type: 'array', maxItems: 2, items: { type: 'string', minLength: 5, maxLength: 200 } }, identifierHint: { type: 'string', maxLength: 4 } } },
      UpdateItemRequest: { type: 'object', properties: { title: { type: 'string', minLength: 3, maxLength: 100 }, description: { type: 'string', maxLength: 1000 }, location: { type: 'string' }, eventDate: { type: 'string', format: 'date-time' } }, minProperties: 1 },
      SubmitClaimRequest: { type: 'object', required: ['answers'], properties: { answers: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'object', required: ['questionId', 'answerText'], properties: { questionId: { type: 'string' }, answerText: { type: 'string', minLength: 1, maxLength: 500 } } } } } },
      CreateAlertRequest: { type: 'object', properties: { category: { type: 'string' }, location: { type: 'string' }, keywords: { type: 'array', maxItems: 5, items: { type: 'string', minLength: 2, maxLength: 30 } } } },
      LocationRequest: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 2, maxLength: 80 }, buildingCode: { type: 'string', maxLength: 20 }, isActive: { type: 'boolean' } } },
      UserStatusRequest: { type: 'object', required: ['accountStatus'], properties: { accountStatus: { type: 'string', enum: ['ACTIVE', 'SUSPENDED'] } } },
      ReviewClaimRequest: { type: 'object', required: ['decision'], properties: { decision: { type: 'string', enum: ['APPROVED', 'REJECTED'] }, note: { type: 'string', maxLength: 500 } } },
    },
  },
};
