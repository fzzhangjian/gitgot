export function getAdminEmails() {
  return (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

export function isAdminEmail(email?: string | null) {
  const adminEmails = getAdminEmails()
  if (adminEmails.length === 0) return false
  return !!email && adminEmails.includes(email.toLowerCase())
}
