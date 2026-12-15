// VITE_ALLOWED_EMAIL_DOMAINS is a comma separated list, for example "example.edu,uni.edu".
// If it is empty or missing, every domain passes on the client and the server decides.
const domains = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS || '')
  .split(',')
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean)

export function isAllowedEmailDomain(email) {
  if (domains.length === 0) return true
  const domain = String(email).trim().toLowerCase().split('@')[1]
  return domains.includes(domain)
}

export const allowedDomainsText = domains.join(', ')
