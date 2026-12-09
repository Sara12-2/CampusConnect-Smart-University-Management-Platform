from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from sqlalchemy.orm import Session
from sqlalchemy import case
from typing import List
import json

from app.database import get_db
# 👇 Circular import se bachne ke liye direct file se import karein
from app.models.complaint import Complaint
from app.models.user import User
from app.models.staff import Staff
from app.schemas.complaint import ComplaintCreate, ComplaintResponse, ComplaintUpdate
from app.routers.auth import get_current_user
from app.services.ai_service import detect_complaint_priority
import logging

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/complaints",
    tags=["Complaints"]
)

# ============================================================
# CREATE COMPLAINT (With AI Priority Detection & Auto-Assign)
# ============================================================
@router.post("/", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
async def create_complaint(
    complaint: ComplaintCreate, 
    background_tasks: BackgroundTasks, 
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # 1. AI se priority detect karein
        priority = detect_complaint_priority(complaint.title, complaint.description)
        
        # 2. ✅ AUTO-ASSIGN LOGIC START ✅
        category_to_role_map = {
            "wifi": "Network Admin",
            "lab": "IT Support",
            "classroom": "Maintenance",
            "furniture": "Maintenance",
            "electricity": "Electrician",
            "other": "Maintenance" # Default
        }

        comp_category = complaint.category.lower() if complaint.category else "other"
        target_role = category_to_role_map.get(comp_category, "Maintenance")

        staff = db.query(Staff).filter(
            Staff.role == target_role,
            Staff.is_active == True
        ).first()

        assigned_staff_name = None
        initial_status = "submitted"

        if staff:
            assigned_staff_name = staff.name
            initial_status = "assigned"
        # ✅ AUTO-ASSIGN LOGIC END ✅
        
        # 3. Nayi complaint create karein
        new_complaint = Complaint(
            title=complaint.title,
            description=complaint.description,
            category=complaint.category,
            priority=priority, 
            user_id=current_user.get("id"), 
            status=initial_status,
            assigned_to=assigned_staff_name,
            location=complaint.location,
            images=json.dumps(complaint.images) if complaint.images else None
        )
        
        db.add(new_complaint)
        db.commit()
        db.refresh(new_complaint)

        if priority == "high":
            logger.info(f"High priority complaint created by user {current_user.get('id')}")

        # 4. Response return karein
        return {
            "id": new_complaint.id,
            "title": new_complaint.title,
            "description": new_complaint.description,
            "category": new_complaint.category,
            "status": new_complaint.status,
            "priority": getattr(new_complaint, "priority", "medium"),
            "studentId": new_complaint.user_id,
            "studentName": current_user.get("name", "Student"),
            "createdAt": new_complaint.created_at,
            "updatedAt": new_complaint.updated_at,
            "assignedTo": new_complaint.assigned_to,
            "images": complaint.images,
            "location": new_complaint.location
        }

    except Exception as e:
        db.rollback()
        logger.error(f"Error creating complaint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create complaint: {str(e)}"
        )


# ============================================================
# GET COMPLAINTS (List)
# ============================================================
@router.get("/", response_model=List[ComplaintResponse])
def get_complaints(
    db: Session = Depends(get_db), 
    current_user: dict = Depends(get_current_user)
):
    try:
        if current_user.get("role") == "admin":
            priority_order = case(
                (Complaint.priority == 'high', 1),
                (Complaint.priority == 'medium', 2),
                (Complaint.priority == 'low', 3),
                else_=4
            )
            complaints_db = db.query(Complaint).order_by(
                priority_order, 
                Complaint.created_at.desc()
            ).all()
        else:
            complaints_db = db.query(Complaint).filter(
                Complaint.user_id == current_user.get("id")
            ).order_by(Complaint.created_at.desc()).all()

        result = []
        for c in complaints_db:
            parsed_images = []
            if c.images:
                try:
                    parsed_images = json.loads(c.images)
                except:
                    parsed_images = []

            student_name = c.user.name if c.user else "Unknown Student"
            
            result.append({
                "id": c.id,
                "title": c.title,
                "description": c.description,
                "category": c.category,
                "status": c.status,
                "priority": getattr(c, "priority", "medium"),
                "studentId": c.user_id,
                "studentName": student_name,
                "createdAt": c.created_at, 
                "updatedAt": c.updated_at, 
                "assignedTo": c.assigned_to,
                "images": parsed_images,
                "location": getattr(c, "location", None)
            })
            
        return result
        
    except Exception as e:
        logger.error(f"Error fetching complaints: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch complaints: {str(e)}"
        )


# ============================================================
# GET SINGLE COMPLAINT (Details Page ke liye)
# ============================================================
@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_single_complaint(
    complaint_id: int,
    db: Session = Depends(get_db), 
    current_user: dict = Depends(get_current_user)
):
    try:
        complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
        
        if not complaint:
            raise HTTPException(status_code=404, detail="Complaint not found")

        # Security Check: Student sirf apni complaint dekh sakta hai
        if current_user.get("role") != "admin" and complaint.user_id != current_user.get("id"):
            raise HTTPException(status_code=403, detail="Not authorized to view this complaint")

        parsed_images = []
        if complaint.images:
            try:
                parsed_images = json.loads(complaint.images)
            except:
                parsed_images = []

        student_name = complaint.user.name if complaint.user else "Unknown Student"

        return {
            "id": complaint.id,
            "title": complaint.title,
            "description": complaint.description,
            "category": complaint.category,
            "status": complaint.status,
            "priority": getattr(complaint, "priority", "medium"),
            "studentId": complaint.user_id,
            "studentName": student_name,
            "createdAt": complaint.created_at,
            "updatedAt": complaint.updated_at,
            "assignedTo": complaint.assigned_to,
            "images": parsed_images,
            "location": getattr(complaint, "location", None)
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching single complaint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch complaint: {str(e)}"
        )


# ============================================================
# UPDATE COMPLAINT (Status / Assign)
# ============================================================
@router.put("/{complaint_id}", response_model=ComplaintResponse)
def update_complaint(
    complaint_id: int,
    update_data: ComplaintUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to update complaints")

    if update_data.status is not None:
        complaint.status = update_data.status
    if update_data.assignedTo is not None:
        complaint.assigned_to = update_data.assignedTo

    db.commit()
    db.refresh(complaint)
    
    student_name = complaint.user.name if complaint.user else "Unknown Student"
    return {
        "id": complaint.id,
        "title": complaint.title,
        "description": complaint.description,
        "category": complaint.category,
        "status": complaint.status,
        "priority": getattr(complaint, "priority", "medium"),
        "studentId": complaint.user_id,
        "studentName": student_name,
        "createdAt": complaint.created_at, 
        "updatedAt": complaint.updated_at, 
        "assignedTo": complaint.assigned_to,
        "images": json.loads(complaint.images) if complaint.images else [],
        "location": getattr(complaint, "location", None)
    }


# ============================================================
# DELETE COMPLAINT (Admin Only)
# ============================================================
@router.delete("/{complaint_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_complaint(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    # Check karein ke user admin hai
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete complaints")

    # Complaint dhoondein
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    # Delete karein
    db.delete(complaint)
    db.commit()
    return None