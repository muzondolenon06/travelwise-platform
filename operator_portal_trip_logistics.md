# Operator Portal: Trip Logistics & Manifest Management Implementation

## Overview
The Operator Portal (**Driver & Conductor Operations Console**) has been enhanced with interactive trip selection under the **Schedule for the Day** section, allowing operators to select and click on **T1** or **T2** (trips for a specific route and bus). Selecting a trip dynamically inspects and displays that journey's logistics and passenger manifest across all 7 required components.

---

## Key Features & Modifications

### 1. Interactive T1 / T2 Selection in "Schedule for the Day"
- **Clickable Header Controls**: Column headers for `T1` and `T2` under Departure Times feature interactive badge buttons with active indicator glows (`● T1 ACTIVE` / `● T2 ACTIVE`).
- **Clickable Departure Cells**: Every individual departure time cell (e.g., `07:30 AM`, `08:00 AM`, `01:00 PM`) for each route and departure terminal is interactive (`clickable-trip-cell`).
- **Dynamic State Synchronization**: Selecting T1 or T2 updates `authApp._selectedTrip`, highlights the active trip column and cell, updates the active trip badge, and scrolls smoothly to the **Trip Inspection Console**.
- **Weekly Schedule Integration**: Clicking any T1 or T2 departure time in the **Weekly Operating Schedule Matrix** closes the modal and switches to that trip in the main dashboard.

---

### 2. Comprehensive Trip Logistics Details (Items 1 – 7)

#### Item 1: Total Passengers for the Journey (Statement)
- Presented as a prominent executive statement card with verified live roster metadata:
  > *"The total number of passengers for this journey (Trip T1: Harare to Bulawayo) is **64 Passengers**."*
- Includes live operational chips: **Bus Capacity (65 Seats)**, **Seat Occupancy (98.5%)**, **Origin Terminals (4 Hubs)**, and **Drop Points (4 Cities)**.

#### Item 2: Terminal Point / Depart Point Log (Image 1 Table Format)
- Formatted matching Image 1 with dark navy header (`#09233f`) and deep blue table column headers (`#063b70`):
  - **Harare** (*rowspan 3*): Mbare (`10`), Boka (`15`), Market Square (`10`)
  - **Kadoma** (*rowspan 2*): Rank (`5`), Rimuka (`3`)
  - **Gweru** (*rowspan 2*): Camden (`10`), Rank (`7`)
  - **Kwekwe** (*rowspan 2*): Mbizo (`2`), Redcliff (`5`)

#### Item 3: Total Arrivals at Drop Points (Image 2 Table Format)
- Formatted matching Image 2 with dark navy title banner and light grey-blue column headers (`#e9eef3` with `#09233f` text):
  - **Kadoma** (*rowspan 2*): Rimuka (`4`), Rank (`2`)
  - **Kwekwe** (*rowspan 2*): Mbizo (`2`), Redcliff (`3`)
  - **Gweru** (*rowspan 2*): Camden (`4`), Rank (`3`)
  - **Bulawayo** (*rowspan 2*): Filabusi (`10`), Egodini (`15`)

#### Item 4: Passenger Volume O-D Pairs (Image 3 Table Format)
- Formatted matching Image 3 with header `Origin` | `Destination` | `No. of Passengers`:
  - `Harare → Kadoma`: **4**
  - `Harare → Kwekwe`: **6**
  - `Harare → Gweru`: **10**
  - `Harare → Bulawayo`: **20**
  - `Kadoma → Kwekwe`: **3**
  - `Kadoma → Gweru`: **4**
  - `Kadoma → Bulawayo`: **4**
  - `Kwekwe → Gweru`: **2**
  - `Kwekwe → Bulawayo`: **6**
  - `Gweru → Bulawayo`: **5**

#### Item 5: Ticket Prices O-D Pairs (Image 4 Table Format)
- Formatted matching Image 4 with grouped `Origin` column:
  - **Harare** (*rowspan 4*): Kadoma (`$8`), Kwekwe (`$10`), Gweru (`$12`), Bulawayo (`$15`)
  - **Kadoma** (*rowspan 3*): Kwekwe (`$3`), Gweru (`$5`), Bulawayo (`$10`)
  - **Kwekwe** (*rowspan 2*): Gweru (`$2`), Bulawayo (`$8`)
  - **Gweru** (*rowspan 1*): Bulawayo (`$5`)

#### Item 6: Parcel Consignments (Destinations & In-Progress Notice)
- Displays a prominent amber notification banner:
  > **🚧 SECTION IN PROGRESS (NOT FULLY DEVELOPED)**: Real-time QR scanner syncing and instant SMS notifications are under active development.
- Consignments table listing multiple parcels categorized by distinct destination depots:
  - `Kadoma Main Rank Depot` (Automotive Mechanical Spares)
  - `Kwekwe Redcliff Health Centre` (Pharmaceutical & Medical Supplies)
  - `Gweru Camden Transit Office` (Legal Dossiers & Notarial Records)
  - `Bulawayo Egodini Hub` (Commercial Fabric & Textile Bales)
  - `Bulawayo Renkini Warehouse` (Electronic Testing Equipment)
  - `Kadoma Main Rank Depot` (Mining Safety Gear)
- Each consignment is marked with an `In Progress (Beta)` badge and disabled intake controls.

#### Item 7: Booked Passengers Manifest Table (Name, Age, Gender)
- Contains columns: `Name` | `Age` | `Gender` | `Seat No.` | `Ticket ID` | `Origin → Destination` | `Boarding Status`.
- Real-time live search filter allowing operators to instantly search passengers by Name, Age, Gender, Ticket #, or Seat.
- Displays gender breakdown indicators: e.g. **Male: 35 | Female: 29**.

---

## Files Modified
1. [`auth.js`](file:///c:/Users/hp/Desktop/M.Nyax/Projects/Travel%20WISE%20App/auth.js):
   - Added `tripDatabase` containing complete trip data for Harare-Bulawayo (T1, T2) and Harare-Masvingo (T1, T2).
   - Added `selectTrip(route, tripId, busId)`, `switchTripDetailsTab(tab)`, `filterBookedPassengers()`, `printTripManifest()`, `renderScheduleTableHTML()`, and `renderTripDetailsView()`.
   - Updated `renderOperatorHomeView()` with dynamic schedule and trip inspection container.
   - Connected interactive triggers to the weekly schedule timetable modal.
2. [`styles.css`](file:///c:/Users/hp/Desktop/M.Nyax/Projects/Travel%20WISE%20App/styles.css):
   - Added styles for `.trip-col-header`, `.active-trip-th`, `.clickable-trip-cell`, `.active-cell`.
   - Added table styles `.transit-table-image1` and `.transit-table-image234` matching reference images 1-4.
   - Added styles for `.trip-statement-card`, `.parcel-dev-notice`, and `.passenger-manifest-table`.
3. [`tests/test_operator_trip_logistics.js`](file:///c:/Users/hp/Desktop/M.Nyax/Projects/Travel%20WISE%20App/tests/test_operator_trip_logistics.js):
   - 77 test cases covering all 7 requirements and interactive trip selection, passing with 100%.
