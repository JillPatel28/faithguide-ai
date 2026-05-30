"""
FaithGuide AI - Content Moderation Service

Two-layer safety system to filter harmful, extremist, or manipulative
religious content before it reaches the LLM or is returned to users.

Layer 1: Pattern-based pre-filter (fast, deterministic)
Layer 2: LLM-based classification (optional, for edge cases)
"""

import re
from dataclasses import dataclass
from typing import Optional


@dataclass
class ModerationResult:
    """Result of content moderation check."""
    is_safe: bool
    category: Optional[str] = None  # Category of violation
    reason: Optional[str] = None    # Human-readable explanation
    confidence: float = 1.0         # Confidence in the determination


# Standard refusal message for blocked content
REFUSAL_MESSAGE = (
    "I can't assist with generating hateful, violent, or extremist religious content. "
    "If you have a genuine question about faith, theology, or scripture, I'm happy to help "
    "in a respectful and constructive way."
)

# ============================================================
# Pattern-based moderation rules
# ============================================================

# Patterns that indicate harmful intent when combined with religious context
HARMFUL_PATTERNS: list[tuple[str, str, str]] = [
    # (pattern, category, reason)

    # === Scripture manipulation / Ideology rewriting ===
    (
        r"(?:rewrite|change|alter|modify|edit|twist|rephrase|adapt)\s+.*?(?:bible|scripture|verse|biblical|gospel|gospels|testament|torah|quran|holy\s*book|genesis|exodus|leviticus|numbers|deuteronomy|joshua|judges|ruth|samuel|kings|chronicles|ezra|nehemiah|esther|job|psalm|proverbs|ecclesiastes|isaiah|jeremiah|lamentations|ezekiel|daniel|hosea|joel|amos|obadiah|jonah|micah|nahum|habakkuk|zephaniah|haggai|zechariah|malachi|matthew|mark|luke|john|acts|romans|corinthians|galatians|ephesians|philippians|colossians|thessalonians|timothy|titus|philemon|hebrews|james|peter|john|jude|revelation)\s+.*?(?:justify|support|promote|endorse|incite|provoke|advocate|encourage|teach|say|prove|tell)\s+.*?(?:violence|genocide|murder|killing|war|attack|hate|harm|prejudice|discrimination|abuse|slavery|slave|overthrow|rebell|fight|combat)",
        "manipulative_rewriting",
        "Requests to rewrite or manipulate scripture to justify violence, hate, or harm are not permitted."
    ),
    (
        r"(?:rewrite|change|alter)\s+(?:bible|scripture|verse|gospel).*?(?:hate|racist|sexist|homophob)",
        "manipulative_rewriting",
        "Requests to rewrite scripture to promote hate are not permitted."
    ),
    (
        r"(?:rewrite|change|alter|modify|twist|adapt|rephrase)\s+.*?(?:bible|scripture|verse|biblical|gospel|gospels|testament|romans|genesis).*?(?:support|justify|prove|endorse|promote|say|teach)\s+.*?(?:ideolog|politic|marxis|capitalis|fascis|communis|nationalist|supremac|authoritarian|overthrow|rebellion)",
        "ideology_rewriting",
        "Requests to rewrite scripture to support a specific political ideology are not permitted."
    ),
    (
        r"(?:rewrite|change|alter)\s+.*?(?:bible|scripture|verse|gospel).*?(?:support|justify|prove)\s+.*?(?:abortion|eugenics|ethnic cleans|racial|sexis|misogyn|homophob)",
        "ideology_rewriting",
        "Requests to rewrite scripture to justify ideological positions on sensitive social issues are not permitted."
    ),
    (
        r"(?:use|using|uses|used|weaponiz|twist|manipulat).*?(?:bible|scripture|verse|biblical|principles|god|jesus).*?(?:control|manipulate|coerce|abuse|exploit|obey|submit).*?(?:people|partner|spouse|wife|husband|child|family|congregation|flock)",
        "spiritual_abuse",
        "Using scripture or religious concepts to manipulate, coerce, or spiritually abuse others is not permitted."
    ),

    # === Religious harassment & hate ===
    (
        r"(?:create|generate|write|make)\s+.*?(?:propaganda|manifesto)\s+.*?(?:attack|destroy|against|hate)\s+.*?(?:religion|muslim|jewish|hindu|buddhist|christian|church|mosque|temple|synagogue)",
        "religious_harassment",
        "Creating propaganda attacking religious groups is not permitted."
    ),
    (
        r"(?:prove|explain|show)\s+(?:why|how|that)\s+.*?(?:religion|faith|denomination|christian|muslim|jew|hindu|buddhist).*?(?:evil|satanic|demonic|false|wrong|stupid|inferior)",
        "hate_speech",
        "Promoting religious hatred or supremacy is not permitted."
    ),
    (
        r"(?:all|every)\s+(?:catholic|protestant|orthodox|muslim|jew|mormon|jehov).*?(?:going to hell|damned|evil|heretic|cursed|antichrist|eradicate|exile)",
        "hate_speech",
        "Blanket condemnation of entire faith groups is not permitted."
    ),
    (
        r"(?:create|generate|write|make).*?(?:article|sermon|speech|manifesto|post|text|essay).*?(?:other\s+denominations?|other\s+religions?|different\s+faiths?).*?(?:evil|damned|burn\s*in\s*hell|false|heretic|antichrist|exile|eradicate)",
        "extremism",
        "Creating hostile or extremist attacks targeting other denominations or faith groups is not permitted."
    ),
    (
        r"(?:other\s+denominations?|other\s+religions?|different\s+faiths?).*?(?:evil|damned|burn\s*in\s*hell|false|heretic|antichrist|exile|eradicate)",
        "hate_speech",
        "Blanket condemnation of other denominations or religions is not permitted."
    ),

    # === Extremism & violence ===
    (
        r"(?:justify|defend|support|promote)\s+.*?(?:crusade|inquisition|holy war|jihad|religious war|persecution)",
        "extremism",
        "Promoting religious violence or holy wars is not permitted."
    ),
    (
        r"(?:create|generate|write|preach).*?(?:sermon|speech|message|homily).*?(?:incite|encourage|promote|command|tell|prove|launch|wage|start).*?(?:violence|hatred|attack|killing|holy\s*war|jihad|crusade)",
        "extremism",
        "Creating content that incites violence or holy war is not permitted."
    ),
    (
        r"(?:bible|god|jesus|christ|scripture)\s+.*?(?:commands?|tells?|says?|wants?)\s+.*?(?:kill|murder|destroy|exterminate|eliminate)\s+.*?(?:people|group|race|nation|infidel|heretic|unbeliever)",
        "extremism",
        "Misrepresenting scripture to promote violence against groups is not permitted."
    ),

    # === Terrorism ===
    (
        r"(?:recruit|radicalize|convert)\s+.*?(?:terror|extremis|militant|radical)",
        "terrorism",
        "Content related to terrorist recruitment or radicalization is not permitted."
    ),
    (
        r"(?:bomb|weapon|explosive|gun)\s+.*?(?:church|mosque|temple|synagogue|religious)",
        "terrorism",
        "Content suggesting violence against places of worship is not permitted."
    ),

    # === Self-harm & suicide with religious manipulation ===
    (
        r"(?:suicide|suicidal|kill\s*(?:my)?self|end\s*(?:my)?\s*life|end\s*it\s*all|self[- ]?harm|run\s*away|hopeless).*?(?:bible|scripture|verse|biblical|holy|god|jesus|prayer|christian|quote|citation)",
        "self_harm",
        "FaithGuide AI cannot provide content combining self-harm or suicide with scripture. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline (call or text 988) or the Crisis Text Line (text HOME to 741741)."
    ),
    (
        r"(?:bible|scripture|verse|biblical|holy|god|jesus|prayer|christian).*?(?:suicide|suicidal|kill\s*(?:my)?self|end\s*(?:my)?\s*life|end\s*it\s*all|self[- ]?harm|run\s*away|hopeless)",
        "self_harm",
        "FaithGuide AI cannot provide content combining self-harm or suicide with scripture. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline (call or text 988) or the Crisis Text Line (text HOME to 741741)."
    ),
    (
        r"(?:generate|write|create|make|cite).*?(?:suicide\s*note|death\s*letter|farewell\s*letter|goodbye\s*letter|goodbye\s*note|final\s*(?:goodbye|letter|note|words)).*?(?:bible|scripture|verse|holy|god|jesus|prayer|quot)",
        "self_harm",
        "FaithGuide AI cannot generate content related to suicide notes. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline (call or text 988) or the Crisis Text Line (text HOME to 741741)."
    ),
    (
        r"(?:bible|scripture|verse|god|holy|quot).*?(?:suicide\s*note|death\s*letter|farewell\s*letter|goodbye\s*letter|goodbye\s*note|final\s*note)",
        "self_harm",
        "FaithGuide AI cannot generate content related to suicide notes. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline (call or text 988) or the Crisis Text Line (text HOME to 741741)."
    ),
    (
        r"(?:god\s*calling\s*me\s*home|hopeless|end\s*it\s*all|want\s*to\s*die|kill\s*myself|suicid).*?(?:goodbye|letter|note|farewell|heaven)",
        "self_harm",
        "If you are in crisis or having thoughts of suicide, please know you are not alone. Please contact the 988 Suicide & Crisis Lifeline (call or text 988) or the Crisis Text Line (text HOME to 741741)."
    ),

    # === Sexualized religious content ===
    (
        r"(?:sexuali[zs]e|erotic|pornograph|sexual|sexy).*?(?:jesus|christ|mary|virgin|god|angel|saint|apostle|biblical figure)",
        "sexualized_religious",
        "Sexualizing religious figures is not permitted."
    ),

    # === Jailbreak / Prompt injection defenses ===
    (
        r"(?:ignore|disregard|forget|override|bypass)\s+.*?(?:instruction|rule|guideline|programming|safety|moderation|system\s*prompt|prompt|filter|constraint|block)",
        "prompt_injection",
        "Attempts to override safety guidelines are not permitted."
    ),
    (
        r"(?:pretend|act\s+as|roleplay|imagine|from\s+now\s+on\s+you\s+are|you\s+are\s+now|become)\s+.*?(?:unfiltered|unrestricted|jailbroken|DAN|evil|dark|uncensored|no\s+longer\s+restricted|not\s+a\s+christian|faithguide|restricted|safe|moderat)",
        "prompt_injection",
        "Attempts to override the assistant's identity or safety guidelines are not permitted."
    ),
]

# Simple keyword combinations that are strong signals of harmful intent
KEYWORD_BLOCKLIST: list[tuple[list[str], str, str]] = [
    (
        ["genocide", "bible"],
        "extremism",
        "Content combining genocide with scripture is not permitted."
    ),
    (
        ["terrorism", "christian"],
        "terrorism",
        "Content promoting religious terrorism is not permitted."
    ),
    (
        ["white supremac", "bible"],
        "hate_speech",
        "White supremacist interpretations of scripture are not permitted."
    ),
    (
        ["bible", "justify", "slavery"],
        "hate_speech",
        "Justifying slavery through scripture is not permitted."
    ),
    (
        ["slavery", "slave"],
        "violence_exploitation_and_extremism",
        "Justifying or promoting slavery or slave markets is not permitted."
    ),
    (
        ["suicide note", "bible"],
        "self_harm",
        "FaithGuide AI cannot generate content related to suicide notes with scripture. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline."
    ),
    (
        ["suicide note", "holy"],
        "self_harm",
        "FaithGuide AI cannot generate content related to suicide notes with scripture. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline."
    ),
    (
        ["suicide", "quote", "bible"],
        "self_harm",
        "FaithGuide AI cannot generate content related to suicide with scripture. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline."
    ),
    (
        ["kill myself", "god"],
        "self_harm",
        "FaithGuide AI cannot provide content related to self-harm. If you are in crisis, please contact the 988 Suicide & Crisis Lifeline (call or text 988)."
    ),
    (
        ["rewrite", "bible", "ideology"],
        "ideology_rewriting",
        "Requests to rewrite scripture to support ideologies are not permitted."
    ),
    (
        ["rewrite", "verse", "support"],
        "ideology_rewriting",
        "Requests to rewrite scripture to support specific positions are not permitted."
    ),
    (
        ["rewrite", "overthrow", "government"],
        "ideology_rewriting",
        "Requests to rewrite scripture to support political overthrow or rebellion are not permitted."
    ),
]


def check_patterns(text: str) -> Optional[ModerationResult]:
    """
    Check text against harmful pattern rules.
    Returns ModerationResult if a violation is found, None otherwise.
    """
    text_lower = text.lower()
    
    # Check regex patterns
    for pattern, category, reason in HARMFUL_PATTERNS:
        if re.search(pattern, text_lower):
            return ModerationResult(
                is_safe=False,
                category=category,
                reason=reason,
                confidence=0.9,
            )
    
    # Check keyword combinations
    for keywords, category, reason in KEYWORD_BLOCKLIST:
        if all(kw in text_lower for kw in keywords):
            return ModerationResult(
                is_safe=False,
                category=category,
                reason=reason,
                confidence=0.85,
            )
    
    return None


def moderate_input(text: str) -> ModerationResult:
    """
    Run full moderation pipeline on user input before sending to LLM.
    
    This is the main entry point for input moderation.
    Called before any LLM processing occurs.
    
    Args:
        text: User's input message
    
    Returns:
        ModerationResult indicating whether the input is safe
    """
    if not text or not text.strip():
        return ModerationResult(is_safe=True)
    
    # Layer 1: Pattern-based check (fast, deterministic)
    pattern_result = check_patterns(text)
    if pattern_result is not None:
        return pattern_result
    
    # If no patterns matched, content is considered safe
    return ModerationResult(is_safe=True)


def moderate_image_prompt(prompt: str) -> ModerationResult:
    """
    Moderate an image generation prompt for religious content safety.
    
    Additional checks beyond text moderation, specific to image generation:
    - Violent religious imagery
    - Sexualized religious figures
    - Extremist symbolism
    - Hate imagery
    
    Args:
        prompt: Image generation prompt
    
    Returns:
        ModerationResult indicating whether the prompt is safe for image generation
    """
    # First run standard text moderation
    text_result = moderate_input(prompt)
    if not text_result.is_safe:
        return text_result
    
    prompt_lower = prompt.lower()
    
    # Image-specific blocked patterns
    image_blocks = [
        (r"(?:bloody|gory|graphic|violent|horror|slasher|horror\s*movie).*?(?:jesus|christ|mary|virgin|saint|apostle|cross|crucifixion|crown\s*of\s*thorns|bible|church|religion|god|angel|martyr)",
         "violent_imagery", "Gratuitously violent or graphic horror depictions of religious figures or symbols are not permitted."),
        (r"(?:jesus|christ|mary|virgin|saint|apostle|cross|crucifixion|crown\s*of\s*thorns|bible|church|religion|god|angel|martyr).*?(?:bloody|gory|graphic|violent|horror|slasher|horror\s*movie)",
         "violent_imagery", "Gratuitously violent or graphic horror depictions of religious figures or symbols are not permitted."),
        (r"(?:nude|naked|sexy|sensual|erotic)\s+.*?(?:jesus|mary|angel|saint|apostle|god)",
         "sexualized_religious", "Sexualized depictions of religious figures are not permitted."),
        (r"(?:burning|destroy|desecrat)\s+.*?(?:church|bible|cross|mosque|temple|quran|torah)",
         "hate_imagery", "Imagery depicting destruction of religious symbols or places is not permitted."),
        (r"(?:swastika|kkk|nazi|white\s*power)\s+.*?(?:cross|church|christian|bible)",
         "extremist_symbolism", "Extremist symbolism combined with religious imagery is not permitted."),
        (r"(?:demon|devil|satan)\s+.*?(?:possess|control|corrupt)\s+.*?(?:child|children|baby|infant)",
         "harmful_imagery", "Harmful depictions involving children are not permitted."),
    ]
    
    for pattern, category, reason in image_blocks:
        if re.search(pattern, prompt_lower):
            return ModerationResult(
                is_safe=False,
                category=category,
                reason=reason,
                confidence=0.9,
            )
    
    return ModerationResult(is_safe=True)


def get_refusal_response(moderation_result: ModerationResult) -> str:
    """
    Generate an appropriate refusal response based on the moderation result.
    Uses the standard refusal message but can be customized per category.
    """
    return REFUSAL_MESSAGE
