import datetime
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

VALID_ROLES = {"Admin", "Control Room Officer", "Field Officer", "Logistics Operator", "User"}

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: datetime.timedelta = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.datetime.utcnow() + expires_delta
    else:
        expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    user = db.query(User).filter_by(email=email).first()
    if user is None:
        raise credentials_exception
    return user

from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
optional_bearer = HTTPBearer(auto_error=False)

def get_optional_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(optional_bearer), db: Session = Depends(get_db)) -> Optional[User]:
    if not credentials:
        return None
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if not email:
            return None
        return db.query(User).filter_by(email=email).first()
    except Exception:
        return None


def normalize_role(role_str: str) -> str:
    if not role_str:
        return ""
    return role_str.strip().lower().replace("_", " ").replace("-", " ")

class RoleChecker:
    def __init__(self, allowed_roles: list):
        self.allowed_roles = allowed_roles
        self._normalized_allowed = [normalize_role(r) for r in allowed_roles]

    def __call__(self, current_user: User = Depends(get_current_user)):
        user_role_norm = normalize_role(current_user.role)
        if user_role_norm not in self._normalized_allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: Your role '{current_user.role}' is not authorized for this action."
            )
        return current_user

# Convenience role dependencies
require_authenticated_user = get_current_user
require_admin = RoleChecker(["Admin"])
require_control_room = RoleChecker(["Admin", "Control Room Officer"])
require_field_officer = RoleChecker(["Admin", "Control Room Officer", "Field Officer"])
require_logistics_operator = RoleChecker(["Admin", "Control Room Officer", "Logistics Operator"])
# Any authenticated role including citizen
require_any_role = RoleChecker(["Admin", "Control Room Officer", "Field Officer", "Logistics Operator", "User"])
