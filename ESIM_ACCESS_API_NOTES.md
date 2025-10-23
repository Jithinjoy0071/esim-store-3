# eSIM Access API Integration Notes

## API Overview
- **Base URL**: `https://api.esimaccess.com`
- **Authentication**: RT-AccessCode header
- **Rate Limit**: 8 requests per second
- **Image Assets**: `https://static.redteago.com/`

## Key Endpoints

### 1. Balance Query
```bash
POST /api/v1/open/balance/query
Headers: RT-AccessCode: YOUR_ACCESS_CODE
```

### 2. Order Profiles (Purchase eSIM)
- Batch ordering supported
- Online pre-paying required
- Optional: `periodNum` for daypass plans

### 3. Query Data Packages
- Country filter available
- Returns: `packageCode`, `slug`, `price`, `speed`, `network`, `favorite`
- Fields: `supportTopUpType`, `ipExport`

### 4. Top Up
- Add data to existing eSIM profiles
- Query available plans with `iccid` or `packageCode`

### 5. Management Functions
- Cancel
- Suspend
- Unsuspend
- Revoke

### 6. SMS Send
- Send SMS to `iccid`

## Webhooks
- Order status checking
- Low balance alerts (25% and 10% remaining)
- SM-DP+ server events (`SMDP_EVENT`)
- Balance check with last updated date

## Standards
- **Time**: UTC
- **Country Codes**: Alpha-2 ISO
- **Data Values**: Bytes

## Error Codes
- `000001`: Server error
- `200007`: Insufficient account balance
- `310241`: Package code does not exist
- `310403`: ICCID does not exist in order

## Integration Steps
1. Create account at eSIM Access
2. Deposit funds for testing
3. Copy AccessCode
4. Implement API calls
5. Set up webhooks for order status

## Features to Implement
- Package browsing by country
- Real-time balance checking
- Order management
- Top-up functionality
- SMS capabilities
- Webhook handlers for order updates

