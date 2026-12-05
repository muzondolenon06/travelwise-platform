import json
import random
import os

with open('database.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Extract JSON string
json_str = content.replace('const LOCAL_DB = ', '').replace(';\nconst CROSSBORDER_DB = {};\n', '')
local_db = json.loads(json_str)

for start, start_data in local_db.items():
    if not start_data.get('stations'):
        start_data['stations'] = ["Central Station", "North Terminus"]
        
    for dest, dest_data in start_data.get('destinations', {}).items():
        for route in dest_data.get('routes', []):
            for coach, coach_data in route.get('coaches', {}).items():
                
                # Mock departures if placeholder
                if coach_data.get('departures') == ["08:00"] or not coach_data.get('departures'):
                    coach_data['departures'] = [
                        f"{random.randint(6, 11):02d}:00", 
                        f"{random.randint(12, 18):02d}:30"
                    ]
                
                # Mock buses
                if coach_data.get('buses_available', 1) == 1:
                    coach_data['buses_available'] = random.randint(2, 5)
                
                # Setup pricing structure if it doesn't exist
                if 'pricing' not in coach_data:
                    base_price = coach_data.get('price', 15)
                    try:
                        base_price = float(base_price)
                    except:
                        base_price = 15.0
                        
                    coach_data['pricing'] = {
                        "passenger": {
                            "Adult": base_price,
                            "Child": round(base_price * 0.7, 2),
                            "Senior": round(base_price * 0.8, 2)
                        },
                        "parcel": {
                            "docPrice": round(base_price * 0.3, 2),
                            "objBase": round(base_price * 0.5, 2),
                            "objPerKg": 2.0
                        }
                    }

with open('database.js', 'w', encoding='utf-8') as f:
    f.write('const LOCAL_DB = ' + json.dumps(local_db, indent=2) + ';\nconst CROSSBORDER_DB = {};\n')

print("Mock data filled successfully!")
