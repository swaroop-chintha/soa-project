import re
from typing import Any, Dict, List, Union

SENSITIVE_PATTERNS = [
    re.compile(r"Bearer\s+[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+\.?[A-Za-z0-9\-_.+/=]*", re.IGNORECASE),
    re.compile(r"\$2[aby]\$[0-9]{2}\$[A-Za-z0-9./]{53}"),  # BCrypt hashes
    re.compile(r"(?:password|passwd|pwd)\s*(?:is|=|:)\s*['\"]?([^'\",\s]+)['\"]?", re.IGNORECASE),
    re.compile(r"otpCode['\"]?\s*[:=]\s*['\"]?[0-9]{6}", re.IGNORECASE),
    re.compile(r"MAIL_APP_PASSWORD=['\"]?[^'\"\s]+", re.IGNORECASE),
]

def sanitize_text(text: str) -> str:
    if not text:
        return text
    sanitized = text
    for pattern in SENSITIVE_PATTERNS:
        sanitized = pattern.sub("[REDACTED_CREDENTIAL]", sanitized)
    return sanitized

def sanitize_data(data: Union[Dict, List, Any]) -> Union[Dict, List, Any]:
    if isinstance(data, dict):
        sanitized_dict = {}
        for k, v in data.items():
            if any(sensitive_word in k.lower() for sensitive_word in ["password", "secret", "otp_hash", "token", "app_password"]):
                sanitized_dict[k] = "[REDACTED]"
            else:
                sanitized_dict[k] = sanitize_data(v)
        return sanitized_dict
    elif isinstance(data, list):
        return [sanitize_data(item) for item in data]
    elif isinstance(data, str):
        return sanitize_text(data)
    return data
