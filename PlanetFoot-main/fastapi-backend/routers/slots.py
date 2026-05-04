from fastapi import APIRouter

router = APIRouter(
    prefix="/api/slots",
    tags=["slots"],
)

@router.get("/")
def get_available_slots(date: str, duration: int, category: str):
    # Dummy logic for slot generation (UC-S6)
    # This would usually query the DB for existing reservations and calculate free gaps
    slots = [
        {"time": "18:00 - 19:00", "available": True},
        {"time": "19:00 - 20:00", "available": False},
        {"time": "20:00 - 21:00", "available": True},
    ]
    return {"date": date, "category": category, "slots": slots}
