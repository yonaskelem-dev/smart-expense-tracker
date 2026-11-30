import re

# Comprehensive list of standard valid TLDs
VALID_TLDS = {
    # Common generic & modern gTLDs
    "com", "org", "net", "edu", "gov", "mil", "int", "io", "co", "ai", "me", "app",
    "dev", "tech", "info", "biz", "online", "store", "site", "xyz", "cloud", "pro",
    "club", "design", "media", "digital", "world", "live", "space", "top", "vip",
    "email", "link", "guru", "agency", "center", "company", "network", "solutions",
    "services", "zone", "today", "run", "plus", "life", "work", "money", "finance",
    "global", "group", "team", "care", "health", "law", "news", "pub", "art",
    # Major ccTLDs
    "us", "uk", "ca", "de", "fr", "au", "jp", "in", "et", "nl", "es", "it", "ch",
    "se", "no", "fi", "ru", "br", "mx", "za", "eu", "cc", "tv", "so", "fm", "ke",
    "ng", "eg", "ae", "sa", "sg", "kr", "nz", "ie", "pl", "gr", "pt", "be", "at",
    "dk", "cz", "ro", "hu", "il", "tr", "cn", "hk", "tw", "my", "id", "ph", "th", "vn"
}

# Major known legitimate email providers
POPULAR_EMAIL_DOMAINS = {
    "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com",
    "live.com", "msn.com", "proton.me", "protonmail.com", "aol.com",
    "zoho.com", "mail.com", "gmx.com", "yandex.com", "fastmail.com",
    "tutanota.com", "hey.com", "comcast.net", "sbcglobal.net", "verizon.net"
}

EMAIL_REGEX = re.compile(
    r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$"
)

# Detect keyboard mash patterns
KEYBOARD_MASH_PATTERNS = [
    r"asdf", r"sdfg", r"dfgh", r"fghj", r"ghjk", r"hjkl",
    r"qwer", r"wert", r"erty", r"rtyu", r"tyui", r"yuio", r"uiop",
    r"zxcv", r"xcvb", r"cvbn", r"vbnm"
]

def is_gibberish_domain(domain_name: str) -> bool:
    """
    Detects random or meaningless domain names (e.g. uyerquriue, asdfghjk).
    """
    name = domain_name.lower().replace("-", "")
    if len(name) < 3:
        return True

    # 1. Purely numeric domains (e.g. 123.com)
    if name.isdigit():
        return True

    # 2. Check for keyboard mash substrings
    for pat in KEYBOARD_MASH_PATTERNS:
        if pat in name:
            return True

    # 3. 3 or more consecutive identical characters (e.g. aaabbb)
    if re.search(r"([a-z])\1\1", name):
        return True

    # 4. 4 or more consecutive consonants (e.g. bcdfgh)
    if re.search(r"[bcdfghjklmnpqrstvwxyz]{4,}", name):
        return True

    # 5. 3 or more consecutive vowels (e.g. uyerquriue has 'iue', 'uriue', 'aue')
    # Exceptions: 'beauty', 'queue', 'plateau'
    if re.search(r"[aeiouy]{3,}", name):
        allowed_vowel_words = {"beauty", "queue", "plateau", "sequoia", "audio", "adieu"}
        if not any(word in name for word in allowed_vowel_words):
            return True

    # 6. Unnatural vowel-to-consonant ratio for names longer than 5 chars
    if len(name) >= 6:
        vowels = len(re.findall(r"[aeiouy]", name))
        ratio = vowels / len(name)
        # Standard English/domain words have 20% to 65% vowels
        if ratio < 0.20 or ratio > 0.65:
            return True

    # 7. Check for awkward letter transitions like 'q' not followed by 'u'
    if "q" in name and not re.search(r"qu", name):
        return True

    return False


def validate_legitimate_email(email: str) -> tuple[bool, str]:
    if not email or not isinstance(email, str):
        return False, "Email address is required."
    
    email = email.strip().lower()
    
    if len(email) > 254:
        return False, "Email address is too long."
    
    if not EMAIL_REGEX.match(email):
        return False, "Invalid email address format."
    
    parts = email.split("@")
    if len(parts) != 2:
        return False, "Invalid email address format."
    
    local, domain = parts
    
    if ".." in local or ".." in domain:
        return False, "Email cannot contain consecutive dots."
    
    domain_labels = domain.split(".")
    if len(domain_labels) < 2:
        return False, "Email domain must include a top-level domain."
    
    tld = domain_labels[-1]
    sld = domain_labels[-2]
    
    # Check if TLD is known
    if tld not in VALID_TLDS:
        return False, f"Top-level domain '.{tld}' is not recognized or is invalid."

    # If domain is a popular provider, it's valid
    full_domain = f"{sld}.{tld}"
    if full_domain in POPULAR_EMAIL_DOMAINS:
        return True, ""

    # Known educational or government domains are trusted
    if tld in {"edu", "gov", "mil"} or (len(domain_labels) >= 3 and domain_labels[-2] in {"edu", "ac", "gov"}):
        return True, ""

    # Check for meaningless or gibberish domain (like uyerquriue.com, 123.com)
    if is_gibberish_domain(sld):
        return False, f"Domain '{domain}' appears to be invalid or randomly generated. Please use a recognized email provider or legitimate organization domain."
    
    return True, ""
