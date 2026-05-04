from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import slots, stats

app = FastAPI(title="Planète Foot FastAPI Backend", version="1.0")

# Allow CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(slots.router)
app.include_router(stats.router)

@app.get("/")
def read_root():
    return {"message": "FastAPI backend is running"}

@app.get("/health")
def health_check():
    return {"status": "OK"}
