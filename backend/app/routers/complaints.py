from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers.auth import get_current_user, require_admin
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintUpdate,
)
from app.services.complaint_service import (
    create_complaint,
    delete_complaint,
    get_complaint,
    list_complaints,
    update_complaint,
)

# ✅ Notification imports add karein
from app.services.notification_service import create_notification
from app.schemas.notification import NotificationCreate

router = APIRouter(
    prefix="/api/complaints",
    tags=["Complaints"],
)


# ============================================================
# List complaints
# ============================================================
@router.get("", response_model=list[ComplaintResponse])
def get_complaints(
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    student_id = None
    if user["role"] != "admin":
        student_id = int(user["id"])

    return list_complaints(
        db,
        student_id=student_id,
        status=status_filter,
        category=category,
        search=search,
    )


# ============================================================
# Get single complaint
# ============================================================
@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_single_complaint(
    complaint_id: int,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = get_complaint(db, complaint_id)

    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found",
        )

    if user["role"] != "admin":
        owner_id = complaint.get("studentId")
        if owner_id is None or int(owner_id) != int(user["id"]):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )

    return complaint


# ============================================================
# Create complaint
# ============================================================
@router.post("", response_model=ComplaintResponse)
def create_new_complaint(
    data: ComplaintCreate,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = create_complaint(db, data, user)

    # ✅ REAL NOTIFICATION: Student ko notification bhejein
    try:
        notif = NotificationCreate(
            user_id=int(user["id"]),
            title="Complaint Submitted Successfully",
            message=f"Your complaint '{data.title}' has been submitted. We will look into it shortly.",
            link="/student/complaints"
        )
        create_notification(db, notif)
    except Exception as e:
        print(f"Failed to create notification: {e}")

    return complaint


# ============================================================
# Update complaint (admin only)
# ============================================================
@router.put("/{complaint_id}", response_model=ComplaintResponse)
def edit_complaint(
    complaint_id: int,
    data: ComplaintUpdate,
    admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    complaint = update_complaint(db, complaint_id, data)
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found",
        )

    # ✅ REAL NOTIFICATION: Agar status change hua ho to student ko notification bhejein
    if data.status:
        try:
            target_user_id = complaint.get("studentId")
            if target_user_id:
                notif = NotificationCreate(
                    user_id=int(target_user_id),
                    title="Complaint Status Updated",
                    message=f"Your complaint status has been changed to '{data.status}'.",
                    link="/student/complaints"
                )
                create_notification(db, notif)
        except Exception as e:
            print(f"Failed to create notification: {e}")

    return complaint


# ============================================================
# Delete complaint (admin only)
# ============================================================
@router.delete("/{complaint_id}")
def remove_complaint(
    complaint_id: int,
    _: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    deleted = delete_complaint(db, complaint_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found",
        )
    return {"message": "Complaint deleted successfully"}