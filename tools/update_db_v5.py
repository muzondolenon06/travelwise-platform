import json
import random
import math

with open('database.js', 'r', encoding='utf-8') as f:
    content = f.read()

local_str = content.split('const LOCAL_DB = ')[1].split(';\nconst CROSSBORDER_DB =')[0]
cross_str = content.split('const CROSSBORDER_DB = ')[1].split(';')[0]

local_db = json.loads(local_str)
crossborder_db = json.loads(cross_str)

def migrate_db(db):
    for start, start_data in db.items():
        for dest, dest_data in start_data.get('destinations', {}).items():
            for route in dest_data.get('routes', []):
                for coach, coach_data in route.get('coaches', {}).items():
                    old_deps = coach_data.get('departures', [])
                    total_buses = coach_data.get('buses_available', 1)
                    
                    if isinstance(old_deps, list):
                        new_deps = {}
                        num_slots = len(old_deps)
                        if num_slots == 0:
                            new_deps["08:00"] = total_buses
                        else:
                            # Distribute buses among slots
                            base = total_buses // num_slots
                            rem = total_buses % num_slots
                            for i, time in enumerate(old_deps):
                                new_deps[time] = base + (1 if i < rem else 0)
                                if new_deps[time] == 0: new_deps[time] = 1 # at least 1
                        coach_data['departures'] = new_deps
                        # We can drop buses_available or keep it as a legacy/total. Let's drop it to force new logic.
                        if 'buses_available' in coach_data:
                            del coach_data['buses_available']

migrate_db(local_db)
migrate_db(crossborder_db)

# Add Uncommon Destinations
def add_routes(origin, destinations, via_pool):
    if origin not in local_db:
        local_db[origin] = {"stations": [f"{origin} Terminus"], "destinations": {}}
    
    for dest in destinations:
        if dest not in local_db[origin]['destinations']:
            local_db[origin]['destinations'][dest] = {"routes": []}
            
            # Create a mock route
            route = {
                "via": random.choice(via_pool) if via_pool else "",
                "coaches": {
                    "Zupco": {
                        "departures": { "07:30": 1, "13:00": 1 },
                        "pricing": {
                            "passenger": {"Adult": 10.0, "Child": 5.0, "Senior": 8.0},
                            "parcel": {"docPrice": 2.0, "objBase": 5.0, "objPerKg": 1.0}
                        }
                    },
                    "Local Minibus": {
                        "departures": { "06:00": 3, "09:00": 2, "15:00": 2 },
                        "pricing": {
                            "passenger": {"Adult": 8.0, "Child": 4.0, "Senior": 6.0},
                            "parcel": {"docPrice": 1.0, "objBase": 3.0, "objPerKg": 1.0}
                        }
                    }
                }
            }
            local_db[origin]['destinations'][dest]['routes'].append(route)

harare_dests = ["Murehwa", "Mutoko", "Nyanga", "Banket", "Mvurwi", "Mt Darwin", "Guruve", "Dotito", "Rushinga", "Hwedza", "Sadza", "Chikomba", "Mhangura", "Shamva"]
add_routes("Harare", harare_dests, ["", "Mazowe", "Bindura", "Concession"])

masvingo_dests = ["Morgenster", "Chaka", "Chivi", "Gutu", "Jerera", "Zaka", "Triangle", "Chiredzi", "Mwenezi", "Ngundu"]
add_routes("Masvingo", masvingo_dests, ["", "Nemamwa", "Mashava", "Renco Mine"])

bulawayo_dests = ["Tsholotsho", "Lupane", "Binga", "Nkayi", "Maphisa", "Filabusi", "Esigodini", "Matopos", "Kezi", "Tjimali"]
add_routes("Bulawayo", bulawayo_dests, ["", "Khami", "Ntabazinduna"])

mutare_dests = ["Murambinda", "Hauna", "Nyazura", "Headlands", "Odzi", "Watsomba", "Cashel Valley", "Mutasa"]
add_routes("Mutare", mutare_dests, ["", "Penhalonga", "Juliasdale"])

with open('database.js', 'w', encoding='utf-8') as f:
    f.write('const LOCAL_DB = ' + json.dumps(local_db, indent=2) + ';\n')
    f.write('const CROSSBORDER_DB = ' + json.dumps(crossborder_db, indent=2) + ';\n')

print("Database V5 Migration Successful!")
