import json
import random

with open('database.js', 'r', encoding='utf-8') as f:
    content = f.read()

json_str = content.replace('const LOCAL_DB = ', '').replace(';\nconst CROSSBORDER_DB = {};\n', '').split(';\nconst CROSSBORDER_DB = ')[0]
local_db = json.loads(json_str)

crossborder_db = {
    "Harare": {
        "stations": ["Roadport", "Highglen"],
        "destinations": {
            "Johannesburg": {
                "routes": [
                    {
                        "via": "Beatrice, Chivhu, Mvuma, Masvingo, Beitbridge, Musina, Polokwane, Pretoria",
                        "coaches": {
                            "Intercape": {
                                "departures": ["14:00", "18:00"],
                                "buses_available": 4,
                                "pricing": {
                                    "passenger": {"Adult": 45.0, "Child": 30.0, "Senior": 35.0},
                                    "parcel": {"docPrice": 10.0, "objBase": 20.0, "objPerKg": 5.0}
                                }
                            },
                            "Greyhound": {
                                "departures": ["15:30", "19:00"],
                                "buses_available": 2,
                                "pricing": {
                                    "passenger": {"Adult": 50.0, "Child": 35.0, "Senior": 40.0},
                                    "parcel": {"docPrice": 12.0, "objBase": 25.0, "objPerKg": 6.0}
                                }
                            }
                        }
                    }
                ]
            },
            "Lusaka": {
                "routes": [
                    {
                        "via": "Chinhoyi, Karoi, Makuti, Chirundu, Kafue",
                        "coaches": {
                            "City Link": {
                                "departures": ["06:00", "09:00"],
                                "buses_available": 3,
                                "pricing": {
                                    "passenger": {"Adult": 35.0, "Child": 25.0, "Senior": 30.0},
                                    "parcel": {"docPrice": 8.0, "objBase": 15.0, "objPerKg": 3.0}
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    "Bulawayo": {
        "stations": ["Renkin Bus Terminus", "City Hall"],
        "destinations": {
            "Francistown": {
                "routes": [
                    {
                        "via": "Plumtree, Ramokgwebana",
                        "coaches": {
                            "Eagle Liner": {
                                "departures": ["08:00", "14:00"],
                                "buses_available": 2,
                                "pricing": {
                                    "passenger": {"Adult": 20.0, "Child": 15.0, "Senior": 18.0},
                                    "parcel": {"docPrice": 5.0, "objBase": 10.0, "objPerKg": 2.0}
                                }
                            }
                        }
                    }
                ]
            },
            "Johannesburg": {
                "routes": [
                    {
                        "via": "Gwanda, Beitbridge, Musina, Polokwane, Pretoria",
                        "coaches": {
                            "Intercape": {
                                "departures": ["16:00"],
                                "buses_available": 1,
                                "pricing": {
                                    "passenger": {"Adult": 40.0, "Child": 28.0, "Senior": 32.0},
                                    "parcel": {"docPrice": 10.0, "objBase": 20.0, "objPerKg": 5.0}
                                }
                            }
                        }
                    }
                ]
            }
        }
    }
}

with open('database.js', 'w', encoding='utf-8') as f:
    f.write('const LOCAL_DB = ' + json.dumps(local_db, indent=2) + ';\n')
    f.write('const CROSSBORDER_DB = ' + json.dumps(crossborder_db, indent=2) + ';\n')

print("Cross border DB updated!")
