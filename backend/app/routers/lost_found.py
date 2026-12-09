from fastapi import APIRouter, Depends, HTTPException, Query, status, BackgroundTasks
from sqlalchemy.orm import Session
import smtplib
from email.mime.text import MIMEText
import os

from app.database import get_db
from app.routers.auth import get_current_user, require_admin
from app.schemas.lost_found import (
    LostFoundCreate,
    LostFoundResponse,
    LostFoundUpdate,
)
from app.services.lost_found_service import (
    create_item,
    delete_item,
    get_item,
    list_items,
    update_item,
)
from app.services.ai_service import verify_claim_ownership 
from app.models.lost_found import LostFound 
from app.models.user import User 
from app.models.claim import Claim 

router = APIRouter(
    prefix="/api/lost-found",
    tags=["Lost & Found"],
)

# ============================================================
#  AUTOMATED EMAIL FUNCTION (Without Admin Approval)
# ============================================================
def send_item_release_email(student_email: str, student_name: str, item_name: str, location: str):
    try:
        # .env se values uthana
        sender_email = os.getenv("SMTP_EMAIL", "").strip()
        sender_password = os.getenv("SMTP_PASSWORD", "").strip()
        
        if not sender_email or not sender_password:
            print(f" Error: SMTP_EMAIL or SMTP_PASSWORD is missing in .env")
            return

        # Debug Print (Taake pata chale values load hui hain)
        print(f"📧 Attempting to send email to {student_email} using {sender_email}...")
        
        subject = f" Claim Approved: Your {item_name} is ready for pickup!"
        body = f"""
        Hello {student_name},
        
        Great news! Your claim for the item '{item_name}' has been successfully verified by our AI system.
        
        You can now collect your item from the following location:
        📍 {location}
        
        Please bring your University ID card with you for verification.
        
        Regards,
        CampusConnect Admin
        """
        
        msg = MIMEText(body)
        msg['Subject'] = subject
        msg['From'] = sender_email
        msg['To'] = student_email

        # Port 587 logic
        with smtplib.SMTP('smtp.gmail.com', 587) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(sender_email, sender_password)
            server.send_message(msg)
            print(f"✅ Email sent successfully to {student_email}")
            
    except Exception as e:
        print(f"❌ Failed to send email: {e}")

# ============================================================
# STANDARD ROUTES 
# ============================================================

@router.get("", response_model=list[LostFoundResponse])
def get_items(
    item_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return list_items(db, item_type, status, search)

@router.get("/{item_id}", response_model=LostFoundResponse)
def get_single_item(
    item_id: int,
    db: Session = Depends(get_db),
):
    item = get_item(db, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.post("", response_model=LostFoundResponse)
def create_new_item(
    data: LostFoundCreate,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return create_item(db, data, int(user["id"]))

@router.put("/{item_id}", response_model=LostFoundResponse)
def edit_item(
    item_id: int,
    data: LostFoundUpdate,
    _: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    item = update_item(db, item_id, data)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.delete("/{item_id}")
def remove_item(
    item_id: int,
    user: dict = Depends(get_current_user), 
    db: Session = Depends(get_db),
):
    item = db.query(LostFound).filter(LostFound.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    is_admin = str(user.get("role", "")).lower() == "admin"
    is_owner = int(item.user_id) == int(user["id"])

    if not (is_admin or is_owner):
        raise HTTPException(status_code=403, detail="You can only delete your own items")

    db.delete(item)
    db.commit()
    return {"message": "Lost & Found item deleted successfully"}


# ============================================================
#  AUTO-CLAIM API (AI Approval & Direct Email)
# ============================================================
@router.post("/{item_id}/claim")
async def claim_item(
    item_id: int,
    claim_data: dict, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    item = db.query(LostFound).filter(LostFound.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if item.status != "open":
        raise HTTPException(status_code=400, detail="This item has already been claimed by someone else.")

    claim_text = claim_data.get("claim_description", "").strip()
    if not claim_text:
         raise HTTPException(status_code=400, detail="Claim description is required.")

    user = db.query(User).filter(User.id == current_user.get("id")).first()
    
    lower_claim = claim_text.lower()
    if len(claim_text.split()) < 5:
        is_strong_claim = False
        print(" LOCAL REJECT: Claim is too short.")
    elif lower_claim in ["it is my flash drive.", "it is my flash drive", "this is my flash drive", "it is mine", "this is mine"]:
        is_strong_claim = False
        print(" LOCAL REJECT: Generic claim phrase detected.")
    else:
        is_strong_claim = verify_claim_ownership(item.title, item.description, claim_text)
    
    if is_strong_claim:
        item.status = "claimed"
        item.claim_description = claim_text
        item.is_ai_approved = True
        
        new_claim = Claim(
            item_id=item_id,
            claimant_id=current_user.get("id"),
            message=claim_text,
            status="approved"
        )
        db.add(new_claim)
        
        background_tasks.add_task(
            send_item_release_email, 
            user.email, 
            user.name, 
            item.title, 
            item.location
        )
        
        db.commit()
        db.refresh(item)
        
        return {
            "message": "Claim verified and approved! Please check your email for pickup instructions.", 
            "ai_approved": True,
            "status": "claimed"
        }
    else:
        new_claim = Claim(
            item_id=item_id,
            claimant_id=current_user.get("id"),
            message=claim_text,
            status="rejected"
        )
        db.add(new_claim)
        db.commit()
        db.refresh(new_claim)

        return {
            "message": "Your claim could not be verified. Please provide more specific details (like hidden marks, contents, or color) in your next attempt.", 
            "ai_approved": False,
            "status": "open"
        }