import json

with open('database.js', 'r', encoding='utf-8') as f:
    content = f.read()

json_str = content.replace('const LOCAL_DB = ', '').replace(';\nconst CROSSBORDER_DB = {};\n', '')
local_db = json.loads(json_str)

real_stations = {
    "Harare": ["Mbare Musika", "Roadport", "Showgrounds", "Boka"],
    "Bulawayo": ["Renkin Bus Terminus", "City Hall"],
    "Mutare": ["Sakubva Musika", "Downtown Rank"],
    "Gweru": ["Kudzanai Bus Terminus", "Town View"],
    "Masvingo": ["Mucheke Terminus", "Exor", "Croco Motors"],
    "Kwekwe": ["Kwekwe Terminus", "Amaveni"],
    "Victoria Falls": ["Chinotimba Rank", "City Center"],
    "Chinhoyi": ["Chinhoyi Main Rank"],
    "Kadoma": ["Rimuka Terminus", "Kadoma City Rank"],
    "Chegutu": ["Chegutu Rank"],
    "Zvishavane": ["Mandava Terminus"],
    "Gwanda": ["Gwanda Main Rank"],
    "Kariba": ["Nyamhunga Terminus"],
    "Gokwe": ["Gokwe Center Rank"],
    "Rusape": ["Vengere Terminus"],
    "Marondera": ["Marondera Rank"],
    "Beitbridge": ["Dulivhadzimu Terminus"],
    "Hwange": ["Hwange Colliery Rank"]
}

for city, city_data in local_db.items():
    if city in real_stations:
        city_data['stations'] = real_stations[city]
    else:
        # Give a realistic sounding generic name based on the city
        city_data['stations'] = [f"{city} Main Rank", f"{city} Terminus"]

with open('database.js', 'w', encoding='utf-8') as f:
    f.write('const LOCAL_DB = ' + json.dumps(local_db, indent=2) + ';\nconst CROSSBORDER_DB = {};\n')

print("Realistic stations updated!")
