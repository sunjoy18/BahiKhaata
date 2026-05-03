📘 Bahi Khaata – App Documentation
🧾 1. Overview
Bahi Khaata is a mobile application designed for local businessmen to digitally manage their daily transactions with Vyapaari (suppliers) and Graahak (customers).
 It replaces traditional handwritten ledgers with a real-time, cloud-synced system.

🎯 2. Objectives
Digitize traditional bookkeeping
Enable multi-user company access
Provide real-time cloud synchronization
Simplify daily transaction recording
Maintain accurate balances automatically

👥 3. User Roles
Admin (Company Creator)
Creates company
Invites users
Member
Joins via invite code
Can manage transactions

🏢 4. Company System
Each user must:
Create a company OR
Join an existing company
A company can have multiple users
Data is isolated per company

🔐 5. Authentication
Using Firebase Authentication:
Email + Password login
Secure session handling
Future scope: Phone OTP login

☁️ 6. Cloud Infrastructure
Using:
Firebase
Firebase Firestore
Features:
Real-time sync
Offline support
Automatic data updates across users

📱 7. Tech Stack
Frontend
React Native Expo
Backend
Firebase (No custom server required)
Build Tool
Expo EAS Build (for APK generation)

🧭 8. Application Flow
Login
↓
Create / Join Company
↓
Home Screen (Tabs)
↓
Vyapaari | Graahak
↓
Party List
↓
Ledger View
↓
Add Transaction / Payment

🧩 9. Core Modules
9.1 Authentication Module
User login/signup
Session persistence

9.2 Company Module
Create company
Generate invite code
Join company via code

9.3 Party Management
Add/Edit/Delete parties
Types:
Vyapaari (Supplier)
Graahak (Customer)
View balance per party

9.4 Item Management
Add items
Store:
Vyapaari price
Graahak price

9.5 Transaction Module
Features:
Multi-item transactions
Auto price fill (editable)
Weight × Price calculation
Add payment option
Types:
Sale
Purchase
Payment

9.6 Ledger Module
View all transactions
Chronological order
Running balance

📊 10. Firestore Database Design
📁 companies
companyId
 name
 createdBy
 members[]

📁 users
userId
 name
 email
 companyId

📁 parties
partyId
 name
 type (vyapaari/graahak)
 companyId
 balance

📁 items
itemId
 name
 vyapaari_price
 graahak_price
 companyId

📁 transactions
transactionId
 partyId
 companyId
 type
 totalAmount
 createdBy
 createdAt

📁 transaction_items
id
 transactionId
 itemId
 weight
 price
 total

🔄 11. Real-Time Synchronization
Implemented using Firestore listeners
All users see updates instantly
onSnapshot(query, callback)

⚖️ 12. Balance Logic
Balance updated per transaction
Rule:
+ → Amount receivable
- → Amount payable
Example:
Sale → Increase balance
Purchase → Decrease balance
Payment received → Decrease balance
Payment paid → Increase balance

📶 13. Offline Support
Firestore caches data locally
Syncs automatically when online
Ensures uninterrupted usage

🎨 14. UI Structure
Top Tabs:
Vyapaari | Graahak
Screens:
Party List
Ledger
Add Transaction
Add Payment
Item Management

🚀 15. MVP Features
✔ Authentication
 ✔ Company system
 ✔ Party management
 ✔ Item management
 ✔ Transactions (multi-item)
 ✔ Ledger view
 ✔ Real-time sync

🔮 16. Future Enhancements
PDF invoice generation
WhatsApp sharing
Analytics dashboard
Role-based permissions
Backup & restore
Multi-language support

⚠️ 17. Design Considerations
Multi-tenant architecture (company-based data)
Atomic balance updates (avoid inconsistencies)
Minimal UI for non-tech users
Offline-first approach

📌 18. Summary
Bahi Khaata is a simple, scalable, cloud-based ledger system tailored for small businesses.
 Using Firebase ensures:
Fast development
Real-time sync
Low maintenance

