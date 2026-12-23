// Existing suites keep their historical immediate-registration behavior.
// The verification suite explicitly opts in with EMAIL_VERIFICATION_REQUIRED=true.
process.env.EMAIL_VERIFICATION_REQUIRED = 'false';
process.env.EMAIL_PROVIDER = 'console';
process.env.ALLOWED_EMAIL_DOMAINS = 'example.edu';
