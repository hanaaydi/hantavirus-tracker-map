from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Allow your React frontend to access this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/v1/cases")
async def get_cases():
    # Example data structure
    mock_data = [
        {"location": "Arizona, US", "lat": 34.0489, "lng": -111.0937, "caseCount": 12, "lastUpdated": "2024-05-01"},
        {"location": "New Mexico, US", "lat": 34.5199, "lng": -105.8701, "caseCount": 8, "lastUpdated": "2024-04-28"},
        {"location": "Colorado, US", "lat": 39.5501, "lng": -105.7821, "caseCount": 5, "lastUpdated": "2024-05-02"},
        {"location": "Manitoba, CA", "lat": 53.7609, "lng": -98.8139, "caseCount": 3, "lastUpdated": "2024-05-05"}
    ]
    return mock_data