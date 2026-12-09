# API cURL Cookbook

Base URL (server): `http://localhost:7007/api`

## Health

```bash
curl -i http://localhost:5050/api/health
curl -i http://localhost:7007/api/health
```

## Auth

### Register

```bash
curl -i -X POST http://localhost:7007/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "username": "demo_user",
    "email": "demo_user@example.com",
    "password": "password123"
  }'
```

### Login

```bash
curl -i -X POST http://localhost:7007/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{
    "username": "demo_user",
    "password": "password123"
  }'
```

### Get current user (`/me`)

```bash
TOKEN="PASTE_JWT_HERE"
curl -i http://localhost:7007/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

### Dashboard stats

```bash
TOKEN="PASTE_JWT_HERE"
curl -i http://localhost:7007/api/dashboard/stats \
  -H "Authorization: Bearer $TOKEN"
```

## Articles (coming in Phase 4/5)

## Articles

### Generate

```bash
TOKEN="PASTE_JWT_HERE"
curl -i -X POST http://localhost:7007/api/articles/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "keyword": "carpooling service",
    "tags": ["carpool app", "ride sharing", "commute together"],
    "metaDescription": "Discover how RideBuddy helps you cut commute costs...",
    "tone": "conversational",
    "targetAudience": "Urban working professionals aged 22-40",
    "wordCount": 1100
  }'
```

### List

```bash
TOKEN="PASTE_JWT_HERE"
curl -i http://localhost:7007/api/articles \
  -H "Authorization: Bearer $TOKEN"
```

### Get by id

```bash
TOKEN="PASTE_JWT_HERE"
ARTICLE_ID="PASTE_ARTICLE_ID_HERE"
curl -i http://localhost:7007/api/articles/$ARTICLE_ID \
  -H "Authorization: Bearer $TOKEN"
```

### Edit (save user edits)

```bash
TOKEN="PASTE_JWT_HERE"
ARTICLE_ID="PASTE_ARTICLE_ID_HERE"
curl -i -X PUT http://localhost:7007/api/articles/$ARTICLE_ID/edit \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "editedContent": "# Edited title\n\nThis is my edited content."
  }'
```

### Delete

```bash
TOKEN="PASTE_JWT_HERE"
ARTICLE_ID="PASTE_ARTICLE_ID_HERE"
curl -i -X DELETE http://localhost:7007/api/articles/$ARTICLE_ID \
  -H "Authorization: Bearer $TOKEN"
```

### Humanise (beginner)

```bash
TOKEN="PASTE_JWT_HERE"
ARTICLE_ID="PASTE_ARTICLE_ID_HERE"
curl -i -X POST http://localhost:7007/api/articles/$ARTICLE_ID/humanise \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "tier": "beginner"
  }'
```

### Detect (beginner)

```bash
TOKEN="PASTE_JWT_HERE"
ARTICLE_ID="PASTE_ARTICLE_ID_HERE"
curl -i -X POST http://localhost:7007/api/articles/$ARTICLE_ID/detect \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "tier": "beginner"
  }'
```

### Pro tiers (coming soon)

```bash
# tier: "pro" or "pro_plus" currently returns 501 Not Implemented
```

