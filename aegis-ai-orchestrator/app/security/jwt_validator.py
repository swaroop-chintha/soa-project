import logging
import jwt
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import settings
from app.models.schemas import AuthenticatedUser

logger = logging.getLogger(__name__)
security_scheme = HTTPBearer(auto_error=False)

ALLOWED_ROLES = {"ROLE_USER", "ROLE_ADMIN", "ROLE_DBA_ADMIN"}

def validate_jwt_token(credentials: HTTPAuthorizationCredentials = Security(security_scheme)) -> AuthenticatedUser:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is missing",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = credentials.credentials.strip('"').strip("'")
    
    try:
        # Decode without verification first to detect algorithm if needed,
        # but Spring Boot signs with HS512 (Keys.hmacShaKeyFor uses SHA-512 when key >= 512 bits)
        payload = jwt.decode(
            token,
            settings.JWT_SECRET.encode("utf-8"),
            algorithms=["HS512", "HS256", "HS384"],
            options={"verify_exp": True, "verify_signature": True}
        )
        
        username = payload.get("sub")
        role = payload.get("role")
        
        if not username or not role:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload: missing sub or role claim"
            )
            
        if role not in ALLOWED_ROLES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Invalid user role: {role}"
            )
            
        return AuthenticatedUser(
            username=username,
            role=role,
            token=token
        )
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired. Please log in again."
        )
    except jwt.PyJWTError as e:
        logger.warning(f"JWT Validation failure: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is invalid or signature could not be verified"
        )
