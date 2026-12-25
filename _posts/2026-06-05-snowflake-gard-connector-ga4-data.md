---
layout: post
title: "Snowflake + GA4 Raw Data: Setting Up the GARD Connector End-to-End"
author: "Extrodata Team"
category: "Data Engineering"
related_service: "/cloud-data-platforms/"
featured_image: "/assets/images/ga4-snowflake-hero.svg"
description: "A complete guide to connecting Google Analytics 4 raw event data to Snowflake using the GARD connector, from setup to downstream analytics."
reading_time: true
---

## What Is GA4 Raw Data?

Google Analytics 4 (GA4) shifted from session-based tracking to an **event-driven data model**. Every user interaction (page views, clicks, scrolls, video plays, purchases) is recorded as a discrete event with associated parameters.

The "raw" GA4 export (via BigQuery linkage) gives you the underlying `events` table in its native structure:

```json
{
  "event_name": "purchase",
  "event_timestamp": 1717420800000000,
  "event_params": [
    {"key": "transaction_id", "value": {"string_value": "TXN-98234"}},
    {"key": "value", "value": {"double_value": 149.99}},
    {"key": "currency", "value": {"string_value": "GBP"}}
  ],
  "user_pseudo_id": "1a2b3c4d",
  "platform": "WEB"
}
```

Unlike the GA4 UI reports (which are aggregated, and can be sampled on large queries), the raw BigQuery export is **unsampled, unaggregated, and contains every parameter**, which makes it the source of truth for advanced analytics.

### Why This Matters for Media & Advertising

| Capability | GA4 UI Reports | Raw BigQuery Export |
|---|---|---|
| Unsampled data | Can be sampled above 10M events per query (standard properties) | Yes |
| Custom event parameters | Limited | Full access |
| User-level attribution | GA4's built-in attribution models | Event-level, with your own model |
| Ad spend reconciliation | Inside GA4 only | SQL joins to any spend data you load |
| Incrementality testing | Not built in | Your own cohorts and holdout groups |
| Lookback windows | 30, 60 or 90 days (7 or 30 for first visits) | Any window your data covers |

<table class="comparison-table"></table>

For media buyers and performance marketers, raw GA4 data enables:

- **True last-touch and multi-touch attribution** by joining click IDs (`gclid`) and campaign IDs back to ad platform data. Google does not include `gbraid` and `wbraid` in the BigQuery export
- **Return on Ad Spend (ROAS)** calculated at the campaign, ad set, or keyword level as well as the channel level
- **Incrementality measurement** by comparing converted user cohorts against holdout groups
- **Customer Lifetime Value (CLV) modelling** using full event histories rather than aggregated sessions
- **Fraud detection** by analysing event patterns (impossible travel, bot signatures, velocity anomalies)

## What Is the GARD Connector?

**GARD** (Google Analytics Raw Data) is a **Snowflake Marketplace application** that automatically ingests event-level GA4 data from BigQuery into your Snowflake account. It connects to the [BigQuery Storage API](https://cloud.google.com/bigquery/docs/reference/storage/) and downloads data on a scheduled basis using Snowflake Tasks.

Key features:

- **Managed ingestion:** no Python environment, no cron jobs; runs natively inside Snowflake
- **Multiple export types:** supports Daily, Fresh Daily (GA360), Intraday (streaming), and User data tables
- **Automatic schema mapping:** creates flattened views alongside raw VARIANT tables
- **Incremental intraday loads:** near-real-time data with 8-hour default sync intervals
- **Configurable scheduling:** choose a preset interval or set a custom schedule

### Architecture Overview

<div class="diagram-container">
  <img src="/assets/images/gard-architecture-inline.svg" alt="GARD Connector architecture: GA4 Property flows to BigQuery, then through GARD Connector on Snowflake Marketplace into Snowflake Warehouse and Views, a fully managed pipeline with no Python or cron jobs required">
</div>

The connector temporarily owns the destination tables and views while installed. During uninstallation, ownership can be transferred to your own role so you retain the data.

## Prerequisites

Before installing the connector:

1. **GA4 property** with BigQuery linkage enabled (Admin → Product Linking → BigQuery Links)
2. **Google Cloud project** with the Cloud Resource Manager API enabled
3. **Snowflake account** (not a trial account, because connectors are blocked on trials due to external access security)
4. A user with **ACCOUNTADMIN** role, or a custom role with the required privileges listed below

### Required Snowflake Privileges

If you're not using ACCOUNTADMIN, your role needs:

- `EXECUTE TASK` and `EXECUTE MANAGED TASK` (with grant option)
- `EVENT_TABLE` enabled on the account
- Warehouse access: `CREATE WAREHOUSE`, or `OWNERSHIP`, or `USAGE` (with grant option)
- Database access: `CREATE DATABASE`, or `OWNERSHIP`, or `USAGE` (with grant option)
- Schema access: `CREATE SCHEMA`, plus `USAGE`, `CREATE TABLE`, `CREATE VIEW` (with grant option) on the destination schema
- `CREATE INTEGRATION` privilege (for authentication setup)

## Step 1: Link GA4 to BigQuery

1. In GA4, go to **Admin → Product Linking → BigQuery Links**
2. Click **Link** and select your Google Cloud project
3. Choose the export type(s):
   - **Daily:** `events_XXXXXX` tables, created once per day (standard properties are limited to 1 million events per day)
   - **Fresh Daily:** `events_fresh_XXXXXX` tables, refreshed up to hourly (GA360 only)
   - **Streaming:** `events_intraday_XXXXXX` table, continuous export throughout the day
   - **Users:** `users_XXXXXX` and `pseudonymous_users_XXXXXX` tables

It can take up to 24 hours for data to appear in BigQuery after enabling the link.

## Step 2: Configure Google Cloud Authentication

The GARD connector supports two authentication methods. Choose one:

### Option A: Service Account (recommended for production)

```bash
# Create the service account
gcloud iam service-accounts create ga4-snowflake-connector \
  --display-name="GA4 to Snowflake Connector" \
  --project=YOUR_PROJECT_ID

# Grant the three BigQuery roles the connector needs
for ROLE in bigquery.dataViewer bigquery.readSessionUser bigquery.jobUser; do
  gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
    --member="serviceAccount:ga4-snowflake-connector@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/$ROLE"
done

# Download the key file
gcloud iam service-accounts keys create sa-key.json \
  --iam-account=ga4-snowflake-connector@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

You'll need the **client email** and **private key** from this file during connector configuration.

### Option B: OAuth 2.0

1. In Google Cloud Console, go to **APIs & Services → Credentials**
2. Create an **OAuth client ID** (type: Web application)
3. Configure the authorized redirect URIs
4. Note the **Client ID** and **Client Secret** for connector configuration

## Step 3: Install the Connector from Snowflake Marketplace

1. Sign in to **Snowsight** as a user with ACCOUNTADMIN role
2. Navigate to **Marketplace → Snowflake Marketplace**
3. Search for **"Snowflake Connector for Google Analytics Raw Data"**
4. Click **Get**
5. In the dialog:
   - **Application name:** enter the database name for the connector instance (e.g., `SNOWFLAKE_CONNECTOR_FOR_GOOGLE_ANALYTICS_RAW_DATA`)
   - **Warehouse used for installation:** select a warehouse for the installation process only
6. Click **Get**, then **Open**

> The installation warehouse is separate from the warehouse the connector uses for data sync. You'll configure the sync warehouse in the next step.

## Step 4: Configure the Connector

Access the connector at **Apps → Snowflake Connector for Google Analytics Raw Data**. A configuration wizard will guide you through the setup.

### 4A: Warehouse, Database, Schema, and Role

The wizard creates these objects automatically, or you can specify existing ones:

| Field | Description |
|---|---|
| **Warehouse** | Dedicated warehouse for data sync (creates an X-Small by default) |
| **Destination Database** | Where GA4 data tables will land |
| **Destination Schema** | Where GA4 data tables and views will be created |
| **Role** | Custom role with read access to ingested data |

<table class="comparison-table"></table>

Click **Configure** when ready.

### 4B: Authentication

Select your authentication method and provide credentials:

**Service Account:**
- Upload the JSON key file, or manually enter:
  - **Client email:** the service account email address
  - **Private key:** paste the key content (remove `-----BEGIN PRIVATE KEY-----`, `-----END PRIVATE KEY-----`, and `\n` characters)

**OAuth 2.0:**
- **Client ID:** from Google Cloud credentials
- **Client Secret:** from Google Cloud credentials

Click **Connect**. If using OAuth, you'll be redirected to complete the Google authentication flow.

### 4C: Validate Source

The connector verifies it can access your GA4 data in BigQuery. On success, you proceed to data ingestion setup.

## Step 5: Set Up Data Ingestion

### Via Snowsight UI

1. Navigate to **Apps → Snowflake Connector for Google Analytics Raw Data**
2. Go to the **Data Sync** section
3. You'll see a list of all available GA4 properties in your authorised GCP project
4. Select the checkbox next to each property you want to ingest
5. Click **Start sync**

Each property triggers two loads:

- **Initial load:** ingests all historical data, running backwards from today to the earliest available date
- **Present load:** ingests current and future data going forward

### Via SQL (advanced)

```sql
-- Use the connector's installation database
USE DATABASE snowflake_connector_for_google_analytics_raw_data;

-- List available properties
CALL LIST_GA_PROPERTIES();

-- Grant connector access to destination schema
GRANT USAGE ON DATABASE dest_db TO APPLICATION snowflake_connector_for_google_analytics_raw_data;
GRANT USAGE ON SCHEMA dest_db.dest_schema TO APPLICATION snowflake_connector_for_google_analytics_raw_data;
GRANT CREATE TABLE ON SCHEMA dest_db.dest_schema TO APPLICATION snowflake_connector_for_google_analytics_raw_data;
GRANT CREATE VIEW ON SCHEMA dest_db.dest_schema TO APPLICATION snowflake_connector_for_google_analytics_raw_data;

-- Enable ingestion for a property (with initial historical load)
CALL ENABLE_PROPERTIES(
    PROJECT_ID => 'gcp_example_project',
    PROPERTY_IDS => ['12345678'],
    INITIAL_LOAD => TRUE,
    EXCLUDE_NULLS => TRUE
);

-- Enable without initial load (current data only)
CALL ENABLE_PROPERTIES(
    PROJECT_ID => 'gcp_example_project',
    PROPERTY_IDS => ['12345678'],
    INITIAL_LOAD => FALSE
);

-- Enable specific export types only
CALL ENABLE_PROPERTIES(
    PROJECT_ID => 'gcp_example_project',
    PROPERTY_IDS => ['12345678'],
    ENABLED_EXPORT_TYPES => ['DAILY', 'INTRADAY', 'USERS']
);
```

Available export types: `DAILY`, `FRESH_DAILY` (GA360 only), `INTRADAY`, `USERS`, `PSEUDONYMOUS_USERS`.

## Step 6: Understand the Data Model

For each GA4 property, the connector creates tables and corresponding flattened views in your destination schema:

<div class="diagram-container">
  <img src="/assets/images/gard-data-model.svg" alt="GARD data model showing raw tables with RAW, RUN_ID, SOURCE_TABLE_DATE, INGESTION_COMPLETE columns auto-creating flattened views with EVENT_DATE, EVENT_TIMESTAMP, EVENT_NAME, EVENT_PARAMS, USER_PSEUDO_ID columns, feeding downstream usage like ROAS dashboards, attribution models, ML features, CDP activation and funnel analysis">
</div>

### Raw Table Structure

Each raw table contains four columns:

| Column | Type | Description |
|---|---|---|
| `RAW` | VARIANT | Full event record as JSON |
| `RUN_ID` | VARIANT | ID of the ingestion process |
| `SOURCE_TABLE_DATE` | DATE | Source BigQuery table date |
| `INGESTION_COMPLETE` | BOOLEAN | Whether all data from that day has been loaded |

<table class="comparison-table"></table>

### Flattened Views

The connector automatically creates `__VIEW` suffix views that map the VARIANT data into proper columns (`EVENT_DATE`, `EVENT_TIMESTAMP`, `EVENT_NAME`, `EVENT_PARAMS`, etc.). These are refreshed daily.

> Views are only available for rows where `INGESTION_COMPLETE` is `TRUE`.

## Step 7: Configure Access for Your Team

```sql
-- Create a reader role
CREATE ROLE google_analytics_raw_data_reader_role;

-- Grant database and schema access
GRANT USAGE ON DATABASE dest_db TO ROLE google_analytics_raw_data_reader_role;
GRANT USAGE ON SCHEMA dest_db.dest_schema TO ROLE google_analytics_raw_data_reader_role;

-- Grant the connector's DATA_READER application role
GRANT APPLICATION ROLE SNOWFLAKE_CONNECTOR_FOR_GOOGLE_ANALYTICS_RAW_DATA.DATA_READER
  TO ROLE google_analytics_raw_data_reader_role;

-- Assign to users
GRANT ROLE google_analytics_raw_data_reader_role TO USER analyst_jane;
```

## Step 8: Verify the Data

```sql
-- Check row counts by date
SELECT
  SOURCE_TABLE_DATE AS event_date,
  COUNT(*) AS event_count,
  INGESTION_COMPLETE
FROM dest_db.dest_schema.ANALYTICS_12345
GROUP BY 1, 3
ORDER BY 1 DESC;

-- Query the flattened view for top events
SELECT
  EVENT_NAME,
  COUNT(*) AS occurrences
FROM dest_db.dest_schema.ANALYTICS_12345__VIEW
GROUP BY 1
ORDER BY 2 DESC
LIMIT 20;

-- Check click ID capture for attribution
SELECT
  SOURCE_TABLE_DATE AS event_date,
  COUNT(*) AS events_with_gclid
FROM dest_db.dest_schema.ANALYTICS_12345
WHERE RAW:collected_traffic_source:gclid::STRING IS NOT NULL
GROUP BY 1
ORDER BY 1 DESC;
```

## Ingestion Scheduling and Reloads

### Default Schedule

The connector runs a Snowflake Task that checks for new BigQuery tables every **8 hours** by default. You can adjust this:

```sql
-- Change sync interval to every 4 hours
CALL CONFIGURE_INGESTION_INTERVAL('EVERY_4_HOURS');

-- List the preset intervals
CALL LIST_SUPPORTED_INGESTION_INTERVALS();

-- Or set a custom schedule: cron expression (UTC) and interval in minutes
CALL CONFIGURE_CUSTOM_INGESTION_SCHEDULE('0 6 * * *', 1440);
```

### Intraday (Streaming) Behaviour

When the connector detects the latest intraday table in BigQuery, it switches to **incremental mode**, downloading new batches at the configured interval. It performs a final ingestion when:

- A next-day table appears in BigQuery, or
- 24 hours have passed since the first load for that table

A verification step checks for lost events (delayed >10 minutes) and triggers an automatic reload if needed.

### Manual Reloads

```sql
-- Reload all data for a property
CALL RELOAD_PROPERTY('12345678');

-- Reload a date range
CALL RELOAD_PROPERTY('12345678', '2026-05-01'::DATE, '2026-05-31'::DATE);

-- Reload a specific export type for a date range
CALL RELOAD_PROPERTY('12345678', 'DAILY', '2026-05-01'::DATE, '2026-05-31'::DATE);

-- Monitor ongoing reloads
SELECT * FROM PUBLIC.ONGOING_RELOADS;

-- Cancel a reload
CALL CANCEL_RELOAD_PROPERTY('<load_id>');
```

> Google can update daily tables for up to 72 hours after creation. The connector reloads each table after 72 hours to pick these changes up. Later updates require a manual reload.

## Using GA4 Data in Downstream Systems

### Build a Cleaned Events View

The flattened view gives you top-level columns. For one column per event parameter, read the raw table and flatten the `event_params` array. This view keeps one row per event:

```sql
CREATE OR REPLACE VIEW dest_db.dest_schema.CLEAN_EVENTS AS
SELECT
  ANY_VALUE(e.SOURCE_TABLE_DATE) AS event_date,
  TO_TIMESTAMP_NTZ(ANY_VALUE(e.RAW:event_timestamp::NUMBER), 6) AS event_timestamp,
  ANY_VALUE(e.RAW:event_name::STRING) AS event_name,
  ANY_VALUE(e.RAW:user_pseudo_id::STRING) AS user_pseudo_id,
  ANY_VALUE(e.RAW:platform::STRING) AS platform,
  -- One column per event parameter
  MAX(IFF(p.value:key::STRING = 'page_location', p.value:value:string_value::STRING, NULL)) AS page_url,
  MAX(IFF(p.value:key::STRING = 'page_title', p.value:value:string_value::STRING, NULL)) AS page_title,
  MAX(IFF(p.value:key::STRING = 'ga_session_id', p.value:value:int_value::NUMBER, NULL)) AS session_id,
  MAX(IFF(p.value:key::STRING = 'transaction_id', p.value:value:string_value::STRING, NULL)) AS transaction_id,
  MAX(IFF(p.value:key::STRING = 'currency', p.value:value:string_value::STRING, NULL)) AS currency,
  -- GA4 can store "value" as a double or an integer
  MAX(IFF(p.value:key::STRING = 'value',
      COALESCE(p.value:value:double_value::FLOAT, p.value:value:int_value::FLOAT), NULL)) AS event_value,
  -- Click ID collected with the event
  ANY_VALUE(e.RAW:collected_traffic_source:gclid::STRING) AS gclid,
  -- Last-click traffic source for the session
  ANY_VALUE(e.RAW:session_traffic_source_last_click:google_ads_campaign:campaign_id::STRING) AS campaign_id,
  ANY_VALUE(e.RAW:session_traffic_source_last_click:google_ads_campaign:campaign_name::STRING) AS campaign_name,
  ANY_VALUE(e.RAW:session_traffic_source_last_click:manual_campaign:source::STRING) AS source,
  ANY_VALUE(e.RAW:session_traffic_source_last_click:manual_campaign:medium::STRING) AS medium,
  ANY_VALUE(e.RAW:session_traffic_source_last_click:manual_campaign:term::STRING) AS term
FROM dest_db.dest_schema.ANALYTICS_12345 e,
LATERAL FLATTEN(input => e.RAW:event_params, OUTER => TRUE) p
WHERE e.INGESTION_COMPLETE
-- p.SEQ identifies the source row, so events are never merged together
GROUP BY p.SEQ;
```

### Join With Ad Spend Data

Load your ad spend data into Snowflake and join on campaign ID. Total each side before joining, so spend is not counted more than once. This example uses Google Ads, and assumes a daily spend table and a single currency:

```sql
-- ROAS by campaign, last 30 days
WITH revenue AS (
  SELECT
    campaign_id,
    SUM(event_value) AS revenue,
    COUNT(DISTINCT user_pseudo_id) AS purchasers
  FROM dest_db.dest_schema.CLEAN_EVENTS
  WHERE event_name = 'purchase'
    AND event_date >= DATEADD('day', -30, CURRENT_DATE())
  GROUP BY campaign_id
),
spend AS (
  SELECT
    campaign_id::STRING AS campaign_id,
    MAX(campaign_name) AS campaign_name,
    SUM(cost) AS ad_spend
  FROM marketing.google_ads_spend
  WHERE spend_date >= DATEADD('day', -30, CURRENT_DATE())
  GROUP BY 1
)
SELECT
  s.campaign_name,
  COALESCE(r.revenue, 0) AS revenue,
  s.ad_spend,
  COALESCE(r.purchasers, 0) AS purchasers,
  COALESCE(r.revenue, 0) / NULLIF(s.ad_spend, 0) AS roas
FROM spend s
LEFT JOIN revenue r
  ON r.campaign_id = s.campaign_id
ORDER BY roas DESC NULLS LAST;
```

### Conversion Funnel Analysis

```sql
-- Funnel: visit → product view → add to cart → purchase
-- Counts users who reached each step, without checking the order
WITH steps AS (
  SELECT
    USER_PSEUDO_ID,
    MAX(CASE WHEN EVENT_NAME = 'session_start' THEN 1 ELSE 0 END) AS visited,
    MAX(CASE WHEN EVENT_NAME = 'view_item' THEN 1 ELSE 0 END) AS viewed_product,
    MAX(CASE WHEN EVENT_NAME = 'add_to_cart' THEN 1 ELSE 0 END) AS added_to_cart,
    MAX(CASE WHEN EVENT_NAME = 'purchase' THEN 1 ELSE 0 END) AS purchased
  FROM dest_db.dest_schema.CLEAN_EVENTS
  WHERE EVENT_DATE >= DATEADD('month', -1, CURRENT_DATE())
  GROUP BY 1
)
SELECT
  SUM(visited) AS step_1_visited,
  SUM(viewed_product) AS step_2_viewed,
  SUM(added_to_cart) AS step_3_cart,
  SUM(purchased) AS step_4_purchase,
  SUM(purchased) * 100.0 / NULLIF(SUM(visited), 0) AS overall_conversion_rate
FROM steps;
```

### Feed Downstream Tools

With cleaned events in Snowflake, you can:

- **Build Looker / Tableau dashboards** directly against the `CLEAN_EVENTS` view
- **Power a semantic layer** (dbt metrics, MetricFlow) for consistent KPI definitions across tools
- **Export to a CDP** (Segment, RudderStack) for activation, e.g. to trigger email flows when a user abandons cart
- **Train ML models:** predict CLV, churn probability, or conversion likelihood using full event histories

## Cost Considerations

| Component | How it is charged | Notes |
|---|---|---|
| BigQuery daily export | No streaming charge | BigQuery storage is charged beyond the free tier |
| BigQuery streaming export | $0.05 per GB | About 600,000 events per GB, according to Google |
| BigQuery Storage Read API | Per volume of data read | Monthly free allowance; network charges can apply |
| Snowflake storage | Per TB per month | Rate depends on your region and contract |
| Snowflake compute | 1 credit per hour for an X-Small warehouse | Only while the warehouse is running; credit price depends on edition and region |
| Connector licensing | Check Marketplace | Confirm the current terms before you install |

Total cost depends mainly on event volume and sync frequency. A dedicated warehouse with a resource monitor makes the connector's compute easy to track and cap.

<table class="cost-table"></table>

## Known Limitations

- **GA4 only:** Universal Analytics is not and will not be supported
- **No trial accounts:** connectors are blocked on Snowflake trials
- **No government regions:** unavailable in restricted regions
- **One GCP project per property:** switching the export to a different project requires reinstalling the connector
- **Schema ownership:** the connector owns destination tables while installed; use the uninstall flow to transfer ownership if needed
- **No custom date formats:** the connector will not work correctly if custom date formats are set on the account
- **AUTOCOMMIT required:** must be enabled in any session interacting with the connector

## Troubleshooting

| Symptom | Fix |
|---|---|
| `LIST_GA_PROPERTIES()` returns no results | Verify BigQuery export is configured and data has appeared (can take up to 24 hours); check the service account has all three BigQuery roles |
| Authentication fails | For service accounts, ensure you removed the PEM header/footer and `\n` from the private key; for OAuth, verify redirect URIs |
| `INGESTION_COMPLETE` stays `FALSE` | The intraday table is still being populated; wait for the next sync cycle or check BigQuery for new data |
| Missing event parameters | Check that the tag sends the parameter with the event, using DebugView in GA4 |
| Slow initial load | Try increasing the connector warehouse size gradually; the initial load runs backwards through all historical data |
| Click IDs not captured | Check that auto-tagging is on in Google Ads and that redirects keep the `gclid` parameter |
| Connector errors after schema change | If a BigQuery column type changes, the existing view column is changed to `VARIANT`; check the view definition |

<table class="comparison-table"></table>

## Summary

The GARD connector provides a fully managed pipeline from GA4's raw BigQuery export into Snowflake, with no Python environments, cron jobs or infrastructure to maintain. It runs as a Snowflake Marketplace application with automatic schema mapping, incremental intraday loads, and configurable scheduling.

Once the data is in your warehouse, you can join it with ad spend, CRM, and transactional data to build attribution models, ROAS dashboards, and ML features that the GA4 UI simply cannot provide. For any organisation spending meaningfully on digital advertising, the insight gained from raw event data far outweighs the setup effort.
