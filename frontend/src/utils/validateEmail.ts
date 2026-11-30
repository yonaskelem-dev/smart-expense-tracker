/**
 * Frontend email validation matching backend logic.
 * Rejects invalid syntax, unrecognized TLDs, numeric domains, and random keyboard-mash domains (e.g. uyerquriue.com).
 */

const VALID_TLDS = new Set([
  "com", "org", "net", "edu", "gov", "mil", "io", "co", "ai", "me", "app",
  "dev", "tech", "info", "biz", "us", "uk", "ca", "au", "de", "fr",
  "jp", "cn", "br", "in", "it", "es", "nl", "se", "no", "dk", "fi",
  "pl", "ru", "za", "mx", "kr", "sg", "hk", "nz", "ie", "at", "ch",
  "be", "ar", "cl", "pe", "ng", "eg", "ke", "gh", "tz", "ug", "rw",
  "et", "ae", "sa", "il", "tr", "id", "my", "th", "ph", "vn", "pk",
  "bd", "lk", "np", "mm", "kh", "la", "mn", "kz", "uz", "ge", "am",
  "az", "by", "ua", "md", "rs", "hr", "ba", "si", "sk", "cz", "hu",
  "ro", "bg", "gr", "pt", "cloud", "online", "site", "store", "shop",
  "pro", "tv", "fm", "pm", "re", "yt", "gp", "mq", "nc", "pf", "tf",
]);

const POPULAR_DOMAINS = new Set([
  "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com",
  "live.com", "msn.com", "proton.me", "protonmail.com", "aol.com",
  "zoho.com", "mail.com", "gmx.com", "yandex.com", "fastmail.com",
  "tutanota.com", "hey.com", "comcast.net", "sbcglobal.net", "verizon.net"
]);

const KEYBOARD_MASH = [
  "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl",
  "qwer", "wert", "erty", "rtyu", "tyui", "yuio", "uiop",
  "zxcv", "xcvb", "cvbn", "vbnm"
];

function isGibberishDomain(name: string): boolean {
  const clean = name.toLowerCase().replace(/-/g, "");
  if (clean.length < 3) return true;

  // Purely numeric (e.g. 123.com)
  if (/^\d+$/.test(clean)) return true;

  // Keyboard mash
  for (const mash of KEYBOARD_MASH) {
    if (clean.includes(mash)) return true;
  }

  // 3+ identical consecutive characters
  if (/([a-z])\1\1/.test(clean)) return true;

  // 4+ consecutive consonants
  if (/[bcdfghjklmnpqrstvwxyz]{4,}/.test(clean)) return true;

  // 3+ consecutive vowels (e.g. uyerquriue has 'iue')
  if (/[aeiouy]{3,}/.test(clean)) {
    const allowed = ["beauty", "queue", "plateau", "sequoia", "audio", "adieu"];
    if (!allowed.some((w) => clean.includes(w))) return true;
  }

  // Vowel ratio check for longer domain names
  if (clean.length >= 6) {
    const vowels = (clean.match(/[aeiouy]/g) || []).length;
    const ratio = vowels / clean.length;
    if (ratio < 0.20 || ratio > 0.65) return true;
  }

  // 'q' not followed by 'u'
  if (clean.includes("q") && !clean.includes("qu")) return true;

  return false;
}

export function validateEmailFormat(email: string): string | null {
  if (!email || !email.trim()) {
    return "Email address is required.";
  }

  const trimmed = email.trim().toLowerCase();

  // Basic syntax
  const atIdx = trimmed.indexOf("@");
  if (atIdx < 1) {
    return "Invalid email format. Please include '@'.";
  }

  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);

  if (!local || local.length < 1) {
    return "Invalid email format. Local part before '@' is missing.";
  }

  if (!domain || !domain.includes(".")) {
    return "Invalid email domain. Domain must contain at least one dot.";
  }

  const domainParts = domain.split(".");
  if (domainParts.length < 2) {
    return "Invalid email domain format.";
  }

  const tld = domainParts[domainParts.length - 1].toLowerCase();
  const sld = domainParts[domainParts.length - 2]?.toLowerCase();

  if (!VALID_TLDS.has(tld)) {
    return `Top-level domain '.${tld}' is not recognized or is invalid.`;
  }

  const fullDomain = `${sld}.${tld}`;
  if (POPULAR_DOMAINS.has(fullDomain)) {
    return null; // Valid trusted provider
  }

  // Trust educational and government domains
  if (tld === "edu" || tld === "gov" || tld === "mil") {
    return null;
  }

  // Check for meaningless or gibberish domain (like uyerquriue.com)
  if (isGibberishDomain(sld)) {
    return `Domain '${domain}' appears to be invalid or randomly generated. Please use a recognized email provider or valid domain.`;
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return "Invalid email format. Please enter a valid email address.";
  }

  return null;
}
