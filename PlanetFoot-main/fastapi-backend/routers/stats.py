from fastapi import APIRouter

router = APIRouter(
    prefix="/api/stats",
    tags=["stats"],
)

@router.get("/dashboard")
def get_dashboard_stats():
    # Dummy logic to calculate statistics (UC-A1)
    return {
        "daily_reservations": 12,
        "weekly_revenue": 14500,
        "new_clients": 84,
        "alerts": 3
    }

@router.get("/export/reservations")
def export_reservations():
    # Logic to export data to Excel (UC-A10)
    return {"message": "Export functionality to be implemented (requires pandas/openpyxl)"}
