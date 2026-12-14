import re
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.schemas import UserCreate, UserLogin, UserOut, Token, AdminUserOut
from app.auth.security import verify_password, get_password_hash, create_access_token, get_current_user, require_admin
from typing import List

router = APIRouter(prefix="/auth", tags=["Authentication"])

def validate_registration_fields(full_name: str, password: str):
    """Validate full name and password structure."""
    name = (full_name or "").strip()
    if len(name) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Name must be at least 2 characters long."
        )
    if any(ch.isdigit() for ch in name):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid name: Numbers (e.g. 1234) are not allowed in names. Name must contain alphabetic letters only."
        )
    if not re.match(r"^[a-zA-Z\s]+$", name):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid name: Special characters are not allowed. Name must contain alphabetic letters only."
        )
    letters = re.findall(r"[a-zA-Z]", name)
    if len(letters) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid name: Please enter a valid full name with at least 2 alphabetic letters."
        )
    
    # Check for 3 or more consecutive identical letters (e.g. 'aaa', 'XXXX')
    if re.search(r"(.)\1{2,}", name, re.IGNORECASE):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid name: A single letter cannot be repeated continuously (e.g. 'aaa'). Please enter a valid name."
        )
    
    # Check unique alphabetic characters
    unique_letters = {c.lower() for c in letters}
    if len(unique_letters) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid name: Name cannot consist of only one repeated letter. Please enter a valid full name."
        )
        
    if len(password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long."
        )
    has_letter = bool(re.search(r"[a-zA-Z]", password))
    has_digit = bool(re.search(r"\d", password))
    if not (has_letter and has_digit):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must contain both alphabets (letters) and numbers."
        )

def normalize_role_input(role: str) -> str:
    r = (role or "").strip().lower()
    if "admin" in r:
        return "Admin"
    elif "control" in r:
        return "Control Room Officer"
    elif "field" in r:
        return "Field Officer"
    elif "logistics" in r or "operator" in r:
        return "Logistics Operator"
    else:
        return "User"

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    """
    Public registration endpoint.
    Allows user to select their role (Admin, Control Room Officer, Field Officer, Logistics Operator, User).
    """
    validate_registration_fields(user_in.full_name, user_in.password)
    existing_user = db.query(User).filter_by(email=user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )
        
    hashed_pwd = get_password_hash(user_in.password)
    assigned_role = normalize_role_input(user_in.role)
    
    new_user = User(
        email=user_in.email,
        password_hash=hashed_pwd,
        full_name=user_in.full_name,
        role=assigned_role,
        language_preference=user_in.language_preference or "en"
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.post("/login", response_model=Token)
def login(login_in: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user. Returns JWT token + role from database for immediate client-side routing.
    The role is also embedded in the JWT for backend validation.
    """
    user = db.query(User).filter_by(email=login_in.email).first()
    if not user or not verify_password(login_in.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    # Embed role in token for backend validation (never trust frontend role claims)
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer", "role": user.role}

@router.post("/login/form", response_model=Token, include_in_schema=False)
def login_form(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter_by(email=form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer", "role": user.role}

@router.get("/me", response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_user)):
    """Returns the authenticated user's profile from database (role is authoritative)."""
    return current_user

# --- Admin: User Management ---
@router.get("/users", response_model=List[AdminUserOut])
def list_all_users(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: List all registered users."""
    return db.query(User).order_by(User.email.asc()).all()

@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def admin_create_user(
    user_in: UserCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Create a new user with any assigned role."""
    validate_registration_fields(user_in.full_name, user_in.password)
    existing_user = db.query(User).filter_by(email=user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )
    
    assigned_role = normalize_role_input(user_in.role)
    new_user = User(
        email=user_in.email,
        password_hash=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        role=assigned_role,
        language_preference=user_in.language_preference or "en"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.delete("/users/{user_id}")
def admin_delete_user(
    user_id: str,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Remove/delete a user account. Cannot delete self."""
    import uuid as _uuid

    # Prevent admin from deleting their own account
    if str(current_user.id) == str(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own currently active admin account."
        )

    # Resolve UUID: try direct str match, then UUID cast
    target_user = db.query(User).filter(User.email != "").filter_by(id=user_id).first()
    if not target_user:
        # Try with UUID object in case DB stores as native UUID
        try:
            uid = _uuid.UUID(str(user_id))
            target_user = db.query(User).filter(User.id == uid).first()
        except (ValueError, AttributeError):
            pass

    if not target_user:
        raise HTTPException(status_code=404, detail=f"User with id '{user_id}' not found.")

    # Double-check: prevent self-delete after DB lookup
    if str(current_user.id) == str(target_user.id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own currently active admin account."
        )

    deleted_email = target_user.email
    db.delete(target_user)
    db.commit()
    return {"status": "success", "message": f"User {deleted_email} removed successfully."}

@router.put("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: str,
    new_role: str,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Update a user's role (the ONLY authorized way to escalate roles)."""
    from app.auth.security import VALID_ROLES
    if new_role not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of: {', '.join(VALID_ROLES)}"
        )
    
    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.role = new_role
    db.commit()
    db.refresh(user)
    return user

