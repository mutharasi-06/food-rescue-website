# 🌱 Food Rescue Network

A full-stack web application connecting food providers (restaurants, bakeries, shops) with verified NGOs to reduce food waste.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, OR a [MongoDB Atlas](https://www.mongodb.com/atlas) connection string

### 1. Install Dependencies
```bash
cd "d:\food rescue app"
npm install
```

### 2. Configure Environment
The `.env` file is already set up. Edit if needed:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/food_rescue_network
JWT_SECRET=food_rescue_super_secret_key_2024
JWT_EXPIRE=7d
NODE_ENV=development
```

### 3. Start the Server
```bash
npm run dev       # Development (with auto-reload)
# or
npm start         # Production
```

### 4. Create Admin Account
Visit: **http://localhost:5000/create-admin.html**

Use default credentials:
- Email: `admin@foodrescue.com`
- Password: `Admin@123`

### 5. Open the App
Visit: **http://localhost:5000**

---

## 📂 Project Structure

```
food-rescue-app/
├── server.js                   # Express app entry point
├── .env                        # Environment configuration
├── package.json
│
├── config/
│   └── db.js                   # MongoDB connection
│
├── middleware/
│   ├── auth.js                 # JWT verification
│   ├── roleCheck.js            # Role-based access control
│   └── upload.js               # Multer file upload handler
│
├── models/
│   ├── User.js                 # Provider / NGO / Admin
│   ├── FoodListing.js          # Surplus food entries
│   ├── Collection.js           # Pickup workflow tracking
│   └── Rating.js               # Trust / rating system
│
├── controllers/
│   ├── authController.js       # Auth logic
│   ├── listingController.js    # Food listing CRUD
│   ├── collectionController.js # Pickup workflow
│   ├── adminController.js      # Admin operations
│   ├── ratingController.js     # Rating system
│   └── dashboardController.js  # Analytics/stats
│
├── routes/
│   ├── auth.js
│   ├── listings.js
│   ├── collections.js
│   ├── admin.js
│   ├── ratings.js
│   └── dashboard.js
│
├── uploads/                    # Uploaded files (auto-created)
│
└── public/                     # Frontend (static files)
    ├── index.html              # Landing page
    ├── login.html              # Login
    ├── register.html           # Multi-step registration
    ├── create-admin.html       # Admin setup utility
    ├── provider-dashboard.html # Provider UI
    ├── ngo-dashboard.html      # NGO UI
    ├── admin-dashboard.html    # Admin UI
    └── css/
        └── style.css           # Global design system
```

---

## 👥 User Roles

| Role | Access |
|------|--------|
| **Food Provider** | Post food, view listings, track pickups, rate NGOs |
| **NGO** | Browse verified food, accept/pickup, upload proof, rate providers |
| **Admin** | Approve NGOs, moderate listings, view platform stats |

---

## 🔑 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register provider or NGO |
| POST | `/api/auth/login` | Login (returns JWT) |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/create-admin` | Create first admin |

### Food Listings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/listings` | Create listing (Provider) |
| GET | `/api/listings` | Get available listings (NGO) |
| GET | `/api/listings/my` | Get my listings (Provider) |
| GET | `/api/listings/all` | Get all listings (Admin) |
| DELETE | `/api/listings/:id` | Remove listing |

### Collections (Pickup Workflow)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/collections/accept/:listingId` | NGO accepts food |
| PUT | `/api/collections/:id/pickup` | Confirm pickup with photo |
| PUT | `/api/collections/:id/complete` | Mark as completed |
| GET | `/api/collections/ngo` | Get NGO's collections |
| GET | `/api/collections/provider` | Get Provider's collections |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Platform statistics |
| GET | `/api/admin/ngos/pending` | Pending NGO applications |
| PUT | `/api/admin/ngos/:id/approve` | Approve NGO |
| PUT | `/api/admin/ngos/:id/reject` | Reject NGO with reason |
| DELETE | `/api/admin/listings/:id` | Remove suspicious listing |

### Ratings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ratings` | Submit rating |
| GET | `/api/ratings/user/:userId` | Get user's ratings |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/provider` | Provider stats |
| GET | `/api/dashboard/ngo` | NGO stats |

---

## 🛡️ Safety Features

- ⏰ Food must expire **at least 2 hours** from now (enforced on both frontend and backend)
- 🔄 **Auto-expiry cron job** runs every minute to expire stale listings
- ✅ Only **admin-approved NGOs** can access food listings
- 📋 Admin can **remove suspicious listings** anytime

---

## 🎨 UI Pages

| Page | URL |
|------|-----|
| Landing | `http://localhost:5000` |
| Login | `http://localhost:5000/login.html` |
| Register | `http://localhost:5000/register.html` |
| Admin Setup | `http://localhost:5000/create-admin.html` |
| Provider Dashboard | `http://localhost:5000/provider-dashboard.html` |
| NGO Dashboard | `http://localhost:5000/ngo-dashboard.html` |
| Admin Dashboard | `http://localhost:5000/admin-dashboard.html` |

---

## 📈 Future Enhancements

- [ ] Google Maps integration for live pickup location
- [ ] Email/SMS notifications
- [ ] Real-time chat between NGO and Provider
- [ ] Volunteer delivery system
- [ ] AI-based NGO matching by response time
- [ ] Mobile app (React Native)
- [ ] Multi-language support
