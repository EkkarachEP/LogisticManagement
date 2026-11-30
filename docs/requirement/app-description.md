<!-- Created: 2026-11-29 | Updated: 2026-11-29 -->

# Logistics App – Google Maps API Technical Guide

| | |
|---|---|
| **Version** | 1.0 |
| **Document Type** | Technical Specification & Integration Guide |
| **Project** | Logistics & Delivery Route Planning App |
| **Initial Scope** | 1 Vehicle / 20 Delivery Locations per Day |

## Table of Contents

1. Project Overview
2. System Workflow
3. System Architecture
4. Google Cloud Platform Setup
5. Google Maps Platform APIs
6. Maps SDK
7. Places API
8. Geocoding API
9. Routes API
10. Route Optimization API
11. Google Maps URLs
12. API Request & Response Summary
13. Route Optimization Logic
14. API Billing & Pricing
15. Database Design
16. Backend Architecture
17. Security & API Key Management
18. Recommended Application Screens
19. Delivery Status Management
20. Development Roadmap
21. Important Technical Considerations
22. Official Documentation

---

## 1. Project Overview

### 1.1 Project Objective

Develop a Logistics Application that allows an administrator to:

- Select a delivery vehicle.
- Select delivery locations for the day.
- Automatically calculate the best delivery sequence.
- Display all delivery locations on a map.
- Optimize the delivery route.
- Send the optimized route to Google Maps.
- Allow drivers to navigate to each destination.
- Track delivery progress.
- Update delivery statuses.

The initial version will support:

- 1 delivery vehicle.
- 1 starting location (warehouse).
- 20 delivery locations per day.
- Optional return to warehouse.
- Google Maps navigation.

### 1.2 Main Concept

The application will act as the central logistics management system.

Google Maps will be responsible for:

- Displaying maps.
- Searching for locations.
- Calculating road routes.
- Providing navigation.

The application itself will manage:

- Vehicles.
- Customers.
- Delivery assignments.
- Delivery sequences.
- Delivery statuses.
- Daily reports.

---

## 2. System Workflow

### 2.1 Daily Delivery Workflow

1. Admin opens the application.
2. Admin selects a vehicle.
   Example: Vehicle ID `TRUCK-001` · Vehicle Name `Truck 01` · Driver `Driver A`
3. Admin selects delivery locations.
   Example: Warehouse (Starting Point), Customer A, Customer B, Customer C … Customer T — total 20 delivery locations.
4. Admin clicks **Optimize Route**.
5. Backend sends a route calculation request to Google.
6. Google returns:
   - Optimized waypoint order.
   - Total distance.
   - Estimated duration.
   - Route polyline.
7. Application displays the optimized route.
8. Driver clicks **Start Delivery**.
9. Application opens Google Maps for navigation.
10. Driver completes each delivery and updates the status.
11. Application records completed deliveries.

---

## 3. System Architecture

Recommended architecture:

```text
                  LOGISTICS APP
                       |
                       |
                Mobile Application
                       |
                       |
                   Backend API
                       |
              -------------------
              |                 |
           Database         Google APIs
              |                 |
       ----------------    --------------
       |       |      |    |     |      |
    Vehicle Customer Delivery Maps Places Routes
    Data    Data    Data   SDK  API    API
```

### 3.1 Recommended Technology Stack

| Component | Recommended Technology |
|---|---|
| Mobile Application | Flutter |
| Backend | Node.js |
| Database | PostgreSQL |
| Map Display | Google Maps SDK |
| Location Search | Google Places API |
| Address Conversion | Geocoding API |
| Route Calculation | Google Routes API |
| Advanced Optimization | Route Optimization API |
| Navigation | Google Maps URLs |
| Hosting | Google Cloud Run |
| Authentication | Firebase Authentication |

---

## 4. Google Cloud Platform Setup

### 4.1 Create Google Cloud Account

URL: https://console.cloud.google.com/

Steps:

1. Sign in with Google Account.
2. Open Google Cloud Console.
3. Select New Project.
4. Create project.

Recommended project name: `Logistics-Delivery-App`

### 4.2 Enable Billing

1. Open Billing.
2. Create or select a Billing Account.
3. Link the Billing Account to the project.
4. Configure a budget alert.

> **Important:** Google Maps Platform uses pay-as-you-go billing.
> Enabling Billing does not mean every API request is immediately charged. Charges depend on usage, SKU and applicable free usage thresholds.

### 4.3 Enable Required APIs

Open: https://console.cloud.google.com/google/maps-apis/api-list

Enable the following services as needed:

- Maps SDK for Android.
- Maps SDK for iOS.
- Places API (New).
- Routes API.
- Geocoding API.

Route Optimization API is an optional additional service.

### 4.4 Create API Key

Open: https://console.cloud.google.com/google/maps-apis/credentials

Steps:

1. Select Create Credentials.
2. Select API Key.
3. Copy the generated key.
4. Configure Application Restrictions.
5. Configure API Restrictions.

> Never expose unrestricted API keys in public repositories.

---

## 5. Google Maps Platform APIs

The system will use the following services.

| API | Purpose | Priority |
|---|---|---|
| Maps SDK | Display Google Maps | High |
| Places API | Search customer locations | High |
| Geocoding API | Convert addresses to GPS coordinates | Medium |
| Routes API | Calculate delivery routes | High |
| Route Optimization API | Advanced delivery optimization | Optional |
| Google Maps URLs | Open navigation | High |

---

## 6. Maps SDK

### 6.1 Purpose

Maps SDK displays Google Maps inside the Logistics application.

Features:

- Display warehouse location.
- Display customer locations.
- Display multiple map markers.
- Display delivery numbers.
- Display route polylines.
- Zoom and pan.
- Show current vehicle location.

### 6.2 Important Map Parameters

| Parameter | Description |
|---|---|
| latitude | Map center latitude |
| longitude | Map center longitude |
| zoom | Zoom level |
| mapType | Map display type |
| markers | Map markers |
| polylines | Route lines |

Example application configuration:

```json
{
  "latitude": 13.7563,
  "longitude": 100.5018,
  "zoom": 12,
  "mapType": "normal"
}
```

These are illustrative application configuration values, not a direct HTTP request to Maps SDK.

### 6.3 Billing

Maps SDK billing is generally based on map loads.

Displaying multiple markers on the same map does not automatically mean one billable event per marker.

---

## 7. Places API

### 7.1 Purpose

Places API allows users to search for delivery locations.

Example: Admin searches `CentralWorld Bangkok` → Google returns matching places.

The application can save the selected place into its customer database.

### 7.2 Main Places API Features

- Text Search.
- Nearby Search.
- Autocomplete.
- Place Details.

### 7.3 Important Parameters

| Parameter | Description |
|---|---|
| textQuery | Search text |
| locationBias | Preferred search area |
| includedType | Place type filter |
| maxResultCount | Maximum results |
| languageCode | Response language |
| regionCode | Region preference |
| fields | Requested response fields |

Parameters vary by endpoint.

### 7.4 Example Text Search Request

Endpoint:

```http
POST https://places.googleapis.com/v1/places:searchText
```

Headers:

```http
Content-Type: application/json
X-Goog-Api-Key: YOUR_API_KEY
X-Goog-FieldMask: places.id,places.displayName,places.formattedAddress,places.location
```

Body:

```json
{
  "textQuery": "CentralWorld Bangkok",
  "languageCode": "th",
  "regionCode": "TH",
  "maxResultCount": 5
}
```

### 7.5 Example Response

```json
{
  "places": [
    {
      "id": "PLACE_ID",
      "displayName": {
        "text": "CentralWorld"
      },
      "formattedAddress": "Bangkok, Thailand",
      "location": {
        "latitude": 13.7466,
        "longitude": 100.5393
      }
    }
  ]
}
```

### 7.6 Recommended Database Fields

Save:

- Place ID.
- Customer name.
- Address.
- Latitude.
- Longitude.
- Contact information.

> **Important:** Do not search for the same customer address every day if its coordinates are already saved.
>
> Review Google's Places API storage and attribution policies before implementing long-term storage of Places content.

---

## 8. Geocoding API

### 8.1 Purpose

Geocoding converts a human-readable address into geographic coordinates.

Input: `CentralWorld, Bangkok, Thailand`

Output:

```json
{
  "lat": 13.7466,
  "lng": 100.5393
}
```

Reverse geocoding performs the opposite operation: coordinates to a readable address.

### 8.2 Important Parameters

| Parameter | Description |
|---|---|
| address | Address to convert |
| place_id | Place identifier |
| latlng | Coordinates for reverse geocoding |
| components | Component restrictions |
| language | Response language |
| region | Region preference |

### 8.3 Example Request

```http
GET https://maps.googleapis.com/maps/api/geocode/json
```

Query parameters:

```text
address=CentralWorld,Bangkok,Thailand
language=th
region=th
key=YOUR_API_KEY
```

### 8.4 Example Response

```json
{
  "results": [
    {
      "formatted_address": "CentralWorld, Bangkok, Thailand",
      "geometry": {
        "location": {
          "lat": 13.7466,
          "lng": 100.5393
        }
      },
      "place_id": "PLACE_ID"
    }
  ],
  "status": "OK"
}
```

### 8.5 Recommended Usage

Use Geocoding when:

- Adding a new customer.
- Updating a customer address.
- Converting manually entered addresses.

Store validated coordinates in the application database.

Do not repeatedly geocode unchanged addresses.

Check Google's current Geocoding caching and storage terms.

---

## 9. Routes API

### 9.1 Purpose

Routes API calculates road routes between locations.

For our Logistics application, this API is responsible for calculating the delivery route.

The important feature is `optimizeWaypointOrder` — this allows Google to rearrange intermediate waypoints to find an optimized order.

### 9.2 Example Scenario

- Vehicle: `TRUCK-001`
- Starting location: Warehouse Bangkok
- Delivery locations: Customer A, Customer B, Customer C, Customer D … Customer T
- Total: 20 delivery locations.

The application sends the starting location, delivery locations and ending location to Google.

Google calculates the route and returns an optimized waypoint order.

### 9.3 Important Parameters

| Parameter | Type | Description |
|---|---|---|
| origin | Object | Starting location |
| destination | Object | Ending location |
| intermediates | Array | Intermediate locations |
| travelMode | Enum | Transportation mode |
| routingPreference | Enum | Routing preference |
| departureTime | Timestamp | Departure time |
| optimizeWaypointOrder | Boolean | Optimize waypoint sequence |
| routeModifiers | Object | Route restrictions |
| languageCode | String | Response language |
| units | Enum | Distance units |
| polylineQuality | Enum | Polyline precision |

### 9.4 Origin

Starting location.

```json
{
  "location": {
    "latLng": {
      "latitude": 13.7563,
      "longitude": 100.5018
    }
  }
}
```

### 9.5 Destination

Ending location.

If the vehicle returns to the warehouse, use the warehouse coordinates as the destination.

If the vehicle does not return to the warehouse, the destination must be a defined final location.

> **Important:** Routes API does not automatically choose an arbitrary delivery location as the final destination when the vehicle does not return to its starting point.
>
> For a flexible endpoint, consider Route Optimization API.

### 9.6 Intermediates

This array contains delivery locations between the origin and destination.

```json
[
  {
    "location": {
      "latLng": {
        "latitude": 13.7300,
        "longitude": 100.5300
      }
    }
  },
  {
    "location": {
      "latLng": {
        "latitude": 13.7200,
        "longitude": 100.5400
      }
    }
  }
]
```

The real application will include 20 delivery locations.

### 9.7 Travel Mode

Possible values include:

- `DRIVE`
- `BICYCLE`
- `WALK`
- `TWO_WHEELER`, where supported

For delivery trucks, use `DRIVE`.

### 9.8 Routing Preference

Possible values:

- `TRAFFIC_UNAWARE`
- `TRAFFIC_AWARE`
- `TRAFFIC_AWARE_OPTIMAL`

Traffic-aware routing can help estimate travel time using traffic conditions.

Check the applicable SKU and feature requirements before selecting the routing preference.

### 9.9 Optimize Waypoint Order

```json
{
  "optimizeWaypointOrder": true
}
```

Google can rearrange the intermediate waypoints.

> **Important:** The response contains `optimizedIntermediateWaypointIndex` — an array of indexes that indicates the optimized order of the original intermediate locations.
>
> The backend must use these indexes to reorder the delivery locations.

### 9.10 Complete Example Request

Scenario:

- Start at warehouse.
- Deliver to 20 locations.
- Return to warehouse.
- Optimize delivery order.

Endpoint:

```http
POST https://routes.googleapis.com/directions/v2:computeRoutes
```

Headers:

```http
Content-Type: application/json
X-Goog-Api-Key: YOUR_API_KEY
X-Goog-FieldMask: routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.optimizedIntermediateWaypointIndex
```

Body structure:

```json
{
  "origin": {
    "location": {
      "latLng": {
        "latitude": 13.7563,
        "longitude": 100.5018
      }
    }
  },
  "destination": {
    "location": {
      "latLng": {
        "latitude": 13.7563,
        "longitude": 100.5018
      }
    }
  },
  "intermediates": [
    {
      "location": {
        "latLng": {
          "latitude": 13.7300,
          "longitude": 100.5300
        }
      }
    },
    {
      "location": {
        "latLng": {
          "latitude": 13.7200,
          "longitude": 100.5400
        }
      }
    }
  ],
  "travelMode": "DRIVE",
  "optimizeWaypointOrder": true,
  "languageCode": "th",
  "units": "METRIC"
}
```

The example contains two intermediate locations to keep it readable. The production application must include all 20 locations.

> **Note:** Routes API has a maximum of 25 intermediate waypoints in the applicable Compute Routes request.
> For the 20-stop scenario, the waypoint count is within the documented limit.

### 9.11 Example Response

```json
{
  "routes": [
    {
      "optimizedIntermediateWaypointIndex": [
        1,
        0
      ],
      "distanceMeters": 25000,
      "duration": "3600s",
      "polyline": {
        "encodedPolyline": "ENCODED_POLYLINE"
      }
    }
  ]
}
```

This is an illustrative response.

| Response Field | Description |
|---|---|
| optimizedIntermediateWaypointIndex | Optimized delivery sequence |
| distanceMeters | Total route distance |
| duration | Estimated travel duration |
| encodedPolyline | Encoded route geometry |

The backend uses the optimized indexes to generate the final delivery sequence.

### 9.12 Routes API Waypoint Limits and Billing

Important distinction:

- Up to 10 intermediate waypoints: Routes Essentials may apply if other request conditions qualify.
- 11–25 intermediate waypoints: Routes Pro generally applies.
- Waypoint optimization itself also changes the applicable SKU.

Therefore, our 20-stop optimized route should be budgeted using the applicable **Routes Pro** pricing.

Do not assume every Routes API request uses Essentials.

Official documentation: https://developers.google.com/maps/documentation/routes

---

## 10. Route Optimization API

### 10.1 Purpose

Route Optimization API is designed for more advanced logistics planning.

It is useful when delivery planning includes:

- Multiple vehicles.
- Vehicle capacities.
- Delivery time windows.
- Driver working hours.
- Pickup and delivery tasks.
- Delivery duration.
- Operating costs.

### 10.2 Routes API vs Route Optimization API

| Feature | Routes API | Route Optimization API |
|---|---|---|
| Calculate route | Yes | Yes |
| Reorder waypoints | Yes | Yes |
| Multiple vehicles | Not a fleet assignment optimizer | Yes |
| Vehicle capacity | No advanced fleet assignment | Yes |
| Delivery time windows | Limited route-level scheduling | Yes |
| Driver working hours | No advanced fleet scheduling | Yes |
| Delivery assignment | Application-managed | Optimization-managed |

### 10.3 Important Parameters

Route Optimization API uses a model containing vehicles and shipments.

| Parameter | Description |
|---|---|
| model | Optimization model |
| vehicles | Vehicle definitions |
| shipments | Delivery tasks |
| startLocation | Vehicle start location |
| endLocation | Vehicle end location |
| startTimeWindows | Vehicle operating window |
| timeWindows | Delivery time window |
| loadDemands | Required vehicle capacity |
| costPerKilometer | Distance cost |
| costPerHour | Time cost |

The actual API uses a structured model with nested objects, not simply these names as top-level request parameters.

### 10.4 Recommended Use

For our first version: **Use Routes API first.**

Consider Route Optimization API when the business requires more advanced logistics constraints.

Official documentation: https://developers.google.com/maps/documentation/route-optimization

---

## 11. Google Maps URLs

### 11.1 Purpose

Google Maps URLs open Google Maps for navigation.

This is not the same as calling Routes API.

The application can calculate the route first, then construct a Google Maps URL using the optimized order.

### 11.2 Parameters

| Parameter | Description |
|---|---|
| api | Must be 1 |
| origin | Starting location |
| destination | Final location |
| waypoints | Intermediate locations |
| travelmode | Transportation mode |
| dir_action | Navigation action |

### 11.3 Example URL

```text
https://www.google.com/maps/dir/?api=1
&origin=13.7563,100.5018
&destination=13.7300,100.5300
&travelmode=driving
```

The production application should URL-encode values and construct the URL using the optimized delivery sequence.

### 11.4 Important Limitation

Google Maps URLs have waypoint limits that vary by platform.

Mobile browsers and Google Maps apps may support fewer waypoints than desktop.

For 20 delivery locations, do not assume a single Google Maps URL can navigate all stops on every device.

Recommended implementation:

1. Show all 20 stops in our application.
2. Calculate the complete route.
3. Save the optimized sequence.
4. Navigate to the next delivery stop.
5. After completion, open Google Maps for the next stop.
6. Continue until all deliveries are completed.

This also makes delivery status management easier.

Official documentation: https://developers.google.com/maps/documentation/urls/get-started

---

## 12. API Request and Response Summary

| API | Main Request Data | Main Response Data |
|---|---|---|
| Maps SDK | Map configuration | Rendered map |
| Places API | Search query | Place details |
| Geocoding API | Address or coordinates | Coordinates or address |
| Routes API | Origin, destination, intermediates | Route, distance, duration, optimized indexes |
| Route Optimization API | Vehicles, shipments, constraints | Optimized delivery plan |
| Google Maps URLs | Origin, destination, waypoints | Opens navigation |

---

## 13. Route Optimization Logic

### 13.1 Example

Initial order: Customer A → Customer B → Customer C → Customer D

Optimized order: Customer C → Customer A → Customer D → Customer B

The actual result depends on the road network and routing conditions.

### 13.2 Important Optimization Concept

Do not assume that choosing the geographically nearest next stop always produces the shortest overall route.

The objective should be to optimize the entire route based on road distance or travel time.

### 13.3 Traffic Considerations

If traffic-aware routing is required, configure the applicable routing preference and departure time.

Traffic estimates can change during the day.

A route calculated in the morning may no longer be optimal later.

---

## 14. API Billing and Pricing

Google Maps Platform uses pay-as-you-go pricing.

Billing depends on the service SKU.

The free usage threshold is separate for each applicable SKU.

The commonly referenced 10,000 monthly free usage threshold applies to eligible Essentials SKUs, not universally to every Maps API service.

Always verify current pricing. Official pricing: https://mapsplatform.google.com/pricing/

### 14.1 Maps SDK

Billing is generally based on map loads. It is not charged once for every marker.

Example: One map displaying 20 customer markers is not automatically 20 map loads.

### 14.2 Places API

Places has multiple SKUs, including:

- Autocomplete.
- Text Search.
- Nearby Search.
- Place Details.

Each request may trigger different billable SKUs depending on the endpoint, requested fields and applicable session rules.

### 14.3 Geocoding API

Billing is based on geocoding requests and applicable SKU.

One address conversion is generally one geocoding request.

### 14.4 Routes API

For Compute Routes: one successful billable Compute Routes call is generally one billable event for the applicable SKU.

The number of waypoints does not automatically multiply the request count.

However, waypoint count and advanced features can change the SKU.

### 14.5 Example: One Vehicle and 20 Stops

Assumptions:

- One vehicle.
- 20 delivery locations.
- 26 working days per month.
- One route optimization request per day.
- One map load per day.

| Service | Monthly Usage |
|---|---|
| Maps SDK | 26 map loads |
| Routes API | 26 requests |
| Places API | Depends on search activity |
| Geocoding API | Depends on new or updated addresses |

If the 20 customer locations are already saved, the application does not need to search or geocode all 20 locations every day.

### 14.6 Example of Repeated Route Requests

If the administrator recalculates the route three times per day:

3 requests × 26 days = 78 monthly route requests.

This is 78 requests, not 78 × 20 stops.

### 14.7 Routes SKU Warning

For 20 intermediate waypoints with waypoint optimization, budget for **Routes Pro** rather than Routes Essentials.

Do not calculate the price using Essentials rates.

Check the current Routes Pro rate card and applicable free usage threshold.

### 14.8 Cost Control

Recommended practices:

- Save customer coordinates.
- Avoid repeated searches.
- Calculate the route only when necessary.
- Cache route results appropriately.
- Set Google Cloud budget alerts.
- Restrict API keys.
- Monitor billing reports.

> Billing alerts are notifications, not guaranteed spending caps.

---

## 15. Database Design

Recommended database structure.

### 15.1 Vehicles Table

```sql
CREATE TABLE vehicles (
    id SERIAL PRIMARY KEY,
    vehicle_code VARCHAR(50) UNIQUE,
    vehicle_name VARCHAR(100),
    plate_number VARCHAR(50),
    driver_name VARCHAR(100),
    status VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 15.2 Customers Table

```sql
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(150),
    address TEXT,
    place_id VARCHAR(255),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 15.3 Delivery Jobs Table

```sql
CREATE TABLE delivery_jobs (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER REFERENCES vehicles(id),
    customer_id INTEGER REFERENCES customers(id),
    delivery_date DATE,
    sequence_number INTEGER,
    status VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 15.4 Routes Table

```sql
CREATE TABLE routes (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER REFERENCES vehicles(id),
    route_date DATE,
    start_latitude DOUBLE PRECISION,
    start_longitude DOUBLE PRECISION,
    end_latitude DOUBLE PRECISION,
    end_longitude DOUBLE PRECISION,
    total_distance_meters BIGINT,
    estimated_duration_seconds BIGINT,
    optimized BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Additional tables should be considered for:

- Route stops.
- Delivery photos.
- Driver location history.
- Proof of delivery.
- Route optimization history.

---

## 16. Backend Architecture

Recommended backend endpoints:

| Endpoint | Method | Purpose |
|---|---|---|
| `/vehicles` | GET | List vehicles |
| `/vehicles` | POST | Create vehicle |
| `/customers` | GET | List customers |
| `/customers` | POST | Create customer |
| `/deliveries` | GET | List delivery jobs |
| `/deliveries` | POST | Create delivery job |
| `/routes/optimize` | POST | Optimize route |
| `/routes/:id` | GET | Get route details |
| `/deliveries/:id/status` | PATCH | Update delivery status |
| `/deliveries/:id/proof` | POST | Upload delivery proof |

### 16.1 Route Optimization Endpoint

```http
POST /routes/optimize
```

Application request:

```json
{
  "vehicleId": "TRUCK-001",
  "deliveryDate": "2026-11-22",
  "returnToWarehouse": true,
  "deliveryIds": [
    101,
    102,
    103,
    104
  ]
}
```

The backend will:

1. Load the vehicle.
2. Load the warehouse coordinates.
3. Load delivery locations.
4. Validate coordinates.
5. Construct Google Routes API request.
6. Call Google Routes API.
7. Read optimized waypoint indexes.
8. Reorder delivery jobs.
9. Save route results.
10. Return the optimized route to the application.

> **Important:** The example contains four delivery IDs for readability. The production application can submit all 20 delivery IDs.

### 16.2 Security Recommendation

Do not call sensitive Google APIs directly from an unrestricted mobile application key.

Use the backend for route calculations and keep server-side API keys in a secure secret manager.

---

## 17. Security and API Key Management

Recommended API key configuration:

**Mobile Application Key** — restrict to:

- Android package and signing certificate, or
- iOS bundle identifier.

Allow only the necessary mobile SDKs.

**Backend API Key** — restrict to:

- Appropriate server environment.
- Specific required APIs.
- Server IP addresses where applicable and supported.

Do not put server-side keys in:

- Mobile source code.
- Public GitHub repositories.
- Frontend JavaScript.
- Public configuration files.

Additional security:

- Use HTTPS.
- Authenticate drivers.
- Validate all route requests.
- Apply rate limits.
- Monitor API usage.
- Configure billing alerts.

---

## 18. Recommended Application Screens

### 18.1 Vehicle Selection

Display:

- Vehicle name.
- Plate number.
- Driver.
- Vehicle availability.

### 18.2 Delivery Location Selection

Display:

- Customer name.
- Address.
- Search function.
- Map preview.
- Selection checkbox.

### 18.3 Route Planning

Display:

- Warehouse location.
- All selected delivery locations.
- Optimize Route button.
- Route distance.
- Estimated travel time.
- Optimized delivery sequence.

### 18.4 Driver Navigation

Display:

- Current delivery.
- Next delivery.
- Remaining stops.
- Navigation button.
- Delivery status.

### 18.5 Delivery Completion

Driver can:

- Mark as Delivered.
- Mark as Failed.
- Upload proof photo.
- Add delivery notes.
- Record recipient information.

---

## 19. Delivery Status Management

Recommended statuses:

| Status | Meaning |
|---|---|
| `PENDING` | Waiting for delivery |
| `ASSIGNED` | Assigned to a vehicle |
| `IN_TRANSIT` | Driver is on the way |
| `ARRIVED` | Driver has arrived |
| `DELIVERED` | Successfully delivered |
| `FAILED` | Delivery unsuccessful |
| `CANCELLED` | Delivery cancelled |

Example:

```json
{
  "deliveryId": 101,
  "status": "DELIVERED",
  "completedAt": "2026-11-22T10:30:00+07:00",
  "notes": "Received by customer"
}
```

---

## 20. Development Roadmap

### Phase 1: Basic Prototype

- Create Google Cloud Project.
- Configure Google Maps APIs.
- Create mobile application.
- Display Google Maps.
- Add customer locations.
- Select delivery locations.

### Phase 2: Route Optimization

- Build backend route endpoint.
- Connect Routes API.
- Implement waypoint optimization.
- Display optimized sequence.
- Display route polyline.
- Calculate distance and duration.

### Phase 3: Driver Operations

- Implement driver login.
- Implement navigation.
- Add delivery status.
- Add proof of delivery.
- Record completion time.

### Phase 4: Management Dashboard

- Daily delivery reports.
- Vehicle management.
- Customer management.
- Delivery history.
- Route history.

### Phase 5: Advanced Logistics

- Multiple vehicles.
- Automatic delivery assignment.
- Vehicle capacity constraints.
- Delivery time windows.
- Live vehicle tracking.
- Advanced Route Optimization API.

---

## 21. Important Technical Considerations

### 21.1 One Request Does Not Mean One Stop

For a route request containing 1 origin, 20 intermediate delivery locations and 1 destination, the Compute Routes operation can be one billable request.

It is not automatically 22 requests.

However, waypoint count and optimization features affect the applicable SKU.

### 21.2 Routes API Waypoint Limit

Compute Routes supports up to 25 intermediate waypoints under the applicable request limits.

Our 20-stop use case is within that limit.

### 21.3 Optimized Route Does Not Equal Nearest-Neighbor Only

The optimization should consider the overall route rather than simply selecting the closest next point.

### 21.4 Navigation and Route Calculation Are Different

Routes API calculates the route. Google Maps URLs open navigation.

Opening a Google Maps URL does not automatically trigger another Compute Routes API call from our backend.

### 21.5 Google Maps URL Waypoint Limit

A single navigation URL may not support all 20 stops on every platform.

For reliability, navigate one stop at a time using the saved optimized delivery sequence.

### 21.6 Traffic

Route calculations should use appropriate traffic-aware options when real-time traffic is important.

The estimated duration can change throughout the day.

### 21.7 Return to Warehouse

The system should allow the administrator to choose:

- Return to warehouse.
- Finish at the last delivery location.

This affects the route optimization design.

---

## 22. Official Documentation

| Resource | URL |
|---|---|
| Google Cloud Console | https://console.cloud.google.com/ |
| Google Maps Platform Pricing | https://mapsplatform.google.com/pricing/ |
| Maps SDK | https://developers.google.com/maps/documentation |
| Places API | https://developers.google.com/maps/documentation/places/web-service |
| Geocoding API | https://developers.google.com/maps/documentation/geocoding/overview |
| Routes API | https://developers.google.com/maps/documentation/routes |
| Route Optimization API | https://developers.google.com/maps/documentation/route-optimization |
| Google Maps URLs | https://developers.google.com/maps/documentation/urls/get-started |
| Google Maps Platform Billing | https://developers.google.com/maps/billing-and-pricing/overview |

---

## Final Recommendation

For the initial Logistics application, use the following architecture:

- Flutter for the mobile application.
- Node.js for the backend.
- PostgreSQL for the database.
- Maps SDK for map display.
- Places API for customer location search.
- Geocoding API for address conversion when required.
- Routes API for the initial 20-stop route calculation.
- Google Maps URLs for driver navigation.

Start with:

- 1 vehicle.
- 1 warehouse.
- 20 delivery locations.
- 1 daily route optimization.
- Delivery status tracking.
- Optional return to warehouse.

Use Routes API first, and introduce Route Optimization API when advanced logistics requirements become necessary.

**Core Principle:** The Logistics Application should own the delivery management workflow. Google Maps should provide mapping, routing and navigation services.

This architecture provides a foundation that can later scale from one vehicle to a larger delivery fleet.
