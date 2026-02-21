// helper/name_extractor.js
export function extractNameFromEmail(email) {
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return "there";
  }

  let localPart = email.split("@")[0].trim();
  if (!localPart) return "there";

  // Clean the local part - replace common separators with spaces
  let cleaned = localPart
    .replace(/[._-]/g, " ")
    .replace(/[^a-zA-Z\s]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!cleaned) return "there";

  // Pattern 1: first.last (most common professional pattern)
  if (localPart.includes(".")) {
    const parts = localPart.split(".");
    if (parts.length >= 2) {
      const firstName = parts[0].trim();
      if (firstName.length > 1) {
        return (
          firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
        );
      }
    }
  }

  // Pattern 2: first_last
  if (localPart.includes("_")) {
    const parts = localPart.split("_");
    if (parts.length >= 2) {
      const firstName = parts[0].trim();
      if (firstName.length > 1) {
        return (
          firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
        );
      }
    }
  }

  // Pattern 3: first-last
  if (localPart.includes("-")) {
    const parts = localPart.split("-");
    if (parts.length >= 2) {
      const firstName = parts[0].trim();
      if (firstName.length > 1) {
        return (
          firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
        );
      }
    }
  }

  // Pattern 4: camelCase (ahmadRashid -> Ahmad)
  const camelCaseMatch = cleaned.match(/[a-z]+|[A-Z][a-z]*/g);
  if (camelCaseMatch && camelCaseMatch.length > 0) {
    const firstName = camelCaseMatch[0];
    if (firstName.length > 1) {
      return firstName.charAt(0).toUpperCase() + firstName.slice(1);
    }
  }

  // Pattern 5: Extract from numbers and letters mixed (ahmad2024 -> ahmad)
  const nameMatch = cleaned.match(/[a-z]{2,}/);
  if (nameMatch) {
    const potentialName = nameMatch[0];
    if (potentialName.length > 2) {
      // Filter out common non-name words
      const badWords = [
        "hr",
        "career",
        "careers",
        "recruiter",
        "recruitment",
        "talent",
        "hiring",
        "jobs",
        "team",
        "info",
        "admin",
        "support",
        "contact",
        "hello",
        "mail",
        "noreply",
        "cv",
        "resume",
        "apply",
        "application",
        "humanresources",
        "hrms",
        "official",
        "business",
        "work",
        "office",
        "corporate",
        "company",
        "enterprise",
        "global",
        "international",
        "dubai",
        "uae",
        "ae",
        "emirates",
        "abudhabi",
        "sharjah",
        "ajman",
      ];

      if (!badWords.includes(potentialName)) {
        return potentialName.charAt(0).toUpperCase() + potentialName.slice(1);
      }
    }
  }

  // Final attempt: split by spaces and find first valid word
  const words = cleaned.split(/\s+/).filter((word) => word.length > 1);

  const badWords = [
    "hr",
    "career",
    "careers",
    "recruiter",
    "enquiries",
    "finance",
    "recruit",
    "resume",
    "hire",
    "luxury",
    "jobs",
    "team",
    "info",
    "admin",
    "support",
    "contact",
    "hello",
    "mail",
    "noreply",
    "recruitment",
    "cv",
    "ae",
    "no",
    "reply",
    "user",
    "email",
    "contactus",
    "info",
    "hello",
    "hi",
    "test",
    "demo",
    "sample",
  ];

  const monthPatterns = [
    "january",
    "jan",
    "february",
    "feb",
    "march",
    "mar",
    "april",
    "apr",
    "may",
    "june",
    "jun",
    "july",
    "jul",
    "august",
    "aug",
    "september",
    "sep",
    "sept",
    "october",
    "oct",
    "november",
    "nov",
    "december",
    "dec",
  ];

  for (let word of words) {
    if (!word || word.length < 2) continue;
    if (badWords.includes(word)) continue;
    if (monthPatterns.includes(word)) continue;
    if (/^\d+$/.test(word)) continue; // skip pure numbers

    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  return "there";
}

// Additional helper to get full name if possible
export function extractFullNameFromEmail(email) {
  if (!email || !email.includes("@")) return null;

  let localPart = email.split("@")[0].trim();

  // first.last pattern
  if (localPart.includes(".")) {
    const parts = localPart.split(".");
    if (parts.length === 2) {
      const firstName =
        parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
      const lastName =
        parts[1].charAt(0).toUpperCase() + parts[1].slice(1).toLowerCase();
      return `${firstName} ${lastName}`;
    }
  }

  return null;
}
